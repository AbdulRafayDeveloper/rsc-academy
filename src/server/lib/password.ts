import "server-only";
import bcrypt from "bcryptjs";
import { BCRYPT_COST } from "./auth-constants";

/** Hash a password or PIN. Plain text is never stored or logged. */
export function hashSecret(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

// Compared against when an account does not exist, so a failed login takes the same time either way.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);

export function verifySecret(plain: string, hash: string | null | undefined): Promise<boolean> {
  return bcrypt.compare(plain, hash ?? DUMMY_HASH).then((match) => match && !!hash);
}
