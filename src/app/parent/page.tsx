"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BellRing, Info, PartyPopper, Plus, Smile } from "lucide-react";
import { Avatar, Scribble } from "@/components/brand";
import { Badge, Button, EmptyState, ErrorState, PageSkeleton, TopicStatus } from "@/components/ui";
import { Sparkline, SubStatusBadge } from "@/components/parent/shared";
import { useService } from "@/lib/hooks";
import { getDashboard } from "@/lib/services/parent";
import { getFamilyProgress } from "@/lib/services/progress";
import { cn, formatDate, formatGBP } from "@/lib/utils";

const ALERT_STYLE = {
  danger: { cls: "border-danger bg-danger-soft/60", icon: AlertTriangle, iconCls: "text-danger" },
  warning: { cls: "border-amber bg-amber-soft/60", icon: BellRing, iconCls: "text-amber-text" },
  info: { cls: "border-sky bg-sky-soft/60", icon: Info, iconCls: "text-[#0b5f86]" },
  success: { cls: "border-mint bg-mint-soft/60", icon: PartyPopper, iconCls: "text-mint-text" },
} as const;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function ParentDashboard() {
  const dash = useService(getDashboard);
  const fam = useService(getFamilyProgress);
  if (dash.loading || fam.loading) return <PageSkeleton rows={5} />;
  if (dash.error) return <ErrorState error={dash.error} onRetry={dash.reload} />;
  if (fam.error) return <ErrorState error={fam.error} onRetry={fam.reload} />;
  const d = dash.data!;
  const kids = fam.data!;
  const sub = d.subscription;

  return (
    <div>
      <header className="mb-10">
        <p className="text-sm font-semibold text-primary">{formatDate(new Date().toISOString())}</p>
        <h1 className="mt-1 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          {greeting()},{" "}
          <span className="relative inline-block">
            {d.parent.name.split(" ")[0]}
            <Scribble className="absolute -bottom-1 left-0" />
          </span>
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-slate">
          {kids.length === 0
            ? "Add your first child to get started."
            : `Here's how ${kids.map((k) => k.child.nickname).join(" and ")} ${kids.length === 1 ? "is" : "are"} getting on.`}
        </p>
      </header>

      {d.alerts.length > 0 && (
        <section aria-label="Alerts" className="mb-10 space-y-2">
          {d.alerts.map((a, i) => {
            const s = ALERT_STYLE[a.tone];
            const I = s.icon;
            return (
              <div key={i} className={cn("flex flex-col gap-2 border-l-4 px-4 py-3 sm:flex-row sm:items-center", s.cls)} role={a.tone === "danger" ? "alert" : undefined}>
                <I className={cn("size-5 shrink-0", s.iconCls)} aria-hidden />
                <div className="flex-1">
                  <p className="font-semibold text-ink">{a.title}</p>
                  <p className="text-sm text-slate">{a.body}</p>
                </div>
                {a.href && (
                  <Link href={a.href} className="text-sm font-semibold text-primary hover:underline">
                    {a.cta ?? "View"} →
                  </Link>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Children: open rows, not cards */}
      <section aria-labelledby="kids-h">
        <div className="flex items-end justify-between border-b-2 border-ink pb-2">
          <h2 id="kids-h" className="font-display text-2xl font-bold text-ink">
            Your children
          </h2>
          <Link href="/parent/children?add=1" className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            <Plus className="size-4" aria-hidden /> Add a child
          </Link>
        </div>
        {kids.length === 0 ? (
          <EmptyState
            title="No children yet"
            body="Add a child with just a nickname, year group and avatar. They log in with a 4-digit PIN, no email needed."
            action={
              <Link href="/parent/children?add=1">
                <Button>Add a child</Button>
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {kids.map((k) => {
              const trend = k.mockTrend.map((m) => m.pct).slice(-6);
              const weak = k.weakTopics[0];
              return (
                <li key={k.child.id} className="grid gap-5 py-7 md:grid-cols-[auto_minmax(0,1.2fr)_auto_minmax(0,1fr)] md:items-center md:gap-8">
                  <div className="flex items-center gap-4 md:block">
                    <Avatar id={k.child.avatarId} size={72} ring />
                    <div className="md:hidden">
                      <p className="font-display text-2xl font-bold text-ink">{k.child.nickname}</p>
                      <p className="text-sm text-slate">Year {k.child.yearGroup}</p>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="hidden font-display text-2xl font-bold text-ink md:block">
                      {k.child.nickname}{" "}
                      <span className="text-base font-medium text-slate">
                        Year {k.child.yearGroup}
                        {k.child.goal ? ` · ${k.child.goal}` : ""}
                      </span>
                    </p>
                    {k.child.lockedAt && (
                      <Badge tone="warning" className="mt-1">
                        Profile locked: reset PIN
                      </Badge>
                    )}
                    <p className="mt-1 text-[15px] text-ink">
                      <span className="font-semibold">Next step:</span> {k.nextStep.label}
                    </p>
                    <p className="text-sm text-slate">{k.nextStep.detail}</p>
                    {weak && (
                      <p className="mt-2 flex items-center gap-2 text-sm">
                        <TopicStatus pct={weak.pct} /> <span className="text-ink">{weak.topic.title}</span>
                      </p>
                    )}
                  </div>
                  <dl className="flex gap-8">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate">Latest</dt>
                      <dd className="font-display text-4xl font-bold text-ink tabular">{k.latest ? `${k.latest.scorePct}%` : "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate">Lessons done</dt>
                      <dd className="font-display text-4xl font-bold text-ink tabular">{k.lessonsCompleted}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-col gap-2 md:items-end">
                    <Sparkline values={trend} label={`${k.child.nickname}'s mock and diagnostic scores`} />
                    <div className="flex gap-3">
                      <Link href={`/parent/progress/${k.child.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                        Full report <ArrowRight className="size-4" aria-hidden />
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Plan line */}
      <section aria-labelledby="plan-h" className="mt-12 grid gap-6 border-t border-line pt-8 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 id="plan-h" className="text-xs font-semibold uppercase tracking-wide text-slate">
            Your plan
          </h2>
          {sub ? (
            <>
              <p className="mt-1 flex flex-wrap items-center gap-3 font-display text-2xl font-bold text-ink">
                {sub.product.title} <SubStatusBadge status={sub.status} />
              </p>
              <p className="mt-1 text-slate">
                {sub.seats} {sub.seats === 1 ? "child" : "children"} ·{" "}
                {sub.status === "cancel_at_period_end"
                  ? `access ends ${formatDate(sub.currentPeriodEnd)}`
                  : sub.status === "past_due_grace"
                    ? `grace period until ${formatDate(sub.graceEndsAt)}`
                    : sub.status === "paused"
                      ? "access paused"
                      : `renews ${formatDate(sub.currentPeriodEnd)} for ${formatGBP(sub.product.pricePence + Math.max(0, sub.seats - 1) * (sub.product.extraChildPricePence ?? 0))}`}
              </p>
            </>
          ) : (
            <p className="mt-1 text-lg text-ink">
              No plan. {d.hasPurchases ? "You're using single items." : "Buy just one workbook or a full plan."}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={sub ? "/parent/billing" : "/parent/shop"}>
            <Button variant={sub ? "outline" : "primary"}>{sub ? "Manage plan" : "See plans and items"}</Button>
          </Link>
          <Link href="/who-is-learning">
            <Button variant="secondary">
              <Smile className="size-4" aria-hidden /> Open child view
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
