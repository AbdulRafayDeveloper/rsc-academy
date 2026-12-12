import { z } from "zod";
import { currentPasswordField, emailField } from "@/forms/shared";

export const adminLoginSchema = z.object({
  email: emailField,
  password: currentPasswordField,
});

export type AdminLoginFormValues = z.input<typeof adminLoginSchema>;
export type AdminLoginRequest = z.output<typeof adminLoginSchema>;
