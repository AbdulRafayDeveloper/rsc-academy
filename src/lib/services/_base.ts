"use client";
/**
 * Shared helpers for the demo-store services that have not moved to the API yet.
 * Identity comes from the real session (the API), not from the demo store.
 */
import { sleep } from "@/lib/utils";
import { getDB } from "@/lib/demo-db/store";
import { getAdmin, getFamilySession } from "@/lib/auth/session-store";
import type { DemoDB } from "@/types";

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

export function requireParent(db: DemoDB = getDB()) {
  const session = getFamilySession();
  if (session?.kind !== "parent") throw new ServiceError("Please log in as a parent.", "unauthorised");
  const parent = db.parents.find((p) => p.id === session.parent.id);
  if (!parent) throw new ServiceError("Account not found.", "unauthorised");
  return parent;
}

export function requireChild(db: DemoDB = getDB()) {
  const session = getFamilySession();
  if (session?.kind !== "child") throw new ServiceError("Please log in as a learner.", "unauthorised");
  const child = db.children.find((c) => c.id === session.child.id);
  if (!child) throw new ServiceError("Profile not found.", "unauthorised");
  return child;
}

/** Phase 1: a single Admin role. */
export function requireStaff() {
  const admin = getAdmin();
  if (!admin) throw new ServiceError("Please sign in as an admin.", "unauthorised");
  return admin;
}

/** Parent OR the parent's own child, for reading a child's data. Admins may read any child. */
export function requireChildAccess(childId: string, db: DemoDB = getDB()) {
  const child = db.children.find((c) => c.id === childId);
  if (!child) throw new ServiceError("Not found.", "not_found");
  const session = getFamilySession();
  if (session?.kind === "child" && session.child.id === childId) return child;
  if (session?.kind === "parent" && child.parentId === session.parent.id) return child;
  if (getAdmin()) return child;
  throw new ServiceError("You do not have access to this child's data.", "forbidden");
}
