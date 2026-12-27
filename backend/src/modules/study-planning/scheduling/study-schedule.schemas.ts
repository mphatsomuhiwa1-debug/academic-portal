
import { z } from "zod";

const dateTimeSchema = z.string().datetime({
  offset: true,
});

export const createScheduleEntrySchema = z.object({
  startsAt: dateTimeSchema,
  endsAt: dateTimeSchema,
}).refine(
  (data) =>
    new Date(data.startsAt).getTime() <
    new Date(data.endsAt).getTime(),
  {
    message: "End time must be after start time.",
    path: ["endsAt"],
  },
);

export const updateScheduleEntrySchema = z.object({
  startsAt: dateTimeSchema.optional(),
  endsAt: dateTimeSchema.optional(),
  status: z.enum([
    "scheduled",
    "completed",
    "cancelled",
  ]).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided.",
  },
).refine(
  (data) =>
    data.startsAt === undefined ||
    data.endsAt === undefined ||
    new Date(data.startsAt).getTime() <
      new Date(data.endsAt).getTime(),
  {
    message: "End time must be after start time.",
    path: ["endsAt"],
  },
);

export const scheduleTaskParamsSchema = z.object({
  planId: z.string().uuid(),
  taskId: z.string().uuid(),
});

export const scheduleEntryIdSchema = z.object({
  scheduleId: z.string().uuid(),
});

export type CreateScheduleEntryInput =
  z.infer<typeof createScheduleEntrySchema>;

export type UpdateScheduleEntryInput =
  z.infer<typeof updateScheduleEntrySchema>;
