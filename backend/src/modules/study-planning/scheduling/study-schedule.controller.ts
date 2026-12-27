
import type { Request, Response } from "express";

import {
  createScheduleEntrySchema,
  updateScheduleEntrySchema,
  scheduleTaskParamsSchema,
  scheduleEntryIdSchema,
} from "./study-schedule.schemas.js";

import {
  createScheduleEntry,
  getTaskScheduleEntries,
  getScheduleEntry,
  updateScheduleEntry,
  deleteScheduleEntry,
} from "./study-schedule.service.js";

function handleScheduleError(
  error: unknown,
  res: Response,
  operation: string,
) {
  if (
    error instanceof Error &&
    error.message === "SCHEDULE_CONFLICT"
  ) {
    return res.status(409).json({
      success: false,
      message: "This time slot overlaps another scheduled study task.",
      code: "SCHEDULE_CONFLICT",
    });
  }

  if (
    error instanceof Error &&
    error.message === "INVALID_SCHEDULE_TIME"
  ) {
    return res.status(400).json({
      success: false,
      message: "End time must be after start time.",
    });
  }

  console.error(`${operation} error:`, error);

  return res.status(500).json({
    success: false,
    message: "Unable to process the schedule request.",
  });
}

// CREATE

export async function createScheduleEntryController(
  req: Request,
  res: Response,
) {
  try {
    const params = scheduleTaskParamsSchema.safeParse(
      req.params,
    );

    const body = createScheduleEntrySchema.safeParse(
      req.body,
    );

    if (!params.success || !body.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule information.",
        errors: {
          params: params.success
            ? undefined
            : params.error.flatten(),
          body: body.success
            ? undefined
            : body.error.flatten(),
        },
      });
    }

    const entry = await createScheduleEntry(
      req.auth!.userId,
      params.data.planId,
      params.data.taskId,
      body.data,
    );

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Study task not found.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Schedule entry created successfully.",
      data: entry,
    });
  } catch (error) {
    return handleScheduleError(
      error,
      res,
      "Create schedule entry",
    );
  }
}

// LIST

export async function getTaskScheduleEntriesController(
  req: Request,
  res: Response,
) {
  try {
    const params = scheduleTaskParamsSchema.safeParse(
      req.params,
    );

    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan or task ID.",
      });
    }

    const entries = await getTaskScheduleEntries(
      req.auth!.userId,
      params.data.planId,
      params.data.taskId,
    );

    if (!entries) {
      return res.status(404).json({
        success: false,
        message: "Study task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: entries,
    });
  } catch (error) {
    return handleScheduleError(
      error,
      res,
      "Get schedule entries",
    );
  }
}

// GET ONE

export async function getScheduleEntryController(
  req: Request,
  res: Response,
) {
  try {
    const params = scheduleEntryIdSchema.safeParse(
      req.params,
    );

    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule entry ID.",
      });
    }

    const entry = await getScheduleEntry(
      req.auth!.userId,
      params.data.scheduleId,
    );

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Schedule entry not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: entry,
    });
  } catch (error) {
    return handleScheduleError(
      error,
      res,
      "Get schedule entry",
    );
  }
}

// UPDATE

export async function updateScheduleEntryController(
  req: Request,
  res: Response,
) {
  try {
    const params = scheduleEntryIdSchema.safeParse(
      req.params,
    );

    const body = updateScheduleEntrySchema.safeParse(
      req.body,
    );

    if (!params.success || !body.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule information.",
        errors: {
          params: params.success
            ? undefined
            : params.error.flatten(),
          body: body.success
            ? undefined
            : body.error.flatten(),
        },
      });
    }

    const entry = await updateScheduleEntry(
      req.auth!.userId,
      params.data.scheduleId,
      body.data,
    );

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Schedule entry not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Schedule entry updated successfully.",
      data: entry,
    });
  } catch (error) {
    return handleScheduleError(
      error,
      res,
      "Update schedule entry",
    );
  }
}

// DELETE

export async function deleteScheduleEntryController(
  req: Request,
  res: Response,
) {
  try {
    const params = scheduleEntryIdSchema.safeParse(
      req.params,
    );

    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule entry ID.",
      });
    }

    const deleted = await deleteScheduleEntry(
      req.auth!.userId,
      params.data.scheduleId,
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Schedule entry not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Schedule entry deleted successfully.",
    });
  } catch (error) {
    return handleScheduleError(
      error,
      res,
      "Delete schedule entry",
    );
  }
}
