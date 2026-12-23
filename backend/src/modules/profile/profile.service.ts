
import { eq } from "drizzle-orm";

import { db } from "../../db/client.js";
import { profiles, users } from "../../db/schema.js";

import type { UpdateProfileInput } from "./profile.schemas.js";

// Retrieve a student's profile and basic account information.
export async function getStudentProfile(userId: string) {
  const [student] = await db
    .select({
      id: users.id,
      email: users.email,
      accountStatus: users.accountStatus,
      emailVerifiedAt: users.emailVerifiedAt,
      firstName: profiles.firstName,
      lastName: profiles.lastName,
      displayName: profiles.displayName,
      avatarKey: profiles.avatarKey,
      createdAt: users.createdAt,
    })
    .from(users)
    .innerJoin(profiles, eq(users.id, profiles.userId))
    .where(eq(users.id, userId))
    .limit(1);

  return student ?? null;
}

// Update permitted profile fields.
export async function updateStudentProfile(
  userId: string,
  input: UpdateProfileInput
) {
  const [updatedProfile] = await db
    .update(profiles)
    .set({
      ...input,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, userId))
    .returning({
      firstName: profiles.firstName,
      lastName: profiles.lastName,
      displayName: profiles.displayName,
      avatarKey: profiles.avatarKey,
      updatedAt: profiles.updatedAt,
    });

  return updatedProfile ?? null;
}
