"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock3, Play, Target } from "lucide-react";
import { Mascot } from "@/components/brand";
import { courseTint, KidError, KidLink, KidLoading } from "@/components/learner/kid-ui";
import { useService } from "@/lib/hooks";
import { getLearnerHome } from "@/lib/services/library";
import { cn } from "@/lib/utils";

export default function LearnHomePage() {
  const { data, error, loading, reload } = useService(() => getLearnerHome());
  if (loading) return <KidLoading />;
  if (error || !data) return <KidError error={error ?? new Error("Not found")} onRetry={reload} />;
  const { continueItem, suggestion, courses, revisionCount, inProgressAttempt } = data;

  return (
    <div className="flex flex-col gap-12">
      <h1 className="sr-only">My Learning</h1>

      {inProgressAttempt && (
        <Link
          href={`/learn/attempt/${inProgressAttempt.id}`}
          className="flex min-h-16 items-center gap-3 rounded-full bg-ink py-2 pl-3 pr-6 text-white shadow-[var(--shadow-lift)]"
        >
          <span className="grid size-11 place-items-center rounded-full bg-sun text-ink">
            <Clock3 className="size-6" aria-hidden />
          </span>
          <span className="text-lg font-semibold">
            You started <strong>{inProgressAttempt.title}</strong>. Jump back in!
          </span>
          <ArrowRight className="ml-auto size-6 shrink-0" aria-hidden />
        </Link>
      )}

      {/* Giant Continue banner */}
      <section aria-labelledby="continue-h" className="relative isolate overflow-hidden rounded-[2.5rem] bg-primary px-6 pb-8 pt-8 text-white sm:px-10 sm:pb-10 sm:pt-10">
        <div aria-hidden className="absolute -right-16 -top-20 -z-10 size-72 rounded-[45%_55%_40%_60%] bg-coral/90" />
        <div aria-hidden className="absolute -bottom-24 right-40 -z-10 size-56 rounded-full bg-sun/90" />
        <div aria-hidden className="absolute bottom-6 left-1/2 -z-10 size-10 rounded-full bg-sky" />
        <Mascot mood="wave" className="absolute -bottom-3 right-2 hidden w-40 sm:block md:w-48" />
        <p className="text-lg font-semibold text-white/80">Continue where you left off</p>
        {continueItem ? (
          <>
            <h2 id="continue-h" className="mt-2 max-w-xl text-4xl font-bold leading-tight sm:text-5xl">
              {continueItem.lesson.title}
            </h2>
            <p className="mt-2 text-lg text-white/80">
              {continueItem.course.title} · {continueItem.topic.title}
            </p>
            <KidLink href={`/learn/lessons/${continueItem.lesson.id}`} tone="white" className="mt-7">
              <Play className="size-6 fill-current" aria-hidden /> {continueItem.positionSec > 0 ? "Keep watching" : "Start lesson"}
            </KidLink>
          </>
        ) : (
          <>
            <h2 id="continue-h" className="mt-2 max-w-xl text-4xl font-bold leading-tight sm:text-5xl">
              Ready when you are!
            </h2>
            <p className="mt-2 max-w-md text-lg text-white/85">Your grown-up hasn&apos;t added any lessons for you yet. Ask them to choose some for you.</p>
          </>
        )}
      </section>

      {/* Today's suggestion: a sticky note */}
      {suggestion && (
        <section aria-labelledby="today-h" className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative w-full max-w-md -rotate-1 bg-sun-soft px-7 py-6 shadow-[6px_8px_0_0_rgb(22_22_63/0.06)] [clip-path:polygon(0_0,100%_0,100%_88%,92%_100%,0_100%)]">
            <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-2 bg-white/70" />
            <h2 id="today-h" className="text-lg font-bold uppercase tracking-wide text-amber-text">
              Today&apos;s idea
            </h2>
            <p className="mt-2 text-2xl font-bold">{suggestion.title}</p>
            <p className="mt-1 text-lg text-slate">{suggestion.reason}</p>
            <KidLink href={suggestion.href} tone="coral" className="mt-5">
              Let&apos;s do it <ArrowRight className="size-5" aria-hidden />
            </KidLink>
          </div>
          {revisionCount > 0 && (
            <Link href="/learn/revision" className="group flex items-center gap-4 rounded-full py-2 pr-4 text-xl font-bold text-ink">
              <span className="grid size-16 place-items-center rounded-full bg-amber-soft text-amber-text transition-transform group-hover:scale-110">
                <Target className="size-8" aria-hidden />
              </span>
              <span>
                {revisionCount} revision {revisionCount === 1 ? "idea" : "ideas"} for you
                <span className="block text-base font-medium text-slate">Practice picked just for you</span>
              </span>
            </Link>
          )}
        </section>
      )}

      {/* Progress per course on curvy paths */}
      {courses.length > 0 && (
        <section aria-labelledby="paths-h">
          <h2 id="paths-h" className="text-3xl font-bold">
            My learning paths
          </h2>
          <ul className="mt-6 flex flex-col gap-10">
            {courses.map((c, i) => (
              <li key={c.course.id}>
                <CoursePath
                  href={`/learn/courses/${c.course.id}`}
                  title={c.course.title}
                  done={c.doneLessons}
                  total={c.totalLessons}
                  pct={c.pct}
                  colour={c.course.colour}
                  flip={i % 2 === 1}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function CoursePath({
  href,
  title,
  done,
  total,
  pct,
  colour,
  flip,
}: {
  href: string;
  title: string;
  done: number;
  total: number;
  pct: number;
  colour: string;
  flip: boolean;
}) {
  const tint = courseTint[colour] ?? courseTint.primary;
  const d = flip ? "M10 60 C 120 0, 220 110, 330 50 S 520 10, 590 55" : "M10 50 C 110 100, 230 0, 330 55 S 510 100, 590 40";
  return (
    <Link href={href} className="group block" aria-label={`${title}: ${done} of ${total} lessons done`}>
      <div className={cn("flex items-baseline justify-between gap-3", flip && "sm:flex-row-reverse")}>
        <span className="text-2xl font-bold group-hover:underline">{title}</span>
        <span className={cn("text-lg font-bold tabular", tint.text)}>
          {done}/{total} lessons
        </span>
      </div>
      <svg viewBox="0 0 600 110" className="mt-1 h-20 w-full sm:h-24" aria-hidden preserveAspectRatio="none">
        <path d={d} fill="none" stroke="#e3e2f1" strokeWidth="14" strokeLinecap="round" />
        <path
          d={d}
          fill="none"
          className={cn(tint.text)}
          stroke="currentColor"
          strokeWidth="14"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${Math.max(pct, 1)} 100`}
          style={{ transition: "stroke-dasharray 0.8s ease" }}
        />
      </svg>
    </Link>
  );
}
