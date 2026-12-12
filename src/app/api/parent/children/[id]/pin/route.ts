import { isValidObjectId } from "mongoose";
import { type NextRequest } from "next/server";
import { childPinSchema } from "@/forms/parent/child.form";
import { Child } from "@/server/models/child.model";
import { LoginActivity } from "@/server/models/login-activity.model";
import { requireParent } from "@/server/lib/guards";
import { handle, notFound, ok, readBody } from "@/server/lib/http";
import { toChildDto } from "@/server/lib/mappers";
import { hashSecret } from "@/server/lib/password";
import { revokeUserSessions } from "@/server/lib/sessions";

type Ctx = { params: Promise<{ id: string }> };

/** Set a new PIN for a child. Also unlocks a locked profile and signs the child out elsewhere. */
export const POST = handle(async (req: NextRequest, ctx: Ctx) => {
  const { parentId } = await requireParent();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) throw notFound("Child not found.");
  const { pin } = await readBody(req, childPinSchema);

  const before = await Child.findOne({ _id: id, parentId }).lean();
  if (!before) throw notFound("Child not found.");

  const child = await Child.findOneAndUpdate(
    { _id: id, parentId },
    { $set: { pinHash: await hashSecret(pin), failedPinAttempts: 0, lockedAt: null } },
    { returnDocument: "after" },
  ).lean();
  if (!child) throw notFound("Child not found.");

  await LoginActivity.create({ childId: id, parentId, outcome: before.lockedAt ? "unlocked" : "pin_reset", method: "parent" });
  await revokeUserSessions("child", id);
  return ok({ child: toChildDto(child) });
});
