import { z } from "zod";
import { emailField, newPasswordField } from "@/forms/shared";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80, "Use 80 characters or fewer"),
  email: emailField,
  password: newPasswordField,
  terms: z.literal(true, { error: "You need to accept the Terms and Privacy Notice" }),
  adult: z.literal(true, { error: "Please confirm you are a parent or guardian aged 18 or over" }),
  marketing: z.boolean().optional(),
});

export type SignupFormValues = z.input<typeof signupSchema>;
export type SignupRequest = z.output<typeof signupSchema>;
