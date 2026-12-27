
import { Router } from "express";

import { requireAuth } from "../../auth/auth.middleware.js";

import {
  createScheduleEntryController,
  getTaskScheduleEntriesController,
  getScheduleEntryController,
  updateScheduleEntryController,
  deleteScheduleEntryController,
} from "./study-schedule.controller.js";

const studyScheduleRouter = Router();

studyScheduleRouter.use(requireAuth);

studyScheduleRouter.post(
  "/plans/:planId/tasks/:taskId/schedule",
  createScheduleEntryController,
);

studyScheduleRouter.get(
  "/plans/:planId/tasks/:taskId/schedule",
  getTaskScheduleEntriesController,
);

studyScheduleRouter.get(
  "/schedule/:scheduleId",
  getScheduleEntryController,
);

studyScheduleRouter.patch(
  "/schedule/:scheduleId",
  updateScheduleEntryController,
);

studyScheduleRouter.delete(
  "/schedule/:scheduleId",
  deleteScheduleEntryController,
);

export default studyScheduleRouter;
