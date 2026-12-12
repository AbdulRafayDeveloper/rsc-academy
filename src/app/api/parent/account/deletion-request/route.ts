import { type NextRequest } from "next/server";
import { deletionRequestSchema } from "@/forms/parent/account.form";
import { DataRequest } from "@/server/models/data-request.model";
import { Parent } from "@/server/models/parent.model";
import { requireParent } from "@/server/lib/guards";
import { AppError, handle, invalidCredentials, ok, readBody, unauthorised } from "@/server/lib/http";
import { toDataRequestDto } from "@/server/lib/mappers";
import { verifySecret } from "@/server/lib/password";
import { rateLimit } from "@/server/lib/rate-limit";

/** Ask for the account and children's data to be deleted. Confirmed with the parent's password. */
export const POST = handle(async (req: NextRequest) => {
  const { parentId } = await requireParent();
  await rateLimit(`deletion-request:${parentId}`, 5, 3600);
  const { password } = await readBody(req, deletionRequestSchema);

  const parent = await Parent.findById(parentId).select("+passwordHash");
  if (!parent) throw unauthorised();
  if (!(await verifySecret(password, parent.passwordHash))) throw invalidCredentials("Your password is not right.");
  if (await DataRequest.exists({ parentId, kind: "deletion", status: "received" })) {
    throw new AppError(409, "already_requested", "You already have a deletion request in progress.");
  }

  const request = await DataRequest.create({ parentId, kind: "deletion" });
  return ok({ request: toDataRequestDto(request) }, 201);
});
