
import { Router } from "express";

import { requireAuth } from "../auth/auth.middleware.js";

import {
  getProfileController,
  updateProfileController,
} from "./profile.controller.js";

const profileRouter = Router();

// All profile routes require authentication.
profileRouter.use(requireAuth);

profileRouter.get("/", getProfileController);
profileRouter.patch("/", updateProfileController);

export default profileRouter;
