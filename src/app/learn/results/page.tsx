"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Mascot } from "@/components/brand";
import { KidError, KidLoading, Stars } from "@/components/learner/kid-ui";
import { useService } from "@/lib/hooks";
import { listMyResults } from "@/lib/services/assessment";
import { cn, formatDate } from "@/lib/utils";

export default function MyResultsPage() {
  const { data, error, loading, reload } = useService(() => listMyResults());
  if (loading) return <KidLoading />;
  if (error || !data) return <KidError error={error ?? new Error("Not found")} onRetry={reload} />;

  const [latest, ...rest] = data;
  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-4xl font-bold sm:text-5xl">My Results</h1>
        <p className="mt-2 text-xl text-slate">Look how much you&apos;ve done!</p>
      </div>

      {!latest ? (
        <div className="flex flex-col items-center py-8 text-center">
          <Mascot mood="wave" className="w-36" />
          <p className="mt-4 max-w-md text-xl text-slate">No results yet. Try a quiz and your stars will appear here.</p>
          <Link href="/learn/quizzes" className="mt-6 inline-flex min-h-14 items-center rounded-3xl bg-primary px-8 text-xl font-bold text-white">
            Find a quiz
          </Link>
        </div>
      ) : (
        <>
          <Link
            href={`/learn/results/${latest.attempt.id}`}
            className="group relative flex flex-col gap-4 overflow-hidden rounded-[2.5rem_2.5rem_2.5rem_1rem] bg-sun-soft px-7 py-8 sm:flex-row sm:items-center sm:px-10"
          >
            <div aria-hidden className="absolute -right-10 -top-10 size-44 rounded-full bg-sun/50" />
            <div className="relative">
              <p className="text-lg font-semibold text-amber-text">Latest · {formatDate(latest.attempt.submittedAt)}</p>
              <p className="mt-1 text-3xl font-bold">{latest.assessment.title}</p>
              <Stars count={latest.stars} size={40} className="mt-3" />
            </div>
            <p className="relative text-7xl font-bold tabular text-ink sm:ml-auto">
              {latest.attempt.scorePct}
              <span className="text-4xl">%</span>
            </p>
          </Link>

          {rest.length > 0 && (
            <ul className="flex flex-col">
              {rest.map((r, i) => (
                <li key={r.attempt.id} className="border-b-2 border-dashed border-[#dcdbf0]">
                  <Link href={`/learn/results/${r.attempt.id}`} className="group flex min-h-20 items-center gap-4 py-4">
                    <span
                      className={cn(
                        "grid size-14 shrink-0 place-items-center rounded-full text-lg font-bold tabular",
                        ["bg-sky-soft text-[#0b5f86]", "bg-mint-soft text-mint-text", "bg-coral-soft text-[#9a3412]"][i % 3],
                      )}
                    >
                      {r.attempt.scorePct}%
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-bold leading-snug">{r.assessment.title}</span>
                      <span className="block text-base text-slate">{formatDate(r.attempt.submittedAt)}</span>
                    </span>
                    <Stars count={r.stars} size={22} className="hidden sm:inline-flex" />
                    <ArrowRight className="size-6 shrink-0 text-slate transition-transform group-hover:translate-x-1" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
