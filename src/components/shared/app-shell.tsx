"use client";
/**
 * Shared portal shell for Parent, Studio and Admin: sidebar (drawer on mobile),
 * header with identity, role-aware menus, workspace switcher, command palette, route guard.
 */
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as Icons from "lucide-react";
import { Command } from "cmdk";
import { Logo } from "@/components/brand";
import { cn } from "@/lib/utils";
import { useHydrated, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { adminNav, parentNav, requiredPermFor, studioNav, type NavItem } from "@/config/navigation";
import { can, hasAdmin, hasStudio, ROLE_LABELS } from "@/lib/permissions";
import { logAccessDenied, logout, setWorkspace } from "@/lib/services/auth";
import { Button, PageSkeleton } from "@/components/ui";
import { AccessDenied, AskAGrownUp } from "./access-denied";
import type { StaffRole } from "@/types";

type Panel = "parent" | "studio" | "admin";

function Icon({ name, className }: { name: string; className?: string }) {
  const C = (Icons as unknown as Record<string, React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>>)[name] ?? Icons.Circle;
  return <C className={className} aria-hidden />;
}

function filterNav(items: NavItem[], roles: StaffRole[]) {
  return items.filter((i) => !i.perm || (Array.isArray(i.perm) ? i.perm.some((p) => can(roles, p)) : can(roles, i.perm)));
}

function isActive(pathname: string, href: string, root: string) {
  return href === root ? pathname === root : pathname === href || pathname.startsWith(href + "/");
}

export function AppShell({ panel, children }: { panel: Panel; children: React.ReactNode }) {
  const hydrated = useHydrated();
  const session = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const db = useDemoStore((s) => s.db);
  const [open, setOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);

  const [navPath, setNavPath] = React.useState(pathname);
  if (navPath !== pathname) {
    setNavPath(pathname);
    setOpen(false);
  }
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ---- identity & menus
  const staff = session.kind === "staff" ? db.staff.find((u) => u.id === session.staffId) : undefined;
  const parent = session.kind === "parent" ? db.parents.find((p) => p.id === session.parentId) : undefined;
  const roles = staff?.roles ?? [];

  let items: NavItem[] = [];
  if (panel === "parent") items = parentNav;
  if (panel === "studio") items = filterNav(studioNav, roles);
  if (panel === "admin") items = filterNav(adminNav, roles);

  // ---- guard
  const needPerm = panel === "parent" ? undefined : requiredPermFor(pathname, panel === "studio" ? studioNav : adminNav);
  const permitted =
    panel === "parent"
      ? session.kind === "parent"
      : !!staff &&
        session.kind === "staff" &&
        session.mfaPassed &&
        (panel === "studio" ? hasStudio(roles) : hasAdmin(roles)) &&
        (!needPerm || (Array.isArray(needPerm) ? needPerm.some((p) => can(roles, p)) : can(roles, needPerm)));

  const loggedDenied = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!hydrated) return;
    if (session.kind === "none") {
      router.replace(panel === "parent" ? `/login?next=${encodeURIComponent(pathname)}` : `/staff/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (session.kind === "staff" && !session.mfaPassed) {
      router.replace("/staff/mfa");
      return;
    }
    if (!permitted && session.kind === "staff" && loggedDenied.current !== pathname) {
      loggedDenied.current = pathname;
      logAccessDenied(pathname);
    }
  }, [hydrated, session, permitted, pathname, panel, router]);

  if (!hydrated || session.kind === "none" || (session.kind === "staff" && !session.mfaPassed)) {
    return (
      <div className="min-h-dvh bg-lavender p-8">
        <PageSkeleton />
      </div>
    );
  }
  if (session.kind === "child") return <AskAGrownUp />;
  if (!permitted) return <AccessDenied panel={panel} />;

  const root = panel === "parent" ? "/parent" : `/${panel}`;
  const headerLabel =
    panel === "parent"
      ? `Parent · ${parent?.name.split(" ")[0]} ${parent?.name.split(" ")[1]?.[0] ?? ""}.`
      : panel === "studio"
        ? "Staff · Content"
        : "Admin";

  const doLogout = async () => {
    await logout();
    window.location.assign(panel === "parent" ? "/login" : "/staff/login");
  };

  const sidebar = (
    <nav aria-label={`${panel} menu`} className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <Link href={root} aria-label="Home">
          <Logo />
        </Link>
      </div>
      {staff && hasStudio(roles) && hasAdmin(roles) && (
        <div className="mx-4 mb-3 grid grid-cols-2 rounded-xl bg-lavender p-1 text-sm font-semibold" role="group" aria-label="Workspace">
          {(["studio", "admin"] as const).map((w) => (
            <button
              key={w}
              onClick={() => {
                setWorkspace(w);
                router.push(`/${w}`);
              }}
              className={cn("rounded-lg py-1.5", panel === w ? "bg-white text-primary shadow-sm" : "text-slate hover:text-ink")}
              aria-pressed={panel === w}
            >
              {w === "studio" ? "Content Studio" : "Admin Console"}
            </button>
          ))}
        </div>
      )}
      <ul className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {items.map((i) => {
          const active = isActive(pathname, i.href, root);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex min-h-11 items-center gap-3 rounded-[var(--radius-staff)] px-3 text-[14.5px] font-medium transition-colors",
                  active ? "bg-primary-soft text-primary" : "text-slate hover:bg-lavender hover:text-ink",
                )}
              >
                <Icon name={i.icon} className={cn("size-[18px]", active ? "text-primary" : "text-slate group-hover:text-ink")} />
                <span className="truncate">{i.label}</span>
                {i.badge && <span className="ml-auto text-xs">{i.badge}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-line p-4 text-sm">
        {staff && (
          <div className="mb-3">
            <div className="font-semibold text-ink">{staff.name}</div>
            <div className="text-xs text-slate">{roles.map((r) => ROLE_LABELS[r]).join(" + ")}</div>
          </div>
        )}
        {parent && (
          <div className="mb-3">
            <div className="font-semibold text-ink">{parent.name}</div>
            <div className="truncate text-xs text-slate">{parent.email}</div>
          </div>
        )}
        <Button variant="ghost" size="sm" className="w-full justify-start" onClick={doLogout}>
          <Icons.LogOut className="size-4" aria-hidden /> Log out
        </Button>
      </div>
    </nav>
  );

  return (
    <div className={cn("flex min-h-dvh", panel === "parent" ? "bg-lavender" : "bg-[#fafafe]")}>
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-line bg-white lg:block">{sidebar}</aside>
      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-ink/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] bg-white pb-[env(safe-area-inset-bottom)] shadow-[var(--shadow-float)]">
            {sidebar}
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Icons.Menu className="size-5" />
          </Button>
          <span className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">{headerLabel}</span>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm text-slate hover:border-primary hover:text-ink sm:flex"
            >
              <Icons.Search className="size-4" aria-hidden /> Jump to…
              <kbd className="rounded bg-lavender px-1.5 text-[11px]">Ctrl K</kbd>
            </button>
            {panel === "parent" && (
              <Link href="/who-is-learning" className="hidden sm:block">
                <Button variant="secondary" size="sm">
                  <Icons.Smile className="size-4" aria-hidden /> Who&apos;s learning?
                </Button>
              </Link>
            )}
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 pb-28 sm:px-6 lg:px-10 lg:pb-12">
          {children}
        </main>
        {panel === "parent" && <ParentBottomBar pathname={pathname} />}
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={items} panel={panel} />
    </div>
  );
}

function ParentBottomBar({ pathname }: { pathname: string }) {
  const tabs = parentNav.filter((i) => ["/parent", "/parent/children", "/parent/progress", "/parent/shop", "/parent/notifications"].includes(i.href));
  return (
    <nav
      aria-label="Quick menu"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {tabs.map((t) => {
        const active = isActive(pathname, t.href, "/parent");
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", active ? "text-primary" : "text-slate")}
          >
            <Icon name={t.icon} className="size-5" />
            {t.label.replace("My ", "").replace("Progress Reports", "Progress")}
          </Link>
        );
      })}
    </nav>
  );
}

function CommandPalette({
  open,
  onOpenChange,
  items,
  panel,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  items: NavItem[];
  panel: Panel;
}) {
  const router = useRouter();
  const db = useDemoStore((s) => s.db);
  const session = db.session;
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  const children = session.kind === "parent" ? db.children.filter((c) => c.parentId === session.parentId) : [];
  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Command palette"
      className="fixed left-1/2 top-[12vh] z-[60] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-float)] ring-1 ring-line"
      overlayClassName="fixed inset-0 z-[55] bg-ink/30"
    >
      <Command.Input placeholder="Jump to a page, child, product or question…" className="h-14 w-full border-b border-line px-5 text-base outline-none" />
      <Command.List className="max-h-[50vh] overflow-y-auto p-2">
        <Command.Empty className="p-6 text-center text-slate">Nothing found.</Command.Empty>
        <Command.Group heading="Pages" className="px-2 text-xs font-semibold text-slate [&_[cmdk-item]]:text-sm">
          {items.map((i) => (
            <Command.Item key={i.href} onSelect={() => go(i.href)} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-ink data-[selected=true]:bg-primary-soft">
              <Icon name={i.icon} className="size-4 text-slate" /> {i.label}
            </Command.Item>
          ))}
        </Command.Group>
        {children.length > 0 && (
          <Command.Group heading="Children" className="px-2 text-xs font-semibold text-slate">
            {children.map((c) => (
              <Command.Item key={c.id} onSelect={() => go(`/parent/progress/${c.id}`)} className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-ink data-[selected=true]:bg-primary-soft">
                {c.nickname}: progress
              </Command.Item>
            ))}
          </Command.Group>
        )}
        {panel !== "studio" && (
          <Command.Group heading="Products" className="px-2 text-xs font-semibold text-slate">
            {db.products
              .filter((p) => p.status === "live" || panel === "admin")
              .map((p) => (
                <Command.Item
                  key={p.id}
                  onSelect={() => go(panel === "admin" ? `/admin/products/${p.id}` : `/parent/shop?product=${p.id}`)}
                  className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-ink data-[selected=true]:bg-primary-soft"
                >
                  {p.title}
                </Command.Item>
              ))}
          </Command.Group>
        )}
        {panel === "studio" && (
          <Command.Group heading="Questions" className="px-2 text-xs font-semibold text-slate">
            {db.questions.slice(0, 60).map((q) => (
              <Command.Item
                key={q.id}
                value={`${q.id} ${q.versions[q.versions.length - 1].prompt}`}
                onSelect={() => go(`/studio/questions/${q.id}`)}
                className="cursor-pointer truncate rounded-lg px-3 py-2.5 text-sm text-ink data-[selected=true]:bg-primary-soft"
              >
                {q.id} · {q.versions[q.versions.length - 1].prompt}
              </Command.Item>
            ))}
          </Command.Group>
        )}
      </Command.List>
    </Command.Dialog>
  );
}
