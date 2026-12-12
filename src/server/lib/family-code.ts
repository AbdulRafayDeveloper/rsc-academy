import "server-only";
import { randomInt } from "node:crypto";
import { Parent } from "@/server/models/parent.model";

// No 0/O, 1/I/L: codes are typed by children.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const LENGTH = 6;

/** A random, unique family code such as FAM-7K2QXM. */
export async function generateFamilyCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    let code = "FAM-";
    for (let i = 0; i < LENGTH; i++) code += ALPHABET[randomInt(ALPHABET.length)];
    if (!(await Parent.exists({ familyCode: code }))) return code;
  }
  throw new Error("Could not generate a unique family code.");
}
