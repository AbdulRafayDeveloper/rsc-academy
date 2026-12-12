import type { AdminDirectoryResponse } from "@/services/admin/accounts/accounts.types";
import { Child } from "@/server/models/child.model";
import { LoginActivity } from "@/server/models/login-activity.model";
import { Parent } from "@/server/models/parent.model";
import { requireAdmin } from "@/server/lib/guards";
import { handle, ok } from "@/server/lib/http";
import { toChildDto, toParentDto } from "@/server/lib/mappers";

/** Every parent and learner, for the admin Parents and Learners pages. */
export const GET = handle(async () => {
  await requireAdmin();
  const [parents, children, lastLogins] = await Promise.all([
    Parent.find().sort({ createdAt: -1 }).lean(),
    Child.find().sort({ createdAt: 1 }).lean(),
    LoginActivity.aggregate<{ _id: unknown; at: Date }>([
      { $match: { outcome: "success" } },
      { $group: { _id: "$childId", at: { $max: "$createdAt" } } },
    ]),
  ]);

  const parentName = new Map(parents.map((p) => [p._id.toString(), p.name]));
  const childCount = new Map<string, number>();
  for (const c of children) childCount.set(c.parentId.toString(), (childCount.get(c.parentId.toString()) ?? 0) + 1);
  const lastLogin = new Map(lastLogins.map((l) => [String(l._id), l.at]));

  return ok<AdminDirectoryResponse>({
    parents: parents.map((p) => ({ ...toParentDto(p), childCount: childCount.get(p._id.toString()) ?? 0 })),
    learners: children.map((c) => ({
      ...toChildDto(c),
      parentName: parentName.get(c.parentId.toString()) ?? "Unknown",
      lastLoginAt: lastLogin.get(c._id.toString())?.toISOString(),
    })),
  });
});
