"use client";
import Link from "next/link";
import { Check, PencilLine, Play } from "lucide-react";
import { Mascot } from "@/components/brand";
import { KidError, KidLoading } from "@/components/learner/kid-ui";
import { useService } from "@/lib/hooks";
import { getMyRevision } from "@/lib/services/assessment";
import { cn } from "@/lib/utils";

const FIELDS = ["bg-amber-soft", "bg-sky-soft", "bg-coral-soft", "bg-mint-soft"];

export default function RevisionPage() {
  const { data, error, loading, reload } = useService(() => getMyRevision());
  if (loading) return <KidLoading />;
  if (error || !data) return <KidError error={error ?? new Error("Not found")} onRetry={reload} />;
  const open = data.filter((d) => !d.rec.completedAt);
  const done = data.filter((d) => d.rec.completedAt);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex items-end gap-4">
        <div className="flex-1">
          <h1 className="text-4xl font-bold sm:text-5xl">Revision for Me</h1>
          <p className="mt-2 max-w-xl text-xl text-slate">When a topic needs a bit more practice, we pick a short lesson and quiz to help it click.</p>
        </div>
        <Mascot mood="think" className="hidden w-28 sm:block" />
      </div>

      {open.length === 0 ? (
        <div className="flex flex-col items-center py-6 text-center">
          <Mascot mood="wave" className="w-32 sm:hidden" />
          <p className="mt-2 max-w-md text-2xl font-bold">Nothing to revise right now.</p>
          <p className="mt-1 max-w-md text-lg text-slate">Keep going with your lessons and quizzes. Fenn will pop ideas here when they&apos;ll help.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-8">
          {open.map((d, i) => (
            <li key={d.rec.id} className={cn("relative overflow-hidden px-6 py-7 sm:px-9", FIELDS[i % FIELDS.length], i % 2 ? "rounded-[1rem_2.5rem_2.5rem_2.5rem]" : "rounded-[2.5rem_2.5rem_1rem_2.5rem]")}>
              <p className="text-lg font-semibold text-slate">Let&apos;s practise</p>
              <h2 className="text-3xl font-bold">{d.topic?.title}</h2>
              <ol className="mt-5 flex flex-col gap-3">
                {d.lessons.map(({ lesson, done: ld }, n) => (
                  <li key={lesson.id}>
                    <Link href={`/learn/lessons/${lesson.id}`} className="flex min-h-16 items-center gap-4 rounded-full bg-white py-2 pl-2 pr-6 sm:max-w-lg">
                      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white">
                        {ld ? <Check className="size-6" strokeWidth={3} aria-hidden /> : <Play className="size-5 fill-current" aria-hidden />}
                      </span>
                      <span className="text-lg font-bold">
                        Step {n + 1}: watch “{lesson.title}”{ld && <span className="sr-only"> (done)</span>}
                      </span>
                    </Link>
                  </li>
                ))}
                {d.quizzes.map(({ assessment, attemptsLeft }, n) => (
                  <li key={assessment.id}>
                    <Link
                      href={`/learn/quizzes?start=${assessment.id}`}
                      className="flex min-h-16 items-center gap-4 rounded-full bg-ink py-2 pl-2 pr-6 text-white sm:max-w-lg"
                    >
                      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-sun text-ink">
                        <PencilLine className="size-5" aria-hidden />
                      </span>
                      <span className="text-lg font-bold">
                        Step {d.lessons.length + n + 1}: {assessment.title.replace("Revision: ", "")} quiz
                        <span className="block text-sm font-medium text-white/70">{attemptsLeft} tries left</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <section aria-labelledby="done-h">
          <h2 id="done-h" className="text-2xl font-bold">
            You practised these
          </h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {done.map((d) => (
              <li key={d.rec.id} className="flex items-center gap-2 rounded-full bg-mint-soft px-4 py-2 text-lg font-semibold text-mint-text">
                <Check className="size-5" strokeWidth={3} aria-hidden /> {d.topic?.title}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
