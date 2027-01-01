
import type { Request, Response, NextFunction } from "express";

import {
  getInstitutions,
  getInstitutionProgrammes,
  getInstitutionAcademicPeriods,
  getMyProgrammeModules,
} from "./academic.service.js";

import { institutionIdParamsSchema } from "./academic.schemas.js";

import {
  getStudentAcademicRecord,
  updateStudentAcademicRecord,
} from "./academic.service.js";

import { updateAcademicRecordSchema } from "./academic.schemas.js";

// GET /api/academic/institutions
export async function getInstitutionsController(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await getInstitutions();

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/academic/institutions/:institutionId/programmes
export async function getInstitutionProgrammesController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const validation = institutionIdParamsSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid institution ID",
      });
      return;
    }

    const result = await getInstitutionProgrammes(
      validation.data.institutionId
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/academic/institutions/:institutionId/periods
export async function getInstitutionAcademicPeriodsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const validation = institutionIdParamsSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid institution ID",
      });
      return;
    }

    const result = await getInstitutionAcademicPeriods(
      validation.data.institutionId
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}


export async function getMyAcademicRecordController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.auth!.userId;

    const record = await getStudentAcademicRecord(userId);

    res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateMyAcademicRecordController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const validation = updateAcademicRecordSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid academic record information",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const userId = req.auth!.userId;

    const record = await updateStudentAcademicRecord(
      userId,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Academic record saved successfully",
      data: record,
    });
  } catch (error) {
    if (error instanceof Error) {
      const errors: Record<string, { status: number; message: string }> = {
        PROGRAMME_NOT_FOUND: {
          status: 404,
          message: "The selected programme was not found or is inactive",
        },
        INVALID_YEAR_OF_STUDY: {
          status: 400,
          message: "The selected year exceeds the programme duration",
        },
        INVALID_ACADEMIC_PERIOD: {
          status: 400,
          message: "The selected academic period is invalid",
        },
      };

      const knownError = errors[error.message];

      if (knownError) {
        res.status(knownError.status).json({
          success: false,
          message: knownError.message,
        });
        return;
      }
    }

    next(error);
  }
}

export async function getMyProgrammeModulesController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const modules = await getMyProgrammeModules(req.auth!.userId);

    res.status(200).json({
      success: true,
      data: modules,
    });
  } catch (error) {
    next(error);
  }
}