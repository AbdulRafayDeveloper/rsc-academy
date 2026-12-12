import { type NextRequest } from "next/server";
import type { FamilySessionDto } from "@/services/public/auth/auth.types";
import { Child } from "@/server/models/child.model";
import { Parent } from "@/server/models/parent.model";
import { AUTH_COOKIES } from "@/server/lib/cookies";
import { getFamilyAuth } from "@/server/lib/guards";
import { handle, ok, unauthorised } from "@/server/lib/http";
import { toChildDto, toParentDto } from "@/server/lib/mappers";

/**
 * Who is signed in on this browser's family session.
 * - signed in: the parent (with their children) or the child
 * - access token expired but a refresh token exists: 401, so the client refreshes and retries
 * - nobody: null
 */
export const GET = handle(async (req: NextRequest) => {
  const auth = await getFamilyAuth();
  if (!auth) {
    if (req.cookies.get(AUTH_COOKIES.family.refresh)?.value) throw unauthorised();
    return ok<FamilySessionDto | null>(null);
  }

  if (auth.kind === "parent") {
    const [parent, children] = await Promise.all([
      Parent.findById(auth.parentId).lean(),
      Child.find({ parentId: auth.parentId }).sort({ createdAt: 1 }).lean(),
    ]);
    if (!parent) throw unauthorised();
    return ok<FamilySessionDto>({ kind: "parent", parent: toParentDto(parent), children: children.map(toChildDto) });
  }

  const [child, parent] = await Promise.all([
    Child.findOne({ _id: auth.childId, parentId: auth.parentId }).lean(),
    Parent.findById(auth.parentId).select("name").lean(),
  ]);
  if (!child || !parent) throw unauthorised();
  return ok<FamilySessionDto>({ kind: "child", child: toChildDto(child), parentFirstName: parent.name.split(" ")[0] });
});
