"use client";
import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ContentStatus, Question, QuestionType, QuestionVersion } from "@/types";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

export const STATUS_LABEL: Record<ContentStatus | "approved", string> = {
  draft: "Draft",
  in_review: "In review",
  published: "Published",
  rejected: "Changes needed",
  approved: "Approved",
};

export function StatusBadge({ status }: { status: ContentStatus | "approved" }) {
  const tone = { draft: "neutral", in_review: "info", published: "success", rejected: "warning", approved: "primary" } as const;
  return <Badge tone={tone[status]}>{STATUS_LABEL[status]}</Badge>;
}

export const TYPE_LABEL: Record<QuestionType, string> = { single: "Single choice", multiple: "Multiple choice", numeric: "Number answer" };

export const yearLabel = (y: Question["yearGroup"] | string) => (y === "11plus" ? "11+" : `Year ${y}`);

export const DIFFICULTY_LABEL: Record<1 | 2 | 3, string> = { 1: "Easy", 2: "Medium", 3: "Hard" };

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 text-sm text-slate">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
            {it.href ? (
              <Link href={it.href} className="hover:text-primary hover:underline">
                {it.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Live child preview of a question (Learner look: Lexend, big tiles). Interactive but never saved. */
export function ChildQuestionPreview({
  type,
  version,
  showAnswer,
  className,
}: {
  type: QuestionType;
  version: Pick<QuestionVersion, "prompt" | "options" | "correct" | "numericAnswer" | "unit" | "explanation">;
  showAnswer?: boolean;
  className?: string;
}) {
  const [picked, setPicked] = React.useState<number[]>([]);
  const [num, setNum] = React.useState("");
  const tiles = ["bg-sky-soft", "bg-coral-soft", "bg-mint-soft", "bg-sun-soft", "bg-primary-soft", "bg-lavender"];
  return (
    <div className={cn("rounded-[var(--radius-blob)] bg-[#f3fbff] p-5 font-kid sm:p-6", className)} aria-label="Preview as a child would see it">
      <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate">Child preview</p>
      <p className="text-xl font-medium leading-snug text-ink">{version.prompt || <span className="text-slate">Your question will appear here…</span>}</p>
      {type === "multiple" && <p className="mt-1 text-sm text-slate">Pick all the answers that are right.</p>}
      {type === "numeric" ? (
        <div className="mt-4 flex items-center gap-2">
          <input
            value={num}
            onChange={(e) => setNum(e.target.value)}
            inputMode="decimal"
            aria-label="Answer (preview)"
            className="h-14 w-40 rounded-2xl border-2 border-[#cde9f7] bg-white px-4 text-2xl tabular text-ink focus-visible:border-primary"
          />
          {version.unit && <span className="text-xl text-slate">{version.unit}</span>}
        </div>
      ) : (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {version.options.map((o, i) => {
            const on = picked.includes(i);
            const correct = showAnswer && version.correct.includes(i);
            return (
              <button
                type="button"
                key={i}
                onClick={() => setPicked(type === "single" ? [i] : on ? picked.filter((x) => x !== i) : [...picked, i])}
                aria-pressed={on}
                className={cn(
                  "flex min-h-14 items-center gap-3 rounded-2xl px-4 text-left text-lg text-ink ring-2 transition",
                  tiles[i % tiles.length],
                  on ? "ring-primary" : "ring-transparent hover:ring-[#cfcde6]",
                  correct && "ring-mint",
                )}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-sm font-bold">{String.fromCharCode(65 + i)}</span>
                <span className="min-w-0 break-words">{o || <span className="text-slate">Option {i + 1}</span>}</span>
              </button>
            );
          })}
        </div>
      )}
      {showAnswer && version.explanation && (
        <p className="mt-4 border-t border-[#cde9f7] pt-3 text-base text-slate">
          <span className="font-bold text-mint-text">Explanation: </span>
          {version.explanation}
        </p>
      )}
    </div>
  );
}

/** Side-by-side diff rows (old vs new). */
export function DiffTable({
  rows,
  beforeLabel,
  afterLabel,
  hasBefore,
}: {
  rows: { label: string; before: string; after: string; changed: boolean }[];
  beforeLabel: string;
  afterLabel: string;
  hasBefore: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-slate">
            <th className="w-36 py-2 pr-3 font-semibold">Field</th>
            <th className="py-2 pr-3 font-semibold">{beforeLabel}</th>
            <th className="py-2 font-semibold">{afterLabel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-line align-top">
              <th scope="row" className="py-3 pr-3 text-left font-semibold text-ink">
                {r.label}
                {r.changed && hasBefore && <span className="ml-1.5 rounded bg-sun-soft px-1 text-[10px] font-bold uppercase text-amber-text">changed</span>}
              </th>
              <td className={cn("whitespace-pre-wrap py-3 pr-3 text-slate", r.changed && hasBefore && "bg-danger-soft/40 line-through decoration-danger/40")}>
                {hasBefore ? r.before || "—" : <span className="italic">—</span>}
              </td>
              <td className={cn("whitespace-pre-wrap py-3 text-ink", r.changed && hasBefore && "bg-mint-soft/60")}>{r.after || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Rows of work items (drafts, review lists) — divider-separated, no cards. */
export function WorkList({
  items,
  empty,
}: {
  items: { href: string; title: string; meta?: React.ReactNode; status: ContentStatus | "approved"; right?: React.ReactNode }[];
  empty: string;
}) {
  if (items.length === 0) return <p className="py-4 text-sm text-slate">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((i) => (
        <li key={i.href + i.title}>
          <Link href={i.href} className="group flex items-center gap-3 py-3 hover:bg-lavender/60 sm:px-2">
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium text-ink group-hover:text-primary">{i.title}</div>
              {i.meta && <div className="mt-0.5 truncate text-xs text-slate">{i.meta}</div>}
            </div>
            {i.right}
            <StatusBadge status={i.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
