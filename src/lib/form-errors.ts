"use client";
import { toast } from "sonner";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "@/services/http";

/** The form-level slot for a server error shown in an inline box (see FormAlert). */
export const SERVER_ERROR = "root.server" as const;

/**
 * Show a failed API call from a form.
 * - Field errors from the server (same zod schema) appear next to their fields.
 * - Anything else (wrong password, network error, too many attempts):
 *   - `inline: true` (login screens): in the form's inline box, read from `errors.root?.server`
 *   - otherwise (inside the portals): as a toast
 */
export function showFormError<T extends FieldValues>(error: unknown, setError?: UseFormSetError<T>, options: { inline?: boolean } = {}) {
  if (error instanceof ApiError && error.fields && setError) {
    const fields = Object.entries(error.fields).filter(([name]) => name !== "_");
    fields.forEach(([name, message]) => setError(name as Path<T>, { type: "server", message }));
    if (fields.length) return;
  }
  const message = error instanceof Error ? error.message : "Something went wrong. Please try again.";
  if (options.inline && setError) setError(SERVER_ERROR, { type: "server", message });
  else toast.error(message);
}
