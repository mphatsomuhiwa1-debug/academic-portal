
import { db } from "../../../db/client.js";
import { users, profiles, authAccounts } from "../../../db/schema.js";
import { hashPassword } from "./password.service.js";
import { registerSchema } from "../auth.schemas.js";
import { createEmailVerificationToken } from "./verification-token.service.js";
import { sendVerificationEmail } from "./email.service.js";

export async function registerUser(input: unknown) {
  // 1. Validate incoming registration data.
  const validated = registerSchema.parse(input);

  // 2. Normalize the email address.
  const email = validated.email.toLowerCase();

  // 3. Hash the password before database storage.
  const passwordHash = await hashPassword(validated.password);

  try {
    // 4. Create all related records in one transaction.
    const newUser = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          email,
          passwordHash,
          accountStatus: "pending_verification",
        })
        .returning({
          id: users.id,
          email: users.email,
        });

        if(!user){
          throw new Error("Failed to create user account.");
        }

      await tx.insert(profiles).values({
        userId: user.id,
        firstName: validated.firstName,
        lastName: validated.lastName,
      });

      await tx.insert(authAccounts).values({
        userId: user.id,
        provider: "email",
        providerUserId: email,
      });

      return user;
    });

    const token = await createEmailVerificationToken(newUser.id);

const appUrl = process.env.APP_URL;

if (!appUrl) {
  throw new Error("APP_URL is missing.");
}

const verificationUrl = new URL(
  "/verify-email",
  appUrl
);

verificationUrl.searchParams.set("token", token);

let verificationEmailSent = false;

try {
 await sendVerificationEmail(
  newUser.email,
  validated.firstName,
  verificationUrl.toString()
 );

  verificationEmailSent = true;
} catch (error) {
  console.error("Verification email delivery failed:", error);
}

return {
  ...newUser,
  verificationEmailSent,
};

  } catch (error) {
    // PostgreSQL unique constraint violation.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new Error("An account with this email already exists.");
    }

    throw error;
  }
}
