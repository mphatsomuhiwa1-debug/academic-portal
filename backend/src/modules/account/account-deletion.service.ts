
import { and, eq, isNull } from "drizzle-orm";

import { db } from "../../db/client.js";
import { users, sessions } from "../../db/schema.js";

export async function requestAccountDeletion(
  userId: string
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const now = new Date();

    const [account] = await tx
      .select({
        id: users.id,
        accountStatus: users.accountStatus,
      })
      .from(users)
      .where(eq(users.id, userId))
      .for("update")
      .limit(1);

    if (!account || account.accountStatus !== "active") {
      return false;
    }

    await tx
      .update(users)
      .set({
        accountStatus: "pending_deletion",
        deletionRequestedAt: now,
        updatedAt: now,
      })
      .where(eq(users.id, userId));

    // Revoke every active session.
    await tx
      .update(sessions)
      .set({ revokedAt: now })
      .where(
        and(
          eq(sessions.userId, userId),
          isNull(sessions.revokedAt)
        )
      );

    return true;
  });
}

// Cancel a deletion request before the scheduled deletion process.
export async function cancelAccountDeletion(
  userId: string
): Promise<boolean> {
  const [account] = await db
    .update(users)
    .set({
      accountStatus: "active",
      deletionRequestedAt: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(users.id, userId),
        eq(users.accountStatus, "pending_deletion")
      )
    )
    .returning({ id: users.id });

  return Boolean(account);
}
