import { type NextRequest } from "next/server";
import { parentUnlockSchema } from "@/forms/public/parent-unlock.form";
import { Parent } from "@/server/models/parent.model";
import { getFamilyAuth } from "@/server/lib/guards";
import { AppError, handle, invalidCredentials, ok, readBody, unauthorised } from "@/server/lib/http";
import { toParentDto } from "@/server/lib/mappers";
import { verifySecret } from "@/server/lib/password";
import { rateLimit } from "@/server/lib/rate-limit";
import { revokeSessionById, startSession } from "@/server/lib/sessions";

/**
 * "Ask a grown-up": a child's session opened a parent page. The parent types their password,
 * the child's session ends and the parent's session starts on this device.
 */
export const POST = handle(async (req: NextRequest) => {
  const auth = await getFamilyAuth();
  if (!auth) throw unauthorised();
  if (auth.kind !== "child") throw new AppError(409, "already_parent", "A grown-up is already signed in.");

  await rateLimit(`parent-unlock:${auth.parentId}`, 10, 900);
  const { password } = await readBody(req, parentUnlockSchema);

  const parent = await Parent.findById(auth.parentId).select("+passwordHash");
  if (!(await verifySecret(password, parent?.passwordHash)) || !parent) throw invalidCredentials("That password is not right.");

  await revokeSessionById(auth.sessionId);
  const res = ok({ parent: toParentDto(parent) });
  await startSession(res, req, { type: "parent", id: parent.id });
  return res;
});
