
import type { Request, Response } from "express";
import { ZodError } from "zod";
import { registerUser } from "./services/registration.service.js";

export async function registerController(
  req: Request,
  res: Response
) {
  try {
    const user = await registerUser(req.body);

    res.status(201).json({
        status: "success",
        message: user.verificationEmailSent
          ? "Account created. Please check your email to verify your account."
          : "Account created. but we couldn't send your verification email. please request a new verification email.",
        data: {
            id: user.id,
            email: user.email,
            verificationEmailSent: user.verificationEmailSent,
        },
    });

  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        status: "error",
        message: "Invalid registration details.",
        errors: error.issues,
      });
    }

    if (
      error instanceof Error &&
      error.message === "An account with this email already exists."
    ) {
      return res.status(409).json({
        status: "error",
        message: error.message,
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      status: "error",
      message: "Something went wrong during registration.",
    });
  }
}
