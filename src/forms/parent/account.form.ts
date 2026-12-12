import { z } from "zod";
import { currentPasswordField, emailField, newPasswordField } from "@/forms/shared";

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80, "Use 80 characters or fewer"),
  email: emailField,
});

/** The form: new password typed twice. */
export const changePasswordFormSchema = z
  .object({ current: currentPasswordField, next: newPasswordField, confirm: z.string() })
  .refine((v) => v.next === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

/** The API request. */
export const changePasswordSchema = z.object({ current: currentPasswordField, next: newPasswordField });

/** Confirm a data deletion request with the account password. */
export const deletionRequestSchema = z.object({ password: currentPasswordField });

export type ProfileFormValues = z.input<typeof profileSchema>;
export type ProfileRequest = z.output<typeof profileSchema>;
export type ChangePasswordFormValues = z.input<typeof changePasswordFormSchema>;
export type ChangePasswordRequest = z.output<typeof changePasswordSchema>;
export type DeletionRequestRequest = z.output<typeof deletionRequestSchema>;
