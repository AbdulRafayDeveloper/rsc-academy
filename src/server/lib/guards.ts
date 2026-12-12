import "server-only";
import { cookies } from "next/headers";
import { Admin } from "@/server/models/admin.model";
import { Child } from "@/server/models/child.model";
import { Parent } from "@/server/models/parent.model";
import { AUTH_COOKIES } from "./cookies";
import { AppError, unauthorised } from "./http";
import { isSessionActive } from "./sessions";
import { verifyAccessToken, type AccessClaims, type Realm } from "./tokens";

/**
 * Guards read the user's identity from the verified access token cookie. Routes never take
 * the signed-in user's id from the URL, query or body.
 */
async function readClaims(realm: Realm): Promise<AccessClaims | null> {
  const token = (await cookies()).get(AUTH_COOKIES[realm].access)?.value;
  const claims = await verifyAccessToken(realm, token);
  if (!claims || !(await isSessionActive(claims.sid))) return null;
  return claims;
}

export interface AdminAuth {
  adminId: string;
  sessionId: string;
}
export interface ParentAuth {
  parentId: string;
  sessionId: string;
}
export interface ChildAuth {
  childId: string;
  parentId: string;
  sessionId: string;
}
export type FamilyAuth = ({ kind: "parent" } & ParentAuth) | ({ kind: "child" } & ChildAuth);

export async function requireAdmin(): Promise<AdminAuth> {
  const claims = await readClaims("admin");
  if (!claims || claims.typ !== "admin") throw unauthorised("Please sign in as an admin.");
  if (!(await Admin.exists({ _id: claims.sub, status: "active" }))) throw unauthorised("Please sign in as an admin.");
  return { adminId: claims.sub, sessionId: claims.sid };
}

/** The current family session (parent or child), or null when nobody is signed in. */
export async function getFamilyAuth(): Promise<FamilyAuth | null> {
  const claims = await readClaims("family");
  if (!claims) return null;
  if (claims.typ === "parent") {
    if (!(await Parent.exists({ _id: claims.sub }))) return null;
    return { kind: "parent", parentId: claims.sub, sessionId: claims.sid };
  }
  if (claims.typ === "child" && claims.pid) {
    if (!(await Child.exists({ _id: claims.sub, parentId: claims.pid }))) return null;
    return { kind: "child", childId: claims.sub, parentId: claims.pid, sessionId: claims.sid };
  }
  return null;
}

export async function requireParent(): Promise<ParentAuth> {
  const auth = await getFamilyAuth();
  if (!auth) throw unauthorised("Please log in.");
  if (auth.kind !== "parent") throw new AppError(403, "parent_only", "Ask a grown-up: this is for parents.");
  return { parentId: auth.parentId, sessionId: auth.sessionId };
}

export async function requireChild(): Promise<ChildAuth> {
  const auth = await getFamilyAuth();
  if (!auth) throw unauthorised("Please log in.");
  if (auth.kind !== "child") throw new AppError(403, "child_only", "This is for learners.");
  return { childId: auth.childId, parentId: auth.parentId, sessionId: auth.sessionId };
}
