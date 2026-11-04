"use client";
/**
 * Shared helpers for service functions. Every service is async with a small artificial
 * latency so loading states are real, and can later be swapped for fetch() calls.
 */
import { sleep } from "@/lib/utils";
import { getDB } from "@/lib/demo-db/store";
import type { DemoDB, Session, StaffRole } from "@/types";

export class ServiceError extends Error {
  constructor(
    message: string,
    public code: "unauthorised" | "forbidden" | "not_found" | "invalid" | "conflict" | "payment_failed" = "invalid",
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

export const latency = (min = 150, max = 400) => sleep(min + Math.random() * (max - min));

export const session = (): Session => getDB().session;

export function requireParent(db: DemoDB = getDB()) {
  const s = db.session;
  if (s.kind !== "parent") throw new ServiceError("Please log in as a parent.", "unauthorised");
  const parent = db.parents.find((p) => p.id === s.parentId);
  if (!parent) throw new ServiceError("Account not found.", "unauthorised");
  return parent;
}

export function requireChild(db: DemoDB = getDB()) {
  const s = db.session;
  if (s.kind !== "child") throw new ServiceError("Please log in as a learner.", "unauthorised");
  const child = db.children.find((c) => c.id === s.childId);
  if (!child) throw new ServiceError("Profile not found.", "unauthorised");
  return child;
}

export function requireStaff(roles?: StaffRole[], db: DemoDB = getDB()) {
  const s = db.session;
  if (s.kind !== "staff" || !s.mfaPassed) throw new ServiceError("Staff sign-in with MFA required.", "unauthorised");
  const user = db.staff.find((u) => u.id === s.staffId);
  if (!user) throw new ServiceError("Staff account not found.", "unauthorised");
  if (roles && !user.roles.includes("super_admin") && !roles.some((r) => user.roles.includes(r))) {
    throw new ServiceError("You do not have access to this.", "forbidden");
  }
  return user;
}

/** Parent OR the parent's own child, for reading a child's data (checklist #7). */
export function requireChildAccess(childId: string, db: DemoDB = getDB()) {
  const s = db.session;
  const child = db.children.find((c) => c.id === childId);
  if (!child) throw new ServiceError("Not found.", "not_found");
  if (s.kind === "child" && s.childId === childId) return child;
  if (s.kind === "parent" && child.parentId === s.parentId) return child;
  if (s.kind === "staff" && s.mfaPassed) {
    const u = db.staff.find((x) => x.id === s.staffId);
    if (u && (u.roles.includes("ops_admin") || u.roles.includes("super_admin"))) return child;
  }
  throw new ServiceError("You do not have access to this child's data.", "forbidden");
}
