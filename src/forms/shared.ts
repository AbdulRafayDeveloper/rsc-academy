import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "@/config/accounts";

/** Field rules reused by several forms. */
export const emailField = z.string().trim().toLowerCase().max(254).email("Enter a valid email address");

export const newPasswordField = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(128, "Use 128 characters or fewer")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

/** For logging in: never reveal the password rules, only check something was typed. */
export const currentPasswordField = z.string().min(1, "Enter your password").max(128);

export const pinField = z.string().regex(/^\d{4}$/, "The PIN must be 4 digits");

export const objectIdField = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
