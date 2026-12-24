
import { z } from "zod";

export const institutionIdParamsSchema = z.object({
  institutionId: z.string().uuid("Invalid institution ID"),
});

export const updateAcademicRecordSchema = z.object({
  programmeId: z.string().uuid("Invalid programme ID"),

  yearOfStudy: z
    .number()
    .int()
    .positive("Year of study must be greater than zero"),

  academicPeriodId: z.string().uuid("Invalid academic period ID"),
});

export type UpdateAcademicRecordInput = z.infer<
  typeof updateAcademicRecordSchema
>;
