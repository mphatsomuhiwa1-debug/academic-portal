
import { createHash, randomBytes } from "node:crypto";
import {
  and,
  eq,
  gt,
  isNull,
} from "drizzle-orm";

import { db } from "../../../db/client.js";
import {
  passwordResetTokens,
  users,
  sessions,
} from "../../../db/schema.js";

import { hashPassword } from "./password.service.js";

// Generate and store a password-reset token.
export async function createPasswordResetToken(
  userId: string
): Promise<string> {
  // Generate a secure random token.
  const token = randomBytes(32).toString("hex");

  // Hash the token before database storage.
  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  // Password-reset link expires after 30 minutes.
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await db.insert(passwordResetTokens).values({
    userId,
    tokenHash,
    expiresAt,
  });

  return token;
}

// Validate the token and update the student's password.
export async function resetPassword(
  token: string,
  newPassword: string
): Promise<boolean> {
  // Reject malformed tokens.
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return false;
  }

  // Hash the submitted token.
  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  // Hash the new password using our existing Argon2id service.
  const passwordHash = await hashPassword(newPassword);

  return db.transaction(async (tx) => {
    const now = new Date();

    // Find and lock a valid, unused reset token.
    const [resetToken] = await tx
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, now)
        )
      )
      .for("update")
      .limit(1);

    if (!resetToken) {
      return false;
    }

    // Lock and check the associated account.
    const [account] = await tx
      .select({
        id: users.id,
        accountStatus: users.accountStatus,
        emailVerifiedAt: users.emailVerifiedAt,
      })
      .from(users)
      .where(eq(users.id, resetToken.userId))
      .for("update")
      .limit(1);

    if (
      !account ||
      account.accountStatus !== "active" ||
      account.emailVerifiedAt === null
    ) {
      return false;
    }

    // Update the password.
    await tx
      .update(users)
      .set({
        passwordHash,
        updatedAt: now,
      })
      .where(eq(users.id, account.id));

    // Consume the reset token.
    await tx
      .update(passwordResetTokens)
      .set({
        usedAt: now,
      })
      .where(eq(passwordResetTokens.id, resetToken.id));

    // Revoke all existing active sessions.
    await tx
      .update(sessions)
      .set({
        revokedAt: now,
      })
      .where(
        and(
          eq(sessions.userId, account.id),
          isNull(sessions.revokedAt)
        )
      );

    return true;
  });
}
