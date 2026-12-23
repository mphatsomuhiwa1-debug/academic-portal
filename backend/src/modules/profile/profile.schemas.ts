
import { z } from "zod";

// Fields a student is allowed to update in their profile.
export const updateProfileSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100).optional(),

    lastName: z.string().trim().min(1).max(100).optional(),

    displayName: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .nullable()
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "Provide at least one profile field to update.",
    }
  );

export type UpdateProfileInput = z.infer<
  typeof updateProfileSchema
>;
