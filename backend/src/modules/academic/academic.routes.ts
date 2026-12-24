
import { Router } from "express";

import {
  getInstitutionsController,
  getInstitutionProgrammesController,
  getInstitutionAcademicPeriodsController,
} from "./academic.controller.js";

import {
  getMyAcademicRecordController,
  updateMyAcademicRecordController,
} from "./academic.controller.js";

import { requireAuth } from "./../auth/auth.middleware.js";


const academicRouter = Router();

academicRouter.get(
  "/institutions",
  getInstitutionsController
);

academicRouter.get(
  "/institutions/:institutionId/programmes",
  getInstitutionProgrammesController
);

academicRouter.get(
  "/institutions/:institutionId/periods",
  getInstitutionAcademicPeriodsController
);

academicRouter.get(
  "/me",
  requireAuth,
  getMyAcademicRecordController
);

academicRouter.put(
  "/me",
  requireAuth,
  updateMyAcademicRecordController
);

export default academicRouter;

