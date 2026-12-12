import { type NextRequest } from "next/server";
import { profileSchema } from "@/forms/parent/account.form";
import type { AccountResponse } from "@/services/parent/account/account.types";
import { DataRequest } from "@/server/models/data-request.model";
import { LoginActivity } from "@/server/models/login-activity.model";
import { Parent } from "@/server/models/parent.model";
import { requireParent } from "@/server/lib/guards";
import { AppError, handle, isDuplicateKey, ok, readBody, unauthorised } from "@/server/lib/http";
import { toActivityDto, toConsentDto, toDataRequestDto, toParentDto } from "@/server/lib/mappers";

/** The signed-in parent's account details, consent record and children's login activity. */
export const GET = handle(async () => {
  const { parentId } = await requireParent();
  const [parent, activity, dataRequests] = await Promise.all([
    Parent.findById(parentId).lean(),
    LoginActivity.find({ parentId }).sort({ createdAt: -1 }).limit(50).lean(),
    DataRequest.find({ parentId }).sort({ createdAt: -1 }).lean(),
  ]);
  if (!parent) throw unauthorised();
  return ok<AccountResponse>({
    parent: toParentDto(parent),
    consent: toConsentDto(parent),
    activity: activity.map(toActivityDto),
    dataRequests: dataRequests.map(toDataRequestDto),
  });
});

/** Update name and email. */
export const PATCH = handle(async (req: NextRequest) => {
  const { parentId } = await requireParent();
  const input = await readBody(req, profileSchema);

  if (await Parent.exists({ email: input.email, _id: { $ne: parentId } })) {
    throw new AppError(409, "email_taken", "That email is already in use.");
  }
  try {
    const parent = await Parent.findByIdAndUpdate(
      parentId,
      { $set: { name: input.name, email: input.email } },
      { returnDocument: "after", runValidators: true },
    ).lean();
    if (!parent) throw unauthorised();
    return ok({ parent: toParentDto(parent) });
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError(409, "email_taken", "That email is already in use.");
    throw error;
  }
});
