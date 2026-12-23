import "dotenv/config";
import { sendVerificationEmail } from "../modules/auth/services/email.service.js";

async function testEmailDelivery() {
  const testEmail = process.env.TEST_EMAIL;

  if (!testEmail) {
    throw new Error("TEST_EMAIL is missing from .env.");
  }

  console.log("Sending personalised test email...");

  const result = await sendVerificationEmail(
    testEmail,
    "Mphatso",
    "http://localhost:5173/verify-email?token=test-token"
  );

  console.log("Email sent successfully!");
  console.log("Resend email ID:", result?.id);
}

testEmailDelivery().catch((error: unknown) => {
  console.error("Email test failed:", error);
  process.exitCode = 1;
});