"use client";
import { toast } from "sonner";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "@/services/http";

/**
 * Show a failed API call from a form.
 * - Field errors from the server (same zod schema) appear next to their fields.
 * - Everything else (wrong password, network error, too many attempts) appears as a toast.
 */
export function showFormError<T extends FieldValues>(error: unknown, setError?: UseFormSetError<T>) {
  if (error instanceof ApiError && error.fields && setError) {
    const fields = Object.entries(error.fields).filter(([name]) => name !== "_");
    fields.forEach(([name, message]) => setError(name as Path<T>, { type: "server", message }));
    if (fields.length) return;
  }
  toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
}
