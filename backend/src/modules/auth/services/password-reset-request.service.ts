import { eq } from "drizzle-orm";

import { db } from "../../../db/client.js";
import { users, profiles } from "../../../db/schema.js";

import { createPasswordResetToken } from "./password-reset.service.js";
import { sendPasswordResetEmail } from "./email.service.js";

export async function requestPasswordReset(inputEmail: string): Promise<void> {
  const email = inputEmail.trim().toLowerCase();

  const [account] = await db
    .select({
      userId: users.id,
      email: users.email,
      firstName: profiles.firstName,
      accountStatus: users.accountStatus,
      emailVerifiedAt: users.emailVerifiedAt,
    })
    .from(users)
    .innerJoin(profiles, eq(users.id, profiles.userId))
    .where(eq(users.email, email))
    .limit(1);

  // Only active, verified accounts can reset passwords.
  if (
    !account ||
    account.accountStatus !== "active" ||
    account.emailVerifiedAt === null
  ) {
    return;
  }

  const token = await createPasswordResetToken(account.userId);

  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error("APP_URL is missing.");
  }

  const resetUrl = new URL("/reset-password", appUrl);
  resetUrl.searchParams.set("token", token);

  await sendPasswordResetEmail(
    account.email,
    account.firstName,
    resetUrl.toString()
  );
}