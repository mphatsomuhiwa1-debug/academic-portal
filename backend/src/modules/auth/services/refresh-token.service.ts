
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "../../../db/client.js";
import {
  sessions,
  users,
} from "../../../db/schema.js";

import { createAccessToken } from "./token.service.js";

// Access token lifetime: 15 minutes.
const ACCESS_TOKEN_LIFETIME = 15 * 60 * 1000;

// Refresh token lifetime: 30 days.
const REFRESH_TOKEN_LIFETIME = 30 * 24 * 60 * 60 * 1000;

export async function refreshUserSession(refreshToken: string) {
  // Validate token format before querying the database.
  if (!/^[a-f0-9]{64}$/i.test(refreshToken)) {
    return null;
  }

  // Hash the supplied refresh token.
  const oldTokenHash = createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  // Generate the next refresh token.
  const newRefreshToken = randomBytes(32).toString("hex");

  const newTokenHash = createHash("sha256")
    .update(newRefreshToken)
    .digest("hex");

  const now = new Date();

  const refreshExpiresAt = new Date(
    now.getTime() + REFRESH_TOKEN_LIFETIME
  );

  // Validate and rotate the session atomically.
  const rotatedSession = await db.transaction(async (tx) => {
    const [session] = await tx
      .select({
        id: sessions.id,
        userId: sessions.userId,
        accountStatus: users.accountStatus,
        emailVerifiedAt: users.emailVerifiedAt,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(
          eq(sessions.tokenHash, oldTokenHash),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, now)
        )
      )
      .for("update")
      .limit(1);

    if (
      !session ||
      session.accountStatus !== "active" ||
      session.emailVerifiedAt === null
    ) {
      return null;
    }

    // Replace the old refresh token hash.
    await tx
      .update(sessions)
      .set({
        tokenHash: newTokenHash,
        expiresAt: refreshExpiresAt,
        lastUsedAt: now,
      })
      .where(eq(sessions.id, session.id));

    return {
      userId: session.userId,
      sessionId: session.id,
    };
  });

  if (!rotatedSession) {
    return null;
  }

  // Issue a new short-lived access token.
  const accessToken = await createAccessToken({
    userId: rotatedSession.userId,
    sessionId: rotatedSession.sessionId,
  });

  const accessExpiresAt = new Date(
    now.getTime() + ACCESS_TOKEN_LIFETIME
  );

  return {
    accessToken,
    accessExpiresAt,
    refreshToken: newRefreshToken,
    refreshExpiresAt,
  };
}
