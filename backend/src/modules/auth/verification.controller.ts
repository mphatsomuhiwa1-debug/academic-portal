
import type { Request, Response } from "express";
import { z } from "zod";

import {
  verifyEmailVerificationToken,
} from "./services/verification-token.service.js";

import {
  resendVerificationEmail,
} from "./services/resend-verification.service.js";

import {
  sendWelcomeEmail,
} from "./services/email.service.js";

// ==========================================
// RESEND VERIFICATION
// ==========================================

const resendVerificationSchema = z.object({
  email: z.string().trim().email().max(255),
});

export async function resendVerificationController(
  req: Request,
  res: Response
) {
  try {
    const { email } = resendVerificationSchema.parse(req.body);

    await resendVerificationEmail(email);

    return res.status(200).json({
      status: "success",
      message:
        "If an eligible account exists, a verification email will be sent shortly.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        status: "error",
        message: "Please provide a valid email address.",
        errors: error.issues,
      });
    }

    console.error("Resend verification error:", error);

    return res.status(500).json({
      status: "error",
      message:
        "We couldn't process your request. Please try again later.",
    });
  }
}

// ==========================================
// VERIFY EMAIL
// ==========================================

const verifyEmailSchema = z.object({
  token: z.string().min(1),
});

export async function verifyEmailController(
  req: Request,
  res: Response
) {
  try {
    const { token } = verifyEmailSchema.parse(req.body);

    const verifiedAccount =
      await verifyEmailVerificationToken(token);

    if (!verifiedAccount) {
      return res.status(400).json({
        status: "error",
        message:
          "This verification link is invalid, expired, or has already been used.",
      });
    }

    // Send welcome email after successful verification.
    try {
      await sendWelcomeEmail(
        verifiedAccount.email,
        verifiedAccount.firstName
      );
    } catch (emailError) {
      console.error(
        "Welcome email delivery failed:",
        emailError
      );
    }

    return res.status(200).json({
      status: "success",
      message:
        "Your email has been verified successfully. Welcome to Study Hub.!",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        status: "error",
        message: "A valid verification token is required.",
      });
    }

    console.error("Email verification error:", error);

    return res.status(500).json({
      status: "error",
      message:
        "Something went wrong while verifying your email.",
    });
  }
}
