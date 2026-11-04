"use client";
import type { DemoDB } from "@/types";
import { uid } from "@/lib/utils";
import { nowISO } from "@/lib/demo-db/clock";

const ROLE_LABEL: Record<string, string> = { teacher: "Teacher", approver: "Approver", ops_admin: "Ops Admin", super_admin: "Super Admin" };

/** Append an audit entry for the current staff user (call inside mutateDB). */
export function writeAudit(db: DemoDB, action: string, record: string, detail?: string) {
  const s = db.session;
  const user = s.kind === "staff" ? db.staff.find((u) => u.id === s.staffId) : undefined;
  db.auditLog.unshift({
    id: uid("al"),
    at: nowISO(),
    actorId: user?.id ?? "system",
    actorName: user?.name ?? (s.kind === "parent" ? "Parent" : "System"),
    actorRole: user ? user.roles.map((r) => ROLE_LABEL[r]).join(", ") : s.kind,
    action,
    record,
    detail,
  });
}
