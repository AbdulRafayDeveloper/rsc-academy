"use client";
/**
 * Auth for every kind of user (M2, M3). Demo only: hashes, tokens and sessions live in the
 * demo store; a lightweight cookie mirrors the session kind for the route proxy.
 */
import type { Child, DemoDB, Session, StaffUser } from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { hashSecret, verifySecret } from "@/lib/demo-db/hash";
import { nowISO, nowMs } from "@/lib/demo-db/clock";
import { uid } from "@/lib/utils";
import { STAFF_MFA_CODE } from "@/lib/demo-db/seed";
import { latency, ServiceError } from "./_base";
import { sendEmail } from "./email";
import { writeAudit } from "./audit";

const RESET_TTL_MS = 30 * 60_000;
const FAMILY_CODE_KEY = "rsc-family-code";

function setSessionCookie(s: Session) {
  if (typeof document === "undefined") return;
  const kind = s.kind === "staff" ? (s.mfaPassed ? "staff" : "staff_pending") : s.kind;
  // Persist alongside the localStorage session so the proxy agrees with it after a browser restart.
  document.cookie = `rsc_session=${kind}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
}

function setSession(db: DemoDB, s: Session) {
  db.session = s;
  setSessionCookie(s);
}

export function getSession(): Session {
  return getDB().session;
}

export async function logout() {
  await latency(80, 150);
  mutateDB((db) => setSession(db, { kind: "none" }));
}

/* ---------------- Parent ---------------- */
export async function parentSignUp(input: { name: string; email: string; password: string; marketingOptIn?: boolean }) {
  await latency();
  const email = input.email.trim().toLowerCase();
  const db = getDB();
  if (db.parents.some((p) => p.email === email))
    throw new ServiceError("An account with this email already exists. Try logging in.", "conflict");
  const token = uid("tok");
  const parentId = uid("p");
  mutateDB((d) => {
    const code = `FAM-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    d.parents.push({
      id: parentId,
      name: input.name.trim(),
      email,
      passwordHash: hashSecret(input.password),
      verified: false,
      createdAt: nowISO(),
      familyCode: code,
      weeklySummaryOptIn: true,
      stripeCustomerId: `cus_demo_${parentId}`,
      consent: {
        termsVersion: "2026-11-draft",
        privacyVersion: "2026-11-draft",
        acceptedAt: nowISO(),
        marketingOptIn: !!input.marketingOptIn,
      },
    });
    d.tokens.push({ token, kind: "verify", email, expiresAt: new Date(nowMs() + 24 * 3_600_000).toISOString() });
    sendEmail(d, {
      template: "verify_email",
      to: email,
      trigger: "Sign up",
      data: { name: input.name.split(" ")[0] },
      actionUrl: `/verify-email?token=${token}`,
    });
    setSession(d, { kind: "parent", parentId });
  });
  return { parentId, verifyUrl: `/verify-email?token=${token}` };
}

export async function verifyEmail(token: string) {
  await latency();
  const t = getDB().tokens.find((x) => x.token === token && x.kind === "verify");
  if (!t || t.usedAt) throw new ServiceError("This link is invalid or has already been used.", "invalid");
  if (new Date(t.expiresAt).getTime() < nowMs()) throw new ServiceError("This link has expired. Request a new one.", "invalid");
  mutateDB((d) => {
    const tok = d.tokens.find((x) => x.token === token)!;
    tok.usedAt = nowISO();
    const p = d.parents.find((x) => x.email === t.email);
    if (p && !p.verified) {
      p.verified = true;
      sendEmail(d, { template: "welcome", to: p.email, trigger: "Email verified", data: { name: p.name.split(" ")[0] } });
    }
  });
}

export async function resendVerification() {
  await latency();
  const s = getDB().session;
  if (s.kind !== "parent") throw new ServiceError("Please log in.", "unauthorised");
  const token = uid("tok");
  mutateDB((d) => {
    const p = d.parents.find((x) => x.id === s.parentId)!;
    d.tokens.push({ token, kind: "verify", email: p.email, expiresAt: new Date(nowMs() + 24 * 3_600_000).toISOString() });
    sendEmail(d, {
      template: "verify_email",
      to: p.email,
      trigger: "Resend verification",
      data: { name: p.name.split(" ")[0] },
      actionUrl: `/verify-email?token=${token}`,
    });
  });
  return `/verify-email?token=${token}`;
}

