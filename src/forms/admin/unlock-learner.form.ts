import { z } from "zod";

export const unlockLearnerSchema = z.object({
  reason: z.string().trim().min(5, "A reason is required (at least 5 characters)").max(300),
});

export type UnlockLearnerFormValues = z.input<typeof unlockLearnerSchema>;
export type UnlockLearnerRequest = z.output<typeof unlockLearnerSchema>;
