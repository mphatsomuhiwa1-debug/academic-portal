
import type { Request, Response } from "express";

import {
  createStudyTaskSchema,
  updateStudyTaskSchema,
  taskIdParamSchema,
  planIdParamSchema,
} from "./study-planning.schemas.js";

import {
  createStudyTask,
  getStudyTasks,
  getStudyTask,
  updateStudyTask,
  deleteStudyTask,
} from "./study-planning.service.js";

// CREATE TASK
export async function createStudyTaskController(
  req: Request,
  res: Response,
) {
  try {
    const params = planIdParamSchema.safeParse(req.params);
    const body = createStudyTaskSchema.safeParse(req.body);

    if (!params.success || !body.success) {
      return res.status(400).json({
        message: "Invalid task information.",
        errors: {
          params: params.success ? undefined : params.error.flatten(),
          body: body.success ? undefined : body.error.flatten(),
        },
      });
    }

    const task = await createStudyTask(
      req.auth!.userId,
      params.data.planId,
      body.data,
    );

    if (!task) {
      return res.status(404).json({
        message: "Study plan not found.",
      });
    }

    return res.status(201).json({
      message: "Study task created successfully.",
      data: task,
    });
  } catch (error) {
    console.error("Create study task error:", error);

    return res.status(500).json({
      message: "Unable to create study task.",
    });
  }
}

// GET ALL TASKS IN A PLAN
export async function getStudyTasksController(
  req: Request,
  res: Response,
) {
  try {
    const params = planIdParamSchema.safeParse(req.params);

    if (!params.success) {
      return res.status(400).json({
        message: "Invalid study plan ID.",
      });
    }

    const tasks = await getStudyTasks(
      req.auth!.userId,
      params.data.planId,
    );

    if (!tasks) {
      return res.status(404).json({
        message: "Study plan not found.",
      });
    }

    return res.status(200).json({
      data: tasks,
    });
  } catch (error) {
    console.error("Get study tasks error:", error);

    return res.status(500).json({
      message: "Unable to retrieve study tasks.",
    });
  }
}

// GET ONE TASK
export async function getStudyTaskController(
  req: Request,
  res: Response,
) {
  try {
    const params = taskIdParamSchema.safeParse(req.params);

    if (!params.success) {
      return res.status(400).json({
        message: "Invalid task ID.",
      });
    }

    const task = await getStudyTask(
      req.auth!.userId,
      params.data.taskId,
    );

    if (!task) {
      return res.status(404).json({
        message: "Study task not found.",
      });
    }

    return res.status(200).json({
      data: task,
    });
  } catch (error) {
    console.error("Get study task error:", error);

    return res.status(500).json({
      message: "Unable to retrieve study task.",
    });
  }
}

// UPDATE TASK
export async function updateStudyTaskController(
  req: Request,
  res: Response,
) {
  try {
    const params = taskIdParamSchema.safeParse(req.params);
    const body = updateStudyTaskSchema.safeParse(req.body);

    if (!params.success || !body.success) {
      return res.status(400).json({
        message: "Invalid task information.",
        errors: {
          params: params.success ? undefined : params.error.flatten(),
          body: body.success ? undefined : body.error.flatten(),
        },
      });
    }

    const task = await updateStudyTask(
      req.auth!.userId,
      params.data.taskId,
      body.data,
    );

    if (!task) {
      return res.status(404).json({
        message: "Study task not found.",
      });
    }

    return res.status(200).json({
      message: "Study task updated successfully.",
      data: task,
    });
  } catch (error) {
    console.error("Update study task error:", error);

    return res.status(500).json({
      message: "Unable to update study task.",
    });
  }
}

// DELETE TASK
export async function deleteStudyTaskController(
  req: Request,
  res: Response,
) {
  try {
    const params = taskIdParamSchema.safeParse(req.params);

    if (!params.success) {
      return res.status(400).json({
        message: "Invalid task ID.",
      });
    }

    const deleted = await deleteStudyTask(
      req.auth!.userId,
      params.data.taskId,
    );

    if (!deleted) {
      return res.status(404).json({
        message: "Study task not found.",
      });
    }

    return res.status(200).json({
      message: "Study task deleted successfully.",
    });
  } catch (error) {
    console.error("Delete study task error:", error);

    return res.status(500).json({
      message: "Unable to delete study task.",
    });
  }
}
