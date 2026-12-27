
import { z } from "zod";

// Shared date validation
const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must use YYYY-MM-DD format.",
);

// ==========================================
// STUDY PLAN VALIDATION
// ==========================================

export const createStudyPlanSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  startDate: dateSchema.nullable().optional(),
  endDate: dateSchema.nullable().optional(),
}).refine(
  (data) =>
    !data.startDate ||
    !data.endDate ||
    data.startDate <= data.endDate,
  {
    message: "Start date cannot be after end date.",
    path: ["endDate"],
  },
);

export const updateStudyPlanSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  startDate: dateSchema.nullable().optional(),
  endDate: dateSchema.nullable().optional(),
  status: z.enum(["active", "completed", "archived"]).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided.",
  },
);

export const studyPlanIdSchema = z.object({
  planId: z.string().uuid("Invalid study plan ID."),
});

// Alias used by the Study Task controller.
export const planIdParamSchema = studyPlanIdSchema;

export type CreateStudyPlanInput = z.infer<
  typeof createStudyPlanSchema
>;

export type UpdateStudyPlanInput = z.infer<
  typeof updateStudyPlanSchema
>;

// ==========================================
// STUDY TASK VALIDATION
// ==========================================

export const createStudyTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  moduleId: z.string().uuid().nullable().optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  estimatedDurationMinutes: z.number().int().positive().nullable().optional(),
  dueAt: z.string().datetime({ offset: true }).nullable().optional(),
});

export const updateStudyTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  moduleId: z.string().uuid().nullable().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum([
    "pending",
    "in_progress",
    "completed",
    "cancelled",
  ]).optional(),
  estimatedDurationMinutes: z.number().int().positive().nullable().optional(),
  dueAt: z.string().datetime({ offset: true }).nullable().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided.",
  },
);

export const taskIdParamSchema = z.object({
  taskId: z.string().uuid("Invalid study task ID."),
});

export type CreateStudyTaskInput = z.infer<
  typeof createStudyTaskSchema
>;

export type UpdateStudyTaskInput = z.infer<
  typeof updateStudyTaskSchema
>;
