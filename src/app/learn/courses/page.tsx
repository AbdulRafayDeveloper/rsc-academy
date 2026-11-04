"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Mascot } from "@/components/brand";
import { courseTint, KidError, KidLoading } from "@/components/learner/kid-ui";
import { useService } from "@/lib/hooks";
import { getMyCourses } from "@/lib/services/library";
import { cn } from "@/lib/utils";

const SHAPES = [
  "rounded-[2.5rem_1rem_2.5rem_1rem]",
  "rounded-[1rem_2.5rem_1rem_2.5rem]",
  "rounded-[3rem]",
  "rounded-[2rem_3rem_2rem_3rem]",
];

export default function MyCoursesPage() {
  const { data, error, loading, reload } = useService(() => getMyCourses());
  if (loading) return <KidLoading />;
  if (error || !data) return <KidError error={error ?? new Error("Not found")} onRetry={reload} />;

  return (
    <div>
      <h1 className="text-4xl font-bold sm:text-5xl">My Courses</h1>
      <p className="mt-2 text-xl text-slate">Pick a course, then a topic, then a lesson.</p>
      {data.length === 0 ? (
        <div className="mt-12 flex flex-col items-center text-center">
          <Mascot mood="think" className="w-36" />
          <p className="mt-4 max-w-md text-xl text-slate">No courses here yet. Ask your grown-up to choose a course for you.</p>
        </div>
      ) : (
        <ul className="mt-10 flex flex-col gap-6 md:gap-0">
          {data.map((c, i) => {
            const tint = courseTint[c.course.colour] ?? courseTint.primary;
            return (
              <li key={c.course.id} className={cn("md:w-[78%]", i % 2 === 1 && "md:ml-auto", i > 0 && "md:-mt-4")}>
                <Link
                  href={`/learn/courses/${c.course.id}`}
                  className={cn(
                    "group relative flex min-h-36 items-center gap-6 overflow-hidden px-7 py-7 transition-transform hover:-translate-y-1",
                    tint.soft,
                    SHAPES[i % SHAPES.length],
                    i % 2 ? "rotate-[0.6deg]" : "-rotate-[0.6deg]",
                  )}
                >
                  <span className={cn("grid size-20 shrink-0 place-items-center rounded-full text-3xl font-bold text-white", tint.bg)} aria-hidden>
                    {c.course.yearGroup === "11plus" ? "11+" : `Y${c.course.yearGroup}`}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-2xl font-bold text-ink sm:text-3xl">{c.course.title}</span>
                    <span className="mt-1 block text-lg text-slate">{c.course.description}</span>
                    <span className="mt-3 flex items-center gap-3">
                      <span className="h-3 w-full max-w-xs overflow-hidden rounded-full bg-white">
                        <span className={cn("block h-full rounded-full", tint.bg)} style={{ width: `${c.pct}%` }} />
                      </span>
                      <span className={cn("text-lg font-bold tabular", tint.text)}>{c.pct}%</span>
                    </span>
                  </span>
                  <ArrowRight className="size-8 shrink-0 text-ink/60 transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
