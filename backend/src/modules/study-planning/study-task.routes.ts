
import { Router } from "express";

import { requireAuth } from "../auth/auth.middleware.js";

import {
  createStudyTaskController,
  getStudyTasksController,
  getStudyTaskController,
  updateStudyTaskController,
  deleteStudyTaskController,
} from "./study-task.controller.js";

const studyTaskRouter = Router();

studyTaskRouter.use(requireAuth);

studyTaskRouter.post(
  "/plans/:planId/tasks",
  createStudyTaskController,
);

studyTaskRouter.get(
  "/plans/:planId/tasks",
  getStudyTasksController,
);

studyTaskRouter.get(
  "/tasks/:taskId",
  getStudyTaskController,
);

studyTaskRouter.patch(
  "/tasks/:taskId",
  updateStudyTaskController,
);

studyTaskRouter.delete(
  "/tasks/:taskId",
  deleteStudyTaskController,
);

export default studyTaskRouter;
