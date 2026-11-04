"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Inbox, Search } from "lucide-react";
import type { EmailTemplateId } from "@/types";
import { useDemoStore } from "@/lib/demo-db/store";
import { useHydrated, useNow } from "@/lib/hooks";
import { Logo } from "@/components/brand";
import { Badge, DemoTag, EmptyState, Input, NativeSelect, PageSkeleton } from "@/components/ui";
import { EmailMeta, EmailRender, TEMPLATE_META } from "@/components/shared/email-render";
import { cn, formatRelative } from "@/lib/utils";

export default function OutboxPage() {
  const hydrated = useHydrated();
  const emails = useDemoStore((s) => s.db.emails);
  const db = useDemoStore((s) => s.db);
  const now = useNow(30_000);
  const [q, setQ] = React.useState("");
  const [tpl, setTpl] = React.useState<"" | EmailTemplateId>("");
  const [selId, setSelId] = React.useState<string | null>(null);
  const detailRef = React.useRef<HTMLDivElement>(null);

  const sorted = React.useMemo(() => [...emails].sort((a, b) => b.sentAt.localeCompare(a.sentAt)), [emails]);
  const shown = sorted.filter(
    (e) => (!tpl || e.template === tpl) && (!q || `${e.to} ${e.subject} ${e.trigger}`.toLowerCase().includes(q.toLowerCase())),
  );
  const selected = shown.find((e) => e.id === selId) ?? shown[0];

  return (
    <div className="min-h-dvh bg-lavender">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="Homepage">
              <Logo />
            </Link>
            <Link href="/demo" className="inline-flex items-center gap-1 text-sm font-semibold text-slate hover:text-primary">
              <ArrowLeft className="size-4" aria-hidden /> Demo guide
            </Link>
          </div>
          <DemoTag>Demo: emails are not really sent</DemoTag>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <h1 className="flex items-center gap-3 font-display text-3xl font-bold text-ink">
          <Inbox className="size-7 text-primary" aria-hidden /> Email Outbox
        </h1>
        <p className="mt-1 text-slate">Every email the system &ldquo;sent&rdquo;, newest first: who it went to, what triggered it, and exactly what it looks like. Links inside work.</p>

        {!hydrated ? (
          <div className="mt-8">
            <PageSkeleton />
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap gap-2">
              <div className="relative min-w-[14rem] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search recipient, subject or trigger…" aria-label="Search emails" className="h-10 pl-9" />
              </div>
              <NativeSelect value={tpl} onChange={(e) => setTpl(e.target.value as EmailTemplateId | "")} aria-label="Filter by template" className="h-10 w-auto">
                <option value="">All templates</option>
                {(Object.keys(TEMPLATE_META) as EmailTemplateId[]).map((t) => (
                  <option key={t} value={t}>
                    {TEMPLATE_META[t].label}
                  </option>
                ))}
              </NativeSelect>
            </div>

            {shown.length === 0 ? (
              <EmptyState title="No emails match" body="Sign up, buy something or advance the demo clock to generate emails." />
            ) : (
              <div className="mt-6 grid gap-6 lg:grid-cols-[22rem_1fr]">
                <ul className="max-h-[75dvh] divide-y divide-line overflow-y-auto border-y border-line lg:sticky lg:top-6" aria-label="Emails">
                  {shown.map((e) => (
                    <li key={e.id}>
                      <button
                        onClick={() => {
                          setSelId(e.id);
                          if (window.innerWidth < 1024) setTimeout(() => detailRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
                        }}
                        aria-current={selected?.id === e.id ? "true" : undefined}
                        className={cn("w-full px-3 py-3 text-left transition-colors", selected?.id === e.id ? "bg-white" : "hover:bg-white/60")}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-slate">
                          <span className="truncate">{e.to}</span>
                          <span className="shrink-0 tabular">{formatRelative(e.sentAt, now)}</span>
                        </div>
                        <div className={cn("truncate text-sm text-ink", selected?.id === e.id ? "font-bold" : "font-semibold")}>{e.subject}</div>
                        <div className="mt-0.5 flex items-center gap-2">
                          <Badge tone="primary">{TEMPLATE_META[e.template].label}</Badge>
                          <span className="truncate text-xs text-slate">{e.trigger}</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
                <div ref={detailRef} className="min-w-0 scroll-mt-4">
                  {selected && (
                    <>
                      <div className="mb-4 bg-white px-5 py-4 ring-1 ring-line sm:rounded-xl">
                        <EmailMeta email={selected} />
                        {selected.actionUrl && (
                          <p className="mt-3 text-sm">
                            Link in this email:{" "}
                            <Link href={selected.actionUrl} className="break-all font-mono text-primary hover:underline">
                              {selected.actionUrl}
                            </Link>
                          </p>
                        )}
                      </div>
                      <div className="overflow-hidden ring-1 ring-line sm:rounded-2xl">
                        <EmailRender email={selected} db={db} />
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
