"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Check, FileText, PencilLine, Target } from "lucide-react";
import { Mascot } from "@/components/brand";
import { Confetti, KidButton, KidError, KidLink, KidLoading } from "@/components/learner/kid-ui";
import { VideoPlayer } from "@/components/learner/video-player";
import { LessonContent } from "@/components/content/lesson-content";
import { useHydrated, useService } from "@/lib/hooks";
import { getLesson, markLessonDone, saveLessonPosition, startLesson } from "@/lib/services/library";

export default function LessonPage() {
  const { id } = useParams<{ id: string }>();
  const hydrated = useHydrated();
  const { data, error, loading, reload } = useService(() => getLesson(id), [id]);
  const [celebrate, setCelebrate] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  // Keep the first signed URL for this lesson so db updates don't reload the video.
  const hasData = !!data;
  const video = React.useMemo(
    () => (data ? { url: data.video.url, expiresAt: data.video.expiresAt, startAt: data.positionSec } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, hasData],
  );

  React.useEffect(() => {
    if (hydrated) void startLesson(id).catch(() => {});
  }, [hydrated, id]);

  const onProgress = React.useCallback((sec: number) => void saveLessonPosition(id, sec).catch(() => {}), [id]);

  if (loading) return <KidLoading />;
  if (error || !data) return <KidError error={error ?? new Error("Not found")} onRetry={reload} />;
  const v = video!;

  const done = async () => {
    setBusy(true);
    try {
      await markLessonDone(id);
      setCelebrate(true);
      setTimeout(() => setCelebrate(false), 2200);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <Confetti show={celebrate} />
      <div>
        <Link href={`/learn/courses/${data.course.id}`} className="inline-flex min-h-12 items-center gap-2 text-lg font-semibold text-slate hover:text-ink">
          <ArrowLeft className="size-5" aria-hidden /> {data.course.title}
        </Link>
        <p className="mt-1 text-lg font-semibold text-primary">{data.topic.title}</p>
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">{data.lesson.title}</h1>
        {data.lesson.objective ? (
          <p className="mt-3 inline-flex max-w-2xl items-center gap-2 rounded-2xl bg-primary-soft px-4 py-2 text-xl font-semibold text-primary">
            <Target className="size-6 shrink-0" aria-hidden /> {data.lesson.objective}
          </p>
        ) : (
          <p className="mt-2 max-w-2xl text-xl text-slate">{data.lesson.summary}</p>
        )}
      </div>

      <VideoPlayer
        key={id}
        src={v.url}
        captionsUrl={data.lesson.captionsUrl}
        transcript={data.lesson.transcript}
        title={data.lesson.title}
        expiresAt={v.expiresAt}
        startAt={v.startAt}
        onProgress={onProgress}
      />

      {data.lesson.content && (
        <section aria-labelledby="lesson-notes" className="rounded-[var(--radius-blob)] bg-white p-5 shadow-[var(--shadow-lift)] sm:p-8">
          <h2 id="lesson-notes" className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate">
            <BookOpen className="size-5" aria-hidden /> Lesson notes
          </h2>
          <LessonContent source={data.lesson.content} className="max-w-3xl" />
        </section>
      )}

      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        {data.done ? (
          <p className="flex items-center gap-3 text-2xl font-bold text-mint-text" role="status">
            <span className="grid size-14 place-items-center rounded-full bg-mint text-white">
              <Check className="size-8" strokeWidth={3} aria-hidden />
            </span>
            Lesson done. Brilliant!
          </p>
        ) : (
          <KidButton tone="mint" onClick={done} disabled={busy} className="min-h-16 px-10 text-2xl">
            <Check className="size-7" strokeWidth={3} aria-hidden /> Mark as done
          </KidButton>
        )}
        {celebrate && <Mascot mood="wave" className="w-24 animate-pop" />}
      </div>

      <nav aria-label="What next" className="flex flex-col gap-4 border-t-2 border-dashed border-[#dcdbf0] pt-8 sm:flex-row sm:flex-wrap">
        {data.quiz && (
          <KidLink href={`/learn/quizzes?start=${data.quiz.id}`} tone="coral">
            <PencilLine className="size-6" aria-hidden /> Try the quiz
          </KidLink>
        )}
        {data.workbook && (
          <KidLink href="/learn/workbooks" tone="white">
            <FileText className="size-6" aria-hidden /> Workbook
          </KidLink>
        )}
        {data.next && (
          <KidLink href={`/learn/lessons/${data.next.id}`} tone="primary" className="sm:ml-auto">
            Next: {data.next.title} <ArrowRight className="size-6" aria-hidden />
          </KidLink>
        )}
      </nav>
    </div>
  );
}
