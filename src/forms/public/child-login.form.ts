import { z } from "zod";
import { objectIdField, pinField } from "@/forms/shared";
import { familyCodeField } from "./family-code.form";

/**
 * Child PIN sign-in. With a family code: the child's own device.
 * Without one: the parent's device, authorised by the parent's current session.
 */
export const childLoginSchema = z.object({
  childId: objectIdField,
  pin: pinField,
  familyCode: familyCodeField.optional(),
});

export type ChildLoginRequest = z.output<typeof childLoginSchema>;
