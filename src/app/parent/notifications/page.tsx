"use client";
import * as React from "react";
import Link from "next/link";
import { Bell, CreditCard, LifeBuoy, LineChart, Mail, RefreshCw, UserRound } from "lucide-react";
import type { Notification } from "@/types";
import { Button, EmptyState, ErrorState, PageHeader, PageSkeleton } from "@/components/ui";
import { useNow, useService } from "@/lib/hooks";
import { listNotifications, markNotificationsRead } from "@/lib/services/parent";
import { cn, formatRelative } from "@/lib/utils";

const KINDS: { key: Notification["kind"] | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "result", label: "Results" },
  { key: "payment", label: "Payments" },
  { key: "renewal", label: "Renewals" },
  { key: "summary", label: "Weekly summary" },
  { key: "support", label: "Support" },
];
const ICON: Record<Notification["kind"], React.ComponentType<{ className?: string }>> = {
  result: LineChart,
  payment: CreditCard,
  renewal: RefreshCw,
  summary: Mail,
  support: LifeBuoy,
  account: UserRound,
};

export default function NotificationsPage() {
  const { data, error, loading, reload } = useService(listNotifications);
  const now = useNow(60_000);
  const [kind, setKind] = React.useState<(typeof KINDS)[number]["key"]>("all");
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Error"} onRetry={reload} />;
  const list = data.filter((n) => (kind === "all" || n.kind === kind) && (!unreadOnly || !n.read));
  const unread = data.filter((n) => !n.read).length;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Results, payments, renewals and your weekly summary."
        actions={
          <Button variant="outline" disabled={unread === 0} onClick={() => markNotificationsRead("all")}>
            Mark all as read
          </Button>
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter notifications">
        {KINDS.map((k) => (
          <button
            key={k.key}
            onClick={() => setKind(k.key)}
            aria-pressed={kind === k.key}
            className={cn("min-h-10 rounded-full px-4 text-sm font-semibold transition", kind === k.key ? "bg-ink text-white" : "bg-white text-slate ring-1 ring-line hover:text-ink")}
          >
            {k.label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm text-slate">
          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="size-4 accent-[var(--primary)]" /> Unread only ({unread})
        </label>
      </div>
      {list.length === 0 ? (
        <EmptyState illustration={<Bell className="size-10 text-slate" aria-hidden />} title="Nothing here" body="You're all caught up." />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {list.map((n) => {
            const I = ICON[n.kind];
            const body = (
              <>
                <I className={cn("mt-0.5 size-5 shrink-0", n.read ? "text-slate" : "text-primary")} />
                <div className="min-w-0 flex-1">
                  <p className={cn("text-ink", !n.read && "font-semibold")}>
                    {!n.read && <span className="mr-2 inline-block size-2 rounded-full bg-coral align-middle" aria-label="Unread" />}
                    {n.title}
                  </p>
                  <p className="text-sm text-slate">{n.body}</p>
                </div>
                <span className="shrink-0 text-xs text-slate">{formatRelative(n.at, now)}</span>
              </>
            );
            return (
              <li key={n.id} className={cn(!n.read && "bg-white")}>
                {n.href ? (
                  <Link href={n.href} onClick={() => markNotificationsRead([n.id])} className="flex gap-3 px-2 py-4 hover:bg-primary-soft/40">
                    {body}
                  </Link>
                ) : (
                  <button onClick={() => markNotificationsRead([n.id])} className="flex w-full gap-3 px-2 py-4 text-left hover:bg-primary-soft/40">
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
