/**
 * Menus per panel. Icons are lucide-react names resolved in the shell.
 * Phase 1 has a single Admin role (no teacher portal, no staff roles), so admin items are not filtered.
 */

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  section?: string; // admin menu group heading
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

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard" },
  // Content (was the separate teacher portal; now part of admin)
  { href: "/admin/courses", label: "Courses & Lessons", icon: "FolderTree", section: "Content" },
  { href: "/admin/questions", label: "Question Bank", icon: "ListChecks", section: "Content" },
  { href: "/admin/quizzes", label: "Quizzes & Mocks", icon: "Blocks", section: "Content" },
  { href: "/admin/import", label: "Bulk Import", icon: "Upload", section: "Content" },
  // Accounts & subscriptions
  { href: "/admin/parents", label: "Parents", icon: "Users", section: "Accounts" },
  { href: "/admin/learners", label: "Learners", icon: "Smile", section: "Accounts" },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: "Repeat", section: "Accounts" },
  { href: "/admin/products", label: "Plans & Products", icon: "Package", section: "Accounts" },
  { href: "/admin/orders", label: "Orders & Payments", icon: "Receipt", section: "Accounts" },
  { href: "/admin/refunds", label: "Refunds", icon: "Undo2", section: "Accounts" },
  // Operations
  { href: "/admin/revision-rules", label: "Revision Rules", icon: "Target", section: "Operations" },
  { href: "/admin/support", label: "Support Tickets", icon: "LifeBuoy", section: "Operations" },
  { href: "/admin/reports", label: "Reports", icon: "BarChart3", section: "Operations" },
  { href: "/admin/audit-log", label: "Audit Log", icon: "ScrollText", section: "Operations" },
  { href: "/admin/settings", label: "Settings", icon: "Settings", section: "Operations" },
];
