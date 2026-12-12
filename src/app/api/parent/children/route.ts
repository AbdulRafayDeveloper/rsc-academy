import { type NextRequest } from "next/server";
import { createChildSchema } from "@/forms/parent/child.form";
import type { ChildrenListResponse } from "@/services/parent/children/children.types";
import { Child } from "@/server/models/child.model";
import { LoginActivity } from "@/server/models/login-activity.model";
import { Parent } from "@/server/models/parent.model";
import { requireParent } from "@/server/lib/guards";
import { AppError, handle, ok, readBody, unauthorised } from "@/server/lib/http";
import { toActivityDto, toChildDto } from "@/server/lib/mappers";
import { hashSecret } from "@/server/lib/password";

const MAX_CHILDREN_PER_FAMILY = 10;

/** The signed-in parent's children, family code and recent child login activity. */
export const GET = handle(async () => {
  const { parentId } = await requireParent();
  const [parent, children, activity] = await Promise.all([
    Parent.findById(parentId).select("familyCode").lean(),
    Child.find({ parentId }).sort({ createdAt: 1 }).lean(),
    LoginActivity.find({ parentId }).sort({ createdAt: -1 }).limit(50).lean(),
  ]);
  if (!parent) throw unauthorised();
  return ok<ChildrenListResponse>({
    familyCode: parent.familyCode,
    children: children.map(toChildDto),
    activity: activity.map(toActivityDto),
  });
});

/** Add a child with a nickname, year group, picture and PIN. */
export const POST = handle(async (req: NextRequest) => {
  const { parentId } = await requireParent();
  const input = await readBody(req, createChildSchema);

  if ((await Child.countDocuments({ parentId })) >= MAX_CHILDREN_PER_FAMILY) {
    throw new AppError(409, "too_many_children", `A family account can have up to ${MAX_CHILDREN_PER_FAMILY} children.`);
  }
  const child = await Child.create({
    parentId,
    nickname: input.nickname,
    yearGroup: input.yearGroup,
    avatarId: input.avatarId,
    pinHash: await hashSecret(input.pin),
  });
  return ok({ child: toChildDto(child) }, 201);
});
