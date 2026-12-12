import { isValidObjectId } from "mongoose";
import { type NextRequest } from "next/server";
import { updateChildSchema } from "@/forms/parent/child.form";
import type { ChildDetailResponse } from "@/services/parent/children/children.types";
import { Child } from "@/server/models/child.model";
import { LoginActivity } from "@/server/models/login-activity.model";
import { requireParent } from "@/server/lib/guards";
import { handle, noContent, notFound, ok, readBody } from "@/server/lib/http";
import { toActivityDto, toChildDto } from "@/server/lib/mappers";
import { revokeUserSessions } from "@/server/lib/sessions";

type Ctx = { params: Promise<{ id: string }> };

/** Ownership is part of every query: a parent can only reach their own children. */
async function ownChildId(ctx: Ctx, parentId: string) {
  const { id } = await ctx.params;
  if (!isValidObjectId(id) || !(await Child.exists({ _id: id, parentId }))) throw notFound("Child not found.");
  return id;
}

export const GET = handle(async (_req: NextRequest, ctx: Ctx) => {
  const { parentId } = await requireParent();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) throw notFound("Child not found.");
  const child = await Child.findOne({ _id: id, parentId }).lean();
  if (!child) throw notFound("Child not found.");
  const activity = await LoginActivity.find({ childId: id, parentId }).sort({ createdAt: -1 }).limit(50).lean();
  return ok<ChildDetailResponse>({ child: toChildDto(child), activity: activity.map(toActivityDto) });
});

/** Edit nickname, year group and picture. */
export const PATCH = handle(async (req: NextRequest, ctx: Ctx) => {
  const { parentId } = await requireParent();
  const id = await ownChildId(ctx, parentId);
  const input = await readBody(req, updateChildSchema);
  const child = await Child.findOneAndUpdate(
    { _id: id, parentId },
    { $set: { nickname: input.nickname, yearGroup: input.yearGroup, avatarId: input.avatarId } },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!child) throw notFound("Child not found.");
  return ok({ child: toChildDto(child) });
});

/** Remove a child, their login history and any session they have open. */
export const DELETE = handle(async (_req: NextRequest, ctx: Ctx) => {
  const { parentId } = await requireParent();
  const id = await ownChildId(ctx, parentId);
  await Promise.all([
    Child.deleteOne({ _id: id, parentId }),
    LoginActivity.deleteMany({ childId: id, parentId }),
    revokeUserSessions("child", id),
  ]);
  return noContent();
});
