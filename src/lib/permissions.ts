/**
 * Permission matrix (M2.3, 3.3). Used by navigation, route guards and services.
 */
import type { StaffRole } from "@/types";

export type Permission =
  | "studio.author"
  | "studio.review"
  | "studio.publish"
  | "admin.view"
  | "admin.products"
  | "admin.orders"
  | "admin.refunds"
  | "admin.users"
  | "admin.support"
  | "admin.reports"
  | "admin.reports.export"
  | "admin.staff.roles"
  | "admin.security"
  | "admin.audit"
  | "admin.settings"
  | "admin.revision_rules"
  | "admin.email_templates";

const MATRIX: Record<StaffRole, Permission[]> = {
  teacher: ["studio.author"],
  approver: ["studio.review", "studio.publish"],
  ops_admin: [
    "admin.view", "admin.products", "admin.orders", "admin.refunds", "admin.users", "admin.support",
    "admin.reports", "admin.audit", "admin.settings", "admin.revision_rules", "admin.email_templates",
  ],
  super_admin: [
    "studio.author", "studio.review", "studio.publish",
    "admin.view", "admin.products", "admin.orders", "admin.refunds", "admin.users", "admin.support",
    "admin.reports", "admin.reports.export", "admin.staff.roles", "admin.security", "admin.audit",
    "admin.settings", "admin.revision_rules", "admin.email_templates",
  ],
};

export function can(roles: StaffRole[], perm: Permission): boolean {
  return roles.some((r) => MATRIX[r].includes(perm));
}

export const ROLE_LABELS: Record<StaffRole, string> = {
  teacher: "Teacher / Content Editor",
  approver: "Academic Approver",
  ops_admin: "Operations Admin",
  super_admin: "Super Admin",
};

export const hasStudio = (roles: StaffRole[]) => can(roles, "studio.author") || can(roles, "studio.review");
export const hasAdmin = (roles: StaffRole[]) => can(roles, "admin.view");
