"use client";
import * as React from "react";
import Link from "next/link";
import { Plus, Search, Timer } from "lucide-react";
import { Button, EmptyState, ErrorState, Input, NativeSelect, PageHeader, PageSkeleton } from "@/components/ui";
import { StatusBadge, yearLabel } from "@/components/studio/common";
import { useService, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { listAssessments } from "@/lib/services/content-workflow";
import { can } from "@/lib/permissions";

const KIND_LABEL = { quiz: "Topic quiz", diagnostic: "Diagnostic", mock: "Timed mock" } as const;

export default function BuilderListPage() {
  const { data, error, loading, reload } = useService(listAssessments);
  const session = useSession();
  const staff = useDemoStore((s) => s.db.staff);
  const me = session.kind === "staff" ? staff.find((u) => u.id === session.staffId) : undefined;
  const isAuthor = !!me && can(me.roles, "studio.author");
  const [q, setQ] = React.useState("");
  const [kind, setKind] = React.useState("");

  if (loading) return <PageSkeleton rows={8} />;
  if (error || !data) return <ErrorState error={error ?? "Could not load"} onRetry={reload} />;
  const rows = data
    .filter((r) => !kind || r.assessment.kind === kind)
    .filter((r) => !q || r.assessment.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.assessment.kind === b.assessment.kind ? a.assessment.title.localeCompare(b.assessment.title) : a.assessment.kind.localeCompare(b.assessment.kind)));

  return (
    <>
      <PageHeader
        title="Quizzes & Mocks Builder"
        description="Pick questions from the bank, set the rules, and preview exactly what a child will see."
        actions={
          isAuthor && (
            <Link href="/studio/builder/new">
              <Button>
                <Plus className="size-4" aria-hidden /> New quiz or mock
              </Button>
            </Link>
          )
        }
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title" className="h-10 pl-9 text-sm" />
        </label>
        <NativeSelect aria-label="Kind" value={kind} onChange={(e) => setKind(e.target.value)} className="h-10 text-sm sm:w-48">
          <option value="">All kinds</option>
          <option value="quiz">Topic quizzes</option>
          <option value="diagnostic">Diagnostics</option>
          <option value="mock">Timed mocks</option>
        </NativeSelect>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Nothing found" />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map(({ assessment: a, questionCount, settings, attempts }) => (
            <li key={a.id}>
              <Link href={`/studio/builder/${a.id}`} className="group grid gap-1 py-3 hover:bg-lavender/50 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-2">
                <div className="min-w-0">
                  <div className="truncate font-medium text-ink group-hover:text-primary">{a.title}</div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate">
                    <span>{KIND_LABEL[a.kind]}</span>
                    <span>{yearLabel(a.yearGroup)}</span>
                    <span>{questionCount} questions</span>
                    <span className="inline-flex items-center gap-1">
                      <Timer className="size-3" aria-hidden /> {settings.timeLimitMin ? `${settings.timeLimitMin} min` : "Untimed"}
                    </span>
                    <span>{settings.attemptLimit >= 99 ? "Unlimited" : settings.attemptLimit} attempts</span>
                    <span>{attempts} taken</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate tabular">v{a.currentVersion}</span>
                  {a.isRevision && <span className="rounded bg-sun-soft px-1.5 text-xs font-semibold text-amber-text">Revision</span>}
                  <StatusBadge status={a.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
