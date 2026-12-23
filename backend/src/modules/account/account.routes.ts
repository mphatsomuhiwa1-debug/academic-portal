
import { Router } from "express";

import { requireAuth } from "../auth/auth.middleware.js";

import {
  changePasswordController,
  getSessionsController,
  revokeSessionController,
} from "./account.controller.js";

import {
  requestDeletionController,
  cancelDeletionController,
} from "./account.controller.js";

const accountRouter = Router();

accountRouter.use(requireAuth);

accountRouter.patch(
  "/password",
  changePasswordController
);

accountRouter.get(
  "/sessions",
  getSessionsController
);

accountRouter.delete(
  "/sessions/:sessionId",
  revokeSessionController
);

accountRouter.post(
  "/deletion-request",
  requestDeletionController
);

accountRouter.post(
  "/cancel-deletion",
  cancelDeletionController
);

export default accountRouter;
