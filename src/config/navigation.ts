/**
 * Per-role menus (3.6). Icons are lucide-react names resolved in the shell.
 * Staff menus are filtered by permission so each role sees only its own items.
 */
import type { Permission } from "@/lib/permissions";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  perm?: Permission | Permission[]; // any-of
  badge?: string;
}

export const publicNav: NavItem[] = [
  { href: "/how-it-works", label: "How it works", icon: "Route" },
  { href: "/courses", label: "Courses", icon: "BookOpen" },
  { href: "/pricing", label: "Pricing", icon: "Tag" },
  { href: "/about", label: "About", icon: "Heart" },
  { href: "/faq", label: "FAQ", icon: "HelpCircle" },
];

export const parentNav: NavItem[] = [
  { href: "/parent", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/parent/children", label: "My Children", icon: "Users" },
  { href: "/parent/shop", label: "Shop", icon: "ShoppingBag" },
  { href: "/parent/purchases", label: "My Purchases", icon: "Package" },
  { href: "/parent/billing", label: "Subscription & Billing", icon: "CreditCard" },
  { href: "/parent/progress", label: "Progress Reports", icon: "LineChart" },
  { href: "/parent/notifications", label: "Notifications", icon: "Bell" },
  { href: "/parent/support", label: "Help & Support", icon: "LifeBuoy" },
  { href: "/parent/settings", label: "Account Settings", icon: "Settings" },
];

export const learnerNav: NavItem[] = [
  { href: "/learn", label: "My Learning", icon: "Sparkles" },
  { href: "/learn/courses", label: "My Courses", icon: "BookOpen" },
  { href: "/learn/quizzes", label: "Quizzes & Mocks", icon: "PencilLine" },
  { href: "/learn/revision", label: "Revision for Me", icon: "Target" },
  { href: "/learn/results", label: "My Results", icon: "Star" },
  { href: "/learn/workbooks", label: "Workbooks", icon: "FileText" },
];

export const studioNav: NavItem[] = [
  { href: "/studio", label: "Dashboard", icon: "LayoutDashboard", perm: ["studio.author", "studio.review"] },
  { href: "/studio/courses", label: "Courses & Lessons", icon: "FolderTree", perm: ["studio.author", "studio.review"] },
  { href: "/studio/questions", label: "Question Bank", icon: "ListChecks", perm: ["studio.author", "studio.review"] },
  { href: "/studio/builder", label: "Quizzes & Mocks Builder", icon: "Blocks", perm: "studio.author" },
  { href: "/studio/import", label: "Bulk Import", icon: "Upload", perm: "studio.author" },
  { href: "/studio/drafts", label: "My Drafts", icon: "FilePen", perm: "studio.author" },
  { href: "/studio/review", label: "Review Queue", icon: "ClipboardCheck", perm: "studio.review" },
  { href: "/studio/versions", label: "Version History", icon: "History", perm: ["studio.author", "studio.review"] },
];

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard", perm: "admin.view" },
  { href: "/admin/products", label: "Products & Plans", icon: "Package", perm: "admin.products" },
  { href: "/admin/orders", label: "Orders & Payments", icon: "Receipt", perm: "admin.orders" },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: "Repeat", perm: "admin.orders" },
  { href: "/admin/refunds", label: "Refunds", icon: "Undo2", perm: "admin.refunds" },
  { href: "/admin/parents", label: "Parents", icon: "Users", perm: "admin.users" },
  { href: "/admin/learners", label: "Learners", icon: "Smile", perm: "admin.users" },
  { href: "/admin/staff", label: "Staff & Roles", icon: "ShieldCheck", perm: "admin.users" },
  { href: "/admin/revision-rules", label: "Revision Rules", icon: "Target", perm: "admin.revision_rules" },
  { href: "/admin/email-templates", label: "Email Templates", icon: "Mail", perm: "admin.email_templates" },
  { href: "/admin/support", label: "Support Tickets", icon: "LifeBuoy", perm: "admin.support" },
  { href: "/admin/reports", label: "Reports", icon: "BarChart3", perm: "admin.reports" },
  { href: "/admin/audit-log", label: "Audit Log", icon: "ScrollText", perm: "admin.audit" },
  { href: "/admin/settings", label: "Settings", icon: "Settings", perm: "admin.settings" },
];

/** Route prefix → permission needed (for direct-URL guarding in the staff shell). */
export function requiredPermFor(pathname: string, items: NavItem[]): NavItem["perm"] | undefined {
  const match = [...items]
    .sort((a, b) => b.href.length - a.href.length)
    .find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
  return match?.perm;
}
