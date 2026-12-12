import { z } from "zod";
import { currentPasswordField, emailField } from "@/forms/shared";

export const loginSchema = z.object({
  email: emailField,
  password: currentPasswordField,
});

export type LoginFormValues = z.input<typeof loginSchema>;
export type LoginRequest = z.output<typeof loginSchema>;
