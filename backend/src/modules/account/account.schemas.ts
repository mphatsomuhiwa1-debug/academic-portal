
import { z } from "zod";

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(12).max(128),
}).refine(
  (data) => data.currentPassword !== data.newPassword,
  {
    message: "Your new password must be different.",
    path: ["newPassword"],
  }
);

export type ChangePasswordInput = z.infer<
  typeof changePasswordSchema
>;
