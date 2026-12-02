"use client";
import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ContentStatus, Question, QuestionType, QuestionVersion } from "@/types";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

export const STATUS_LABEL: Record<ContentStatus, string> = {
  draft: "Draft",
  published: "Published",
};

export function StatusBadge({ status }: { status: ContentStatus }) {
  const tone = { draft: "neutral", published: "success" } as const;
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
