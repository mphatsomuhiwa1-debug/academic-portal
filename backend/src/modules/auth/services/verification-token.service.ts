
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "../../../db/client.js";
import {
  emailVerificationTokens,
  users,
  profiles,
} from "../../../db/schema.js";

// Generate a secure email verification token.
export async function createEmailVerificationToken(
  userId: string
): Promise<string> {
  const token = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await db.insert(emailVerificationTokens).values({
    userId,
    tokenHash,
    expiresAt,
  });

  return token;
}

// Verify the token and activate the student's account.
export async function verifyEmailVerificationToken(
  token: string
): Promise<{ email: string; firstName: string } | null> {
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return null;
  }

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  return db.transaction(async (tx) => {
    const now = new Date();

    const [verificationToken] = await tx
      .select()
      .from(emailVerificationTokens)
      .where(
        and(
          eq(emailVerificationTokens.tokenHash, tokenHash),
          isNull(emailVerificationTokens.usedAt),
          gt(emailVerificationTokens.expiresAt, now)
        )
      )
      .for("update")
      .limit(1);

    if (!verificationToken) {
      return null;
    }

    const [account] = await tx
      .select({
        id: users.id,
        email: users.email,
        accountStatus: users.accountStatus,
        firstName: profiles.firstName,
      })
      .from(users)
      .innerJoin(profiles, eq(users.id, profiles.userId))
      .where(eq(users.id, verificationToken.userId))
      .for("update")
      .limit(1);

    if (!account || account.accountStatus !== "pending_verification") {
      return null;
    }

    // Mark the token as used.
    await tx
      .update(emailVerificationTokens)
      .set({ usedAt: now })
      .where(eq(emailVerificationTokens.id, verificationToken.id));

    // Activate the student's account.
    await tx
      .update(users)
      .set({
        emailVerifiedAt: now,
        accountStatus: "active",
        updatedAt: now,
      })
      .where(eq(users.id, account.id));

    // Return the details needed by the welcome email.
    return {
      email: account.email,
      firstName: account.firstName,
    };
  });
}
