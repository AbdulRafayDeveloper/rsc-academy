"use client";
import type { DemoDB } from "@/types";
import { uid } from "@/lib/utils";
import { nowISO } from "@/lib/demo-db/clock";
import { getAdmin, getFamilySession } from "@/lib/auth/session-store";

/** Append an audit entry for the current user (call inside mutateDB). */
export function writeAudit(db: DemoDB, action: string, record: string, detail?: string) {
  const admin = getAdmin();
  const family = getFamilySession();
  db.auditLog.unshift({
    id: uid("al"),
    at: nowISO(),
    actorId: admin?.id ?? "system",
    actorName: admin?.name ?? (family?.kind === "parent" ? "Parent" : "System"),
    actorRole: admin ? "Admin" : (family?.kind ?? "system"),
    action,
    record,
    detail,
  });
}