export async function parentLogin(email: string, password: string) {
  await latency();
  const p = getDB().parents.find((x) => x.email === email.trim().toLowerCase());
  if (!p || !verifySecret(password, p.passwordHash)) throw new ServiceError("Email or password is incorrect.", "unauthorised");
  mutateDB((d) => setSession(d, { kind: "parent", parentId: p.id }));
  return p;
}

/** Always resolves with the same neutral message (no account enumeration, M2.2). */
export async function forgotPassword(email: string) {
  await latency();
  const e = email.trim().toLowerCase();
  const p = getDB().parents.find((x) => x.email === e);
  if (p) {
    const token = uid("tok");
    mutateDB((d) => {
      d.tokens.push({ token, kind: "reset", email: e, expiresAt: new Date(nowMs() + RESET_TTL_MS).toISOString() });
      sendEmail(d, {
        template: "password_reset",
        to: e,
        trigger: "Forgot password",
        data: { name: p.name.split(" ")[0], expires: "30 minutes" },
        actionUrl: `/reset-password?token=${token}`,
      });
    });
  }
  return "If an account exists for that email, we have sent a reset link. It expires in 30 minutes.";
}

export function checkResetToken(token: string): "valid" | "expired" | "invalid" {
  const t = getDB().tokens.find((x) => x.token === token && x.kind === "reset");
  if (!t || t.usedAt) return "invalid";
  if (new Date(t.expiresAt).getTime() < nowMs()) return "expired";
  return "valid";
}

export async function resetPassword(token: string, password: string) {
  await latency();
  const state = checkResetToken(token);
  if (state !== "valid")
    throw new ServiceError(state === "expired" ? "This reset link has expired." : "This reset link is invalid.", "invalid");
  mutateDB((d) => {
    const t = d.tokens.find((x) => x.token === token)!;
    t.usedAt = nowISO();
    const p = d.parents.find((x) => x.email === t.email);
    if (p) p.passwordHash = hashSecret(password);
  });
}

/** Parent password re-entry ("Ask a grown-up" gate, M3.3). Ends the child session. */
export async function parentReauth(parentId: string, password: string) {
  await latency();
  const p = getDB().parents.find((x) => x.id === parentId);
  if (!p || !verifySecret(password, p.passwordHash)) throw new ServiceError("That password is not right.", "unauthorised");
  mutateDB((d) => setSession(d, { kind: "parent", parentId, parentUnlockedAt: nowISO() }));
}

/* ---------------- Children (PIN login, M3.2, M3.4) ---------------- */
export function rememberedFamilyCode(): string | null {
  try {
    return localStorage.getItem(FAMILY_CODE_KEY);
  } catch {
    return null;
  }
}
export function forgetFamilyCode() {
  try {
    localStorage.removeItem(FAMILY_CODE_KEY);
  } catch {
    /* ignore */
  }
}

export async function lookupFamily(code: string) {
  await latency();
  const c = code.trim().toUpperCase();
  const p = getDB().parents.find((x) => x.familyCode === c);
  if (!p) throw new ServiceError("We could not find that family code. Ask your grown-up to check it.", "not_found");
  try {
    localStorage.setItem(FAMILY_CODE_KEY, c);
  } catch {
    /* ignore */
  }
  return { parentId: p.id, familyCode: c };
}

export function parentIdForFamilyCode(code: string): string | null {
  return getDB().parents.find((x) => x.familyCode === code.trim().toUpperCase())?.id ?? null;
}

export type PublicChild = Pick<Child, "id" | "nickname" | "avatarId" | "yearGroup"> & { locked: boolean };

export function childrenForFamily(parentId: string): PublicChild[] {
  return getDB()
    .children.filter((c) => c.parentId === parentId)
    .map((c) => ({ id: c.id, nickname: c.nickname, avatarId: c.avatarId, yearGroup: c.yearGroup, locked: !!c.lockedAt }));
}

export type PinResult = { ok: true } | { ok: false; attemptsLeft: number; locked: boolean };

