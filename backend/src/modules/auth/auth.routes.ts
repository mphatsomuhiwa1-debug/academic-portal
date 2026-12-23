
import { Router } from "express";

import { registerController } from "./auth.controller.js";

import {
  verifyEmailController,
  resendVerificationController,
} from "./verification.controller.js";

import {
  forgotPasswordController,
  resetPasswordController,
} from "./password-reset.controller.js";

import {
  loginController,
  refreshController,
  logoutController,
  logoutAllController,
  meController,
} from "./session.controller.js";

import { requireAuth } from "./auth.middleware.js";

const authRouter = Router();

// Registration and email verification.
authRouter.post("/register", registerController);
authRouter.post("/verify-email", verifyEmailController);
authRouter.post("/resend-verification", resendVerificationController);

// Password recovery.
authRouter.post("/forgot-password", forgotPasswordController);
authRouter.post("/reset-password", resetPasswordController);

// Login and session management.
authRouter.post("/login", loginController);
authRouter.post("/refresh", refreshController);
authRouter.post("/logout", logoutController);

// Protected session endpoints.
authRouter.post("/logout-all", requireAuth, logoutAllController);
authRouter.get("/me", requireAuth, meController);

export default authRouter;
