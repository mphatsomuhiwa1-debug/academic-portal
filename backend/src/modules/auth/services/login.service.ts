
import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";

import { db } from "../../../db/client.js";
import {
  users,
  profiles,
  sessions,
} from "../../../db/schema.js";

import { verifyPassword } from "./password.service.js";
import { createAccessToken } from "./token.service.js";

// Access token lifetime: 15 minutes.
const ACCESS_TOKEN_LIFETIME = 15 * 60 * 1000;

// Refresh token lifetime: 30 days.
const REFRESH_TOKEN_LIFETIME = 30 * 24 * 60 * 60 * 1000;

export async function loginUser(
  emailInput: string,
  password: string
) {
  const email = emailInput.trim().toLowerCase();

  // 1. Find the student's account.
  const [account] = await db
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
      accountStatus: users.accountStatus,
      emailVerifiedAt: users.emailVerifiedAt,
      firstName: profiles.firstName,
      lastName: profiles.lastName,
    })
    .from(users)
    .innerJoin(profiles, eq(users.id, profiles.userId))
    .where(eq(users.email, email))
    .limit(1);

  // 2. Reject accounts without password credentials.
  if (!account || !account.passwordHash) {
    return null;
  }

  // 3. Verify the supplied password.
  const passwordMatches = await verifyPassword(
    account.passwordHash,
    password
  );

  if (!passwordMatches) {
    return null;
  }

  // 4. Check account eligibility.
  if (
    account.accountStatus !== "active" ||
    account.emailVerifiedAt === null
  ) {
    return null;
  }

  // 5. Generate a cryptographically secure refresh token.
  const refreshToken = randomBytes(32).toString("hex");

  // Store only the SHA-256 hash in the database.
  const refreshTokenHash = createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const now = new Date();

  const refreshExpiresAt = new Date(
    now.getTime() + REFRESH_TOKEN_LIFETIME
  );

  const accessExpiresAt = new Date(
    now.getTime() + ACCESS_TOKEN_LIFETIME
  );

  // 6. Create the persistent session.
  const [session] = await db
    .insert(sessions)
    .values({
      userId: account.id,
      tokenHash: refreshTokenHash,
      expiresAt: refreshExpiresAt,
      lastUsedAt: now,
    })
    .returning({
      id: sessions.id,
    });

  if (!session) {
    throw new Error("Failed to create login session.");
  }

  // 7. Generate the signed access token.
  const accessToken = await createAccessToken({
    userId: account.id,
    sessionId: session.id,
  });

  // 8. Return the authenticated student's details.
  return {
    student: {
      id: account.id,
      email: account.email,
      firstName: account.firstName,
      lastName: account.lastName,
    },

    session: {
      id: session.id,
      refreshToken,
      refreshExpiresAt,
    },

    accessToken,
    accessExpiresAt,
  };
}
