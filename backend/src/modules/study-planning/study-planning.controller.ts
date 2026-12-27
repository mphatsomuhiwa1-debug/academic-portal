
import type { Request, Response } from "express";

import {
  createStudyPlanSchema,
  updateStudyPlanSchema,
  studyPlanIdSchema,
} from "./study-planning.schemas.js";

import {
  createStudyPlan,
  getStudentStudyPlans,
  getStudentStudyPlan,
  updateStudyPlan,
  deleteStudyPlan,
} from "./study-planning.service.js";

export async function createStudyPlanController(
  req: Request,
  res: Response
) {
  try {
    const validation = createStudyPlanSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid study plan information.",
        errors: validation.error.flatten(),
      });
      return;
    }

    const plan = await createStudyPlan(
      req.auth!.userId,
      validation.data
    );

    res.status(201).json({
      success: true,
      message: "Study plan created successfully.",
      plan,
    });
  } catch (error) {
    console.error("Create study plan error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create study plan.",
    });
  }
}

export async function getStudyPlansController(
  req: Request,
  res: Response
) {
  try {
    const plans = await getStudentStudyPlans(req.auth!.userId);

    res.status(200).json({
      success: true,
      plans,
    });
  } catch (error) {
    console.error("Get study plans error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve study plans.",
    });
  }
}

export async function getStudyPlanController(
  req: Request,
  res: Response
) {
  try {
    const validation = studyPlanIdSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid study plan ID.",
      });
      return;
    }

    const plan = await getStudentStudyPlan(
      req.auth!.userId,
      validation.data.planId
    );

    if (!plan) {
      res.status(404).json({
        success: false,
        message: "Study plan not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      plan,
    });
  } catch (error) {
    console.error("Get study plan error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve study plan.",
    });
  }
}

export async function updateStudyPlanController(
  req: Request,
  res: Response
) {
  try {
    const paramsValidation = studyPlanIdSchema.safeParse(req.params);
    const bodyValidation = updateStudyPlanSchema.safeParse(req.body);

    if (!paramsValidation.success || !bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid study plan information.",
        errors: {
          params: paramsValidation.success
            ? undefined
            : paramsValidation.error.flatten(),
          body: bodyValidation.success
            ? undefined
            : bodyValidation.error.flatten(),
        },
      });
      return;
    }

    const plan = await updateStudyPlan(
      req.auth!.userId,
      paramsValidation.data.planId,
      bodyValidation.data
    );

    if (!plan) {
      res.status(404).json({
        success: false,
        message: "Study plan not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Study plan updated successfully.",
      plan,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "INVALID_PLAN_DATES"
    ) {
      res.status(400).json({
        success: false,
        message: "Start date cannot be after end date.",
      });
      return;
    }

    console.error("Update study plan error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update study plan.",
    });
  }
}

export async function deleteStudyPlanController(
  req: Request,
  res: Response
) {
  try {
    const validation = studyPlanIdSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid study plan ID.",
      });
      return;
    }

    const deleted = await deleteStudyPlan(
      req.auth!.userId,
      validation.data.planId
    );

    if (!deleted) {
      res.status(404).json({
        success: false,
        message: "Study plan not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Study plan deleted successfully.",
    });
  } catch (error) {
    console.error("Delete study plan error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete study plan.",
    });
  }
}
