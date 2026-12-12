import "server-only";
import { randomUUID } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { Session, type SessionDoc } from "@/server/models/session.model";
import { REFRESH_REUSE_GRACE_SECONDS, SESSION_RULES } from "./auth-constants";
import { setAuthCookies } from "./cookies";
import { clientIp, userAgent } from "./http";
import { hashToken, randomToken, realmOf, signAccessToken, type UserType } from "./tokens";

export interface SessionUser {
  type: UserType;
  id: string;
  /** Required for children. */
  parentId?: string;
}

interface Chain {
  familyId: string;
  maxExpiresAt: Date | null;
}

/** Idle limit from now, never past the chain's maximum age. */
function nextExpiry(type: UserType, maxExpiresAt: Date | null): Date {
  const idle = new Date(Date.now() + SESSION_RULES[realmOf(type)].idleMs);
  return maxExpiresAt && maxExpiresAt < idle ? maxExpiresAt : idle;
}

function newChain(type: UserType): Chain {
  const { maxAgeMs } = SESSION_RULES[realmOf(type)];
  return { familyId: randomUUID(), maxExpiresAt: maxAgeMs ? new Date(Date.now() + maxAgeMs) : null };
}

async function issue(res: NextResponse, req: NextRequest, user: SessionUser, chain: Chain) {
  const refreshToken = randomToken();
  const session = await Session.create({
    userType: user.type,
    userId: user.id,
    parentId: user.parentId,
    tokenHash: hashToken(refreshToken),
    familyId: chain.familyId,
    expiresAt: nextExpiry(user.type, chain.maxExpiresAt),
    maxExpiresAt: chain.maxExpiresAt,
    userAgent: userAgent(req),
    ip: clientIp(req),
  });
  const accessToken = await signAccessToken({ sub: user.id, typ: user.type, sid: session.id, pid: user.parentId });
  setAuthCookies(res, realmOf(user.type), accessToken, refreshToken, session.expiresAt);
  return session;
}

/** Start a new session after a successful login and set its cookies on the response. */
export function startSession(res: NextResponse, req: NextRequest, user: SessionUser) {
  return issue(res, req, user, newChain(user.type));
}

export type RotateResult =
  | { status: "rotated"; session: SessionDoc }
  /** Another tab refreshed a moment ago; the browser already has the new cookies. */
  | { status: "concurrent" }
  | { status: "invalid" };

/**
 * Swap a refresh token for a new one (rotation). Re-using an already rotated token outside the
 * short grace window means it was stolen: the whole chain is revoked.
 */
export async function rotateSession(res: NextResponse, req: NextRequest, refreshToken: string | undefined, expected: "admin" | "family"): Promise<RotateResult> {
  if (!refreshToken) return { status: "invalid" };
  const current = await Session.findOne({ tokenHash: hashToken(refreshToken) });
  if (!current || realmOf(current.userType) !== expected) return { status: "invalid" };

  if (current.replacedAt) {
    const sinceReplaced = (Date.now() - current.replacedAt.getTime()) / 1000;
    const chainAlive = await Session.exists({ familyId: current.familyId, revokedAt: null });
    if (sinceReplaced <= REFRESH_REUSE_GRACE_SECONDS && chainAlive) return { status: "concurrent" };
    await revokeChain(current.familyId);
    return { status: "invalid" };
  }
  if (current.revokedAt || current.expiresAt.getTime() <= Date.now()) return { status: "invalid" };

  // Claim the token atomically so two simultaneous refreshes cannot both rotate it.
  const claimed = await Session.findOneAndUpdate(
    { _id: current._id, replacedAt: null, revokedAt: null },
    { $set: { replacedAt: new Date(), revokedAt: new Date() } },
  );
  if (!claimed) return { status: "concurrent" };

  const user: SessionUser = { type: current.userType, id: current.userId.toString(), parentId: current.parentId?.toString() };
  const session = await issue(res, req, user, { familyId: current.familyId, maxExpiresAt: current.maxExpiresAt ?? null });
  return { status: "rotated", session };
}

/** End the session that owns this refresh token (logout). */
export async function revokeByRefreshToken(refreshToken: string | undefined) {
  if (!refreshToken) return;
  const session = await Session.findOne({ tokenHash: hashToken(refreshToken) });
  if (session) await revokeChain(session.familyId);
}

export async function revokeSessionById(sessionId: string) {
  const session = await Session.findById(sessionId);
  if (session) await revokeChain(session.familyId);
}

async function revokeChain(familyId: string) {
  await Session.updateMany({ familyId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

/** Sign a user out everywhere, e.g. after a password change. `exceptSessionId` keeps the current device. */
export async function revokeUserSessions(userType: UserType, userId: string, exceptSessionId?: string) {
  const keep = exceptSessionId ? await Session.findById(exceptSessionId) : null;
  await Session.updateMany(
    { userType, userId, revokedAt: null, ...(keep ? { familyId: { $ne: keep.familyId } } : {}) },
    { $set: { revokedAt: new Date() } },
  );
}

/** End every session of a parent's children (e.g. when the parent's password changes). */
export async function revokeChildSessionsOf(parentId: string) {
  await Session.updateMany({ userType: "child", parentId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

/** True while the session behind an access token is still live (not logged out, not revoked). */
export async function isSessionActive(sessionId: string): Promise<boolean> {
  return !!(await Session.exists({ _id: sessionId, revokedAt: null, expiresAt: { $gt: new Date() } }));
}
