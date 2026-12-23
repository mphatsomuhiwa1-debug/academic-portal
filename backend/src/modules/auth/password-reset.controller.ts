
import type { Request, Response } from "express";
import { z } from "zod";

import { requestPasswordReset } from "./services/password-reset-request.service.js";
import { resetPassword } from "./services/password-reset.service.js";
import { sendPasswordChangedEmail } from "./services/email.service.js";

import { db } from "../../db/client.js";
import { users, profiles } from "../../db/schema.js";
import { eq } from "drizzle-orm";

// ==========================================
// VALIDATION
// ==========================================

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(255),
});

const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i),
  newPassword: z.string().min(12).max(128),
});

// ==========================================
// FORGOT PASSWORD
// ==========================================

export async function forgotPasswordController(
  req: Request,
  res: Response
) {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);

    await requestPasswordReset(email);

    return res.status(200).json({
      status: "success",
      message:
        "If an eligible account exists, a password-reset email will be sent shortly.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        status: "error",
        message: "Please provide a valid email address.",
      });
    }

    console.error("Forgot password error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to process your request. Please try again later.",
    });
  }
}

// ==========================================
// RESET PASSWORD
// ==========================================

export async function resetPasswordController(
  req: Request,
  res: Response
) {
  try {
    const { token, newPassword } = resetPasswordSchema.parse(req.body);

    // Retrieve the account associated with the reset token
    // before consuming the token.
    // The token is still validated atomically by resetPassword().
    const { createHash } = await import("node:crypto");

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const [account] = await db
      .select({
        email: users.email,
        firstName: profiles.firstName,
      })
      .from(users)
      .innerJoin(profiles, eq(users.id, profiles.userId))
      .innerJoin(
        (await import("../../db/schema.js")).passwordResetTokens,
        eq(
          users.id,
          (await import("../../db/schema.js")).passwordResetTokens.userId
        )
      )
      .where(
        eq(
          (await import("../../db/schema.js")).passwordResetTokens.tokenHash,
          tokenHash
        )
      )
      .limit(1);

    const success = await resetPassword(token, newPassword);

    if (!success) {
      return res.status(400).json({
        status: "error",
        message:
          "This password-reset link is invalid, expired, or already used.",
      });
    }

    if (account) {
      try {
        await sendPasswordChangedEmail(
          account.email,
          account.firstName
        );
      } catch (emailError) {
        console.error(
          "Password changed notification failed:",
          emailError
        );
      }
    }

    return res.status(200).json({
      status: "success",
      message: "Your password has been reset successfully.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        status: "error",
        message:
          "Please provide a valid token and password of at least 12 characters.",
      });
    }

    console.error("Password reset error:", error);

    return res.status(500).json({
      status: "error",
      message:
        "Unable to reset your password. Please try again later.",
    });
  }
}
