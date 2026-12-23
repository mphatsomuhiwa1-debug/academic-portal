
import { and, eq, isNull, ne } from "drizzle-orm";

import { db } from "../../db/client.js";
import { users, sessions } from "../../db/schema.js";

import {
  hashPassword,
  verifyPassword,
} from "../auth/services/password.service.js";

export async function changeStudentPassword(
  userId: string,
  currentSessionId: string,
  currentPassword: string,
  newPassword: string
): Promise<boolean> {
  // Find the student's account.
  const [account] = await db
    .select({
      id: users.id,
      passwordHash: users.passwordHash,
      accountStatus: users.accountStatus,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (
    !account ||
    !account.passwordHash ||
    account.accountStatus !== "active"
  ) {
    return false;
  }

  // Verify the existing password.
  const passwordMatches = await verifyPassword(
    account.passwordHash,
    currentPassword
  );

  if (!passwordMatches) {
    return false;
  }

  // Generate the new password hash.
  const newPasswordHash = await hashPassword(newPassword);

  // Update the password and revoke other sessions atomically.
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        passwordHash: newPasswordHash,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    await tx
      .update(sessions)
      .set({
        revokedAt: new Date(),
      })
      .where(
        and(
          eq(sessions.userId, userId),
          ne(sessions.id, currentSessionId),
          isNull(sessions.revokedAt)
        )
      );
  });

  return true;
}
