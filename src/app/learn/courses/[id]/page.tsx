"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, PencilLine, Play } from "lucide-react";
import { courseTint, KidError, KidLoading } from "@/components/learner/kid-ui";
import { useService } from "@/lib/hooks";
import { getCourseMap } from "@/lib/services/library";
import { cn } from "@/lib/utils";

export default function CourseMapPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useService(() => getCourseMap(id), [id]);
  if (loading) return <KidLoading />;
  if (error || !data) return <KidError error={error ?? new Error("Not found")} onRetry={reload} />;
  const tint = courseTint[data.course.colour] ?? courseTint.primary;

  return (
    <div>
      <Link href="/learn/courses" className="inline-flex min-h-12 items-center gap-2 text-lg font-semibold text-slate hover:text-ink">
        <ArrowLeft className="size-5" aria-hidden /> My Courses
      </Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl font-bold sm:text-5xl">{data.course.title}</h1>
        <p className={cn("text-xl font-bold tabular", tint.text)}>
          {data.progress.doneLessons} of {data.progress.totalLessons} lessons done
        </p>
      </div>

      <ol className="mt-10 flex flex-col gap-14">
        {data.strands.map((s, si) => (
          <li key={s.strand.id}>
            <h2 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
              <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl text-xl text-white", tint.bg)} aria-hidden>
                {si + 1}
              </span>
              {s.strand.title}
            </h2>
            {s.topics.map((t) => (
              <div key={t.topic.id} className="mt-5">
                <h3 className="text-xl font-semibold text-slate">{t.topic.title}</h3>
                {/* Stepping-stone path of lessons */}
                <ol className="relative mt-3 flex flex-col gap-3 pl-10 before:absolute before:bottom-6 before:left-[19px] before:top-6 before:w-1 before:rounded-full before:bg-[repeating-linear-gradient(to_bottom,#d6d5e6_0_10px,transparent_10px_18px)]">
                  {t.lessons.map(({ lesson, done, started }, li) => (
                    <li key={lesson.id}>
                      <Link
                        href={`/learn/lessons/${lesson.id}`}
                        className="group relative flex min-h-16 items-center gap-4 rounded-full bg-white py-2 pl-2 pr-6 shadow-[0_3px_0_0_#e3e2f1] transition-transform hover:-translate-y-0.5 sm:max-w-xl"
                      >
                        <span
                          className={cn(
                            "absolute -left-[3.05rem] grid size-9 place-items-center rounded-full border-4 border-[#f4f8ff]",
                            done ? "bg-mint text-white" : started ? "bg-sun text-ink" : "bg-[#e3e2f1] text-slate",
                          )}
                          aria-hidden
                        >
                          {done ? <Check className="size-4" strokeWidth={3} /> : <span className="text-xs font-bold">{li + 1}</span>}
                        </span>
                        <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", tint.soft, tint.text)}>
                          <Play className="size-5 fill-current" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-lg font-bold leading-snug text-ink">{lesson.title}</span>
                          <span className="block text-base text-slate">
                            {lesson.durationMin} min{done ? " · Done!" : started ? " · Started" : ""}
                          </span>
                        </span>
                        <span className="sr-only">{done ? "Completed" : started ? "In progress" : "Not started"}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
                {t.quizIds.length > 0 && (
                  <Link
                    href={`/learn/quizzes?start=${t.quizIds[0]}`}
                    className="ml-10 mt-4 inline-flex min-h-14 items-center gap-2 rounded-3xl bg-ink px-6 text-lg font-bold text-white"
                  >
                    <PencilLine className="size-5" aria-hidden /> Try the {t.topic.title.toLowerCase()} quiz
                  </Link>
                )}
              </div>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}
