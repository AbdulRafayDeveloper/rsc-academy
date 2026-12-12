import { type NextRequest } from "next/server";
import { changePasswordSchema } from "@/forms/parent/account.form";
import { Parent } from "@/server/models/parent.model";
import { requireParent } from "@/server/lib/guards";
import { handle, invalidCredentials, noContent, readBody, unauthorised } from "@/server/lib/http";
import { hashSecret, verifySecret } from "@/server/lib/password";
import { rateLimit } from "@/server/lib/rate-limit";
import { revokeUserSessions } from "@/server/lib/sessions";

/** Change password. Signs the parent out on every other device. */
export const POST = handle(async (req: NextRequest) => {
  const { parentId, sessionId } = await requireParent();
  await rateLimit(`change-password:${parentId}`, 10, 900);
  const input = await readBody(req, changePasswordSchema);

  const parent = await Parent.findById(parentId).select("+passwordHash");
  if (!parent) throw unauthorised();
  if (!(await verifySecret(input.current, parent.passwordHash))) throw invalidCredentials("Your current password is not right.");

  parent.passwordHash = await hashSecret(input.next);
  parent.passwordChangedAt = new Date();
  await parent.save();
  await revokeUserSessions("parent", parentId, sessionId);
  return noContent();
});
