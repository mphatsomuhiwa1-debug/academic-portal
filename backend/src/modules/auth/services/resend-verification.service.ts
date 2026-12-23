
import { and, eq, isNull } from "drizzle-orm";

import { db } from "../../../db/client.js";
import {
  users,
  profiles,
  emailVerificationTokens,
} from "../../../db/schema.js";

import { createEmailVerificationToken } from "./verification-token.service.js";
import { sendVerificationEmail } from "./email.service.js";

export async function resendVerificationEmail(inputEmail: string) {
  const email = inputEmail.trim().toLowerCase();

  // Find the account and its profile.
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

  // Do not reveal whether an account exists or is already verified.
  if (
    !account ||
    account.accountStatus !== "pending_verification" ||
    account.emailVerifiedAt !== null
  ) {
    return;
  }

  // Invalidate previously unused verification tokens.
  await db
    .update(emailVerificationTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(emailVerificationTokens.userId, account.userId),
        isNull(emailVerificationTokens.usedAt)
      )
    );

  // Generate a fresh verification token.
  const token = await createEmailVerificationToken(account.userId);

  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error("APP_URL is missing.");
  }

  const verificationUrl = new URL("/verify-email", appUrl);
  verificationUrl.searchParams.set("token", token);

  // Deliver a personalised verification email.
  await sendVerificationEmail(
    account.email,
    account.firstName,
    verificationUrl.toString()
  );
}
