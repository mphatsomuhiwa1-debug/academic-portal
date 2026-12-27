
import { Router } from "express";

import { requireAuth } from "../auth/auth.middleware.js";

import {
  createStudyPlanController,
  getStudyPlansController,
  getStudyPlanController,
  updateStudyPlanController,
  deleteStudyPlanController,
} from "./study-planning.controller.js";

const studyPlanningRouter = Router();

studyPlanningRouter.use(requireAuth);

studyPlanningRouter.post(
  "/plans",
  createStudyPlanController
);

studyPlanningRouter.get(
  "/plans",
  getStudyPlansController
);

studyPlanningRouter.get(
  "/plans/:planId",
  getStudyPlanController
);

studyPlanningRouter.patch(
  "/plans/:planId",
  updateStudyPlanController
);

studyPlanningRouter.delete(
  "/plans/:planId",
  deleteStudyPlanController
);

export default studyPlanningRouter;
