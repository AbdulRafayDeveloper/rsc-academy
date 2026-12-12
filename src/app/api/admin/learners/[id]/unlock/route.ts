import { isValidObjectId } from "mongoose";
import { type NextRequest } from "next/server";
import { unlockLearnerSchema } from "@/forms/admin/unlock-learner.form";
import { Child } from "@/server/models/child.model";
import { LoginActivity } from "@/server/models/login-activity.model";
import { requireAdmin } from "@/server/lib/guards";
import { AppError, handle, notFound, ok, readBody } from "@/server/lib/http";
import { toChildDto } from "@/server/lib/mappers";

type Ctx = { params: Promise<{ id: string }> };

/** Unlock a learner's profile after too many wrong PINs. A reason is required. */
export const POST = handle(async (req: NextRequest, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) throw notFound("Learner not found.");
  await readBody(req, unlockLearnerSchema);

  const child = await Child.findOneAndUpdate(
    { _id: id, lockedAt: { $ne: null } },
    { $set: { lockedAt: null, failedPinAttempts: 0 } },
    { returnDocument: "after" },
  ).lean();
  if (!child) {
    if (await Child.exists({ _id: id })) throw new AppError(409, "not_locked", "This profile is not locked.");
    throw notFound("Learner not found.");
  }
  await LoginActivity.create({ childId: child._id, parentId: child.parentId, outcome: "unlocked", method: "admin" });
  return ok({ child: toChildDto(child) });
});