export async function childPinLogin(childId: string, pin: string, method: "who_is_learning" | "family_code"): Promise<PinResult> {
  await latency(150, 250);
  const db = getDB();
  const child = db.children.find((c) => c.id === childId);
  if (!child) throw new ServiceError("Profile not found.", "not_found");
  if (child.lockedAt) return { ok: false, attemptsLeft: 0, locked: true };
  const limit = db.settings.pinLockoutCount;
  if (verifySecret(pin, child.pinHash)) {
    mutateDB((d) => {
      const c = d.children.find((x) => x.id === childId)!;
      c.failedPinAttempts = 0;
      d.loginActivity.unshift({ id: uid("la"), childId, parentId: c.parentId, at: nowISO(), outcome: "success", method });
      setSession(d, { kind: "child", childId, parentId: c.parentId });
    });
    return { ok: true };
  }
  let attemptsLeft = 0;
  mutateDB((d) => {
    const c = d.children.find((x) => x.id === childId)!;
    c.failedPinAttempts += 1;
    attemptsLeft = Math.max(0, limit - c.failedPinAttempts);
    const locked = c.failedPinAttempts >= limit;
    if (locked) c.lockedAt = nowISO();
    d.loginActivity.unshift({
      id: uid("la"),
      childId,
      parentId: c.parentId,
      at: nowISO(),
      outcome: locked ? "locked" : "wrong_pin",
      method,
    });
  });
  return { ok: false, attemptsLeft, locked: attemptsLeft === 0 };
}

/* ---------------- Staff (M2.3, M2.4) ---------------- */
export function defaultWorkspace(u: StaffUser): "studio" | "admin" {
  return u.roles.some((r) => r === "ops_admin" || r === "super_admin") ? "admin" : "studio";
}

export async function staffLogin(email: string, password: string) {
  await latency();
  const u = getDB().staff.find((x) => x.email === email.trim().toLowerCase() && x.status === "active");
  if (!u || !verifySecret(password, u.passwordHash)) throw new ServiceError("Email or password is incorrect.", "unauthorised");
  mutateDB((d) => setSession(d, { kind: "staff", staffId: u.id, mfaPassed: false, workspace: defaultWorkspace(u) }));
  return u;
}

export async function staffVerifyMfa(code: string) {
  await latency();
  const s = getDB().session;
  if (s.kind !== "staff") throw new ServiceError("Please sign in first.", "unauthorised");
  if (code.trim() !== STAFF_MFA_CODE) throw new ServiceError("That code is not right. Try again.", "invalid");
  mutateDB((d) => {
    setSession(d, { ...s, mfaPassed: true });
    const u = d.staff.find((x) => x.id === s.staffId)!;
    u.lastLoginAt = nowISO();
    writeAudit(d, "auth.login", `Staff ${u.name}`, "Signed in with MFA");
  });
  return s.workspace;
}

export function setWorkspace(workspace: "studio" | "admin") {
  mutateDB((d) => {
    if (d.session.kind === "staff") d.session = { ...d.session, workspace };
  });
}

/** Logged when a staff user reaches a page outside their role (3.3). */
export function logAccessDenied(path: string) {
  const s = getDB().session;
  if (s.kind !== "staff") return;
  mutateDB((d) => writeAudit(d, "access.denied", `Route ${path}`, "Attempted to open a page outside their role"));
}

/* ---------------- One-click demo sign-in ---------------- */
export type DemoTarget = { kind: "parent"; email: string } | { kind: "staff"; email: string } | { kind: "child"; childId: string };

export async function demoSignIn(target: DemoTarget) {
  await latency(100, 200);
  const db = getDB();
  mutateDB((d) => {
    if (target.kind === "parent") {
      const p = db.parents.find((x) => x.email === target.email);
      if (p) setSession(d, { kind: "parent", parentId: p.id });
    } else if (target.kind === "staff") {
      const u = db.staff.find((x) => x.email === target.email);
      if (u) {
        setSession(d, { kind: "staff", staffId: u.id, mfaPassed: true, workspace: defaultWorkspace(u) });
        writeAudit(d, "auth.login", `Staff ${u.name}`, "Demo one-click sign-in (MFA simulated)");
      }
    } else {
      const c = db.children.find((x) => x.id === target.childId);
      if (c) setSession(d, { kind: "child", childId: c.id, parentId: c.parentId });
    }
  });
}

/** Re-sync cookie after rehydration (store is the source of truth). */
export function syncSessionCookie() {
  setSessionCookie(getDB().session);
}
