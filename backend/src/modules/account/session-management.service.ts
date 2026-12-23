
import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "../../db/client.js";
import { sessions } from "../../db/schema.js";

// Retrieve all currently active sessions for a student.
export async function getStudentSessions(userId: string) {
  const now = new Date();

  return db
    .select({
      id: sessions.id,
      createdAt: sessions.createdAt,
      lastUsedAt: sessions.lastUsedAt,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .where(
      and(
        eq(sessions.userId, userId),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, now)
      )
    )
    .orderBy(sessions.createdAt);
}

// Revoke one session belonging to the student.
export async function revokeStudentSession(
  userId: string,
  sessionId: string
): Promise<boolean> {
  const [revokedSession] = await db
    .update(sessions)
    .set({
      revokedAt: new Date(),
    })
    .where(
      and(
        eq(sessions.id, sessionId),
        eq(sessions.userId, userId),
        isNull(sessions.revokedAt)
      )
    )
    .returning({
      id: sessions.id,
    });

  return Boolean(revokedSession);
}
