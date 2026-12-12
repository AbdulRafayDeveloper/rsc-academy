import { z } from "zod";
import { AVATAR_IDS, NICKNAME_MAX_LENGTH, YEAR_GROUPS } from "@/config/accounts";
import { pinField } from "@/forms/shared";

const nicknameField = z
  .string()
  .trim()
  .min(1, "Enter a first name or nickname")
  .max(NICKNAME_MAX_LENGTH, `Use ${NICKNAME_MAX_LENGTH} letters or fewer`);

const yearGroupField = z.coerce
  .number()
  .refine((n): n is (typeof YEAR_GROUPS)[number] => (YEAR_GROUPS as readonly number[]).includes(n), "Choose a year group");

const avatarField = z.enum(AVATAR_IDS, { error: "Choose a picture" });

/** Add a child: details and a PIN. */
export const createChildSchema = z.object({
  nickname: nicknameField,
  yearGroup: yearGroupField,
  avatarId: avatarField,
  pin: pinField,
});

/** The add-child form: the PIN is typed twice. */
export const createChildFormSchema = createChildSchema
  .extend({ pinConfirm: z.string() })
  .refine((v) => v.pin === v.pinConfirm, { message: "The PINs do not match", path: ["pinConfirm"] });

/** Edit a child's details (the PIN is changed separately). */
export const updateChildSchema = createChildSchema.omit({ pin: true });

/** Set a new PIN. Also unlocks a locked profile. */
export const childPinSchema = z.object({ pin: pinField });

export type CreateChildFormValues = z.input<typeof createChildFormSchema>;
export type CreateChildFormOutput = z.output<typeof createChildFormSchema>;
export type UpdateChildFormValues = z.input<typeof updateChildSchema>;
export type ChildPinFormValues = z.input<typeof childPinSchema>;
export type CreateChildRequest = z.output<typeof createChildSchema>;
export type UpdateChildRequest = z.output<typeof updateChildSchema>;
export type ChildPinRequest = z.output<typeof childPinSchema>;
