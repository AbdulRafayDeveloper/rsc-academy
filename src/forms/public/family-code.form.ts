import { z } from "zod";

export const familyCodeField = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^FAM-[A-Z0-9]{4,8}$/, "That doesn't look like a family code. It starts with FAM-");

export const familyCodeSchema = z.object({ familyCode: familyCodeField });

export type FamilyCodeFormValues = z.input<typeof familyCodeSchema>;
export type FamilyLookupRequest = z.output<typeof familyCodeSchema>;
