import { z } from "zod";
import { currentPasswordField } from "@/forms/shared";

/** "Ask a grown-up": the parent types their password on a child's session. */
export const parentUnlockSchema = z.object({ password: currentPasswordField });

export type ParentUnlockFormValues = z.input<typeof parentUnlockSchema>;
export type ParentUnlockRequest = z.output<typeof parentUnlockSchema>;
