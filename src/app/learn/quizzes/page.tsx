"use client";
import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Clock3, Compass, PencilLine, Timer, X } from "lucide-react";
import { Mascot } from "@/components/brand";
import { KidButton, KidError, KidLoading } from "@/components/learner/kid-ui";
import { useService } from "@/lib/hooks";
import { listMyAssessments, startAttempt, type AssessmentCard } from "@/lib/services/assessment";
import { cn } from "@/lib/utils";

export default function QuizzesPage() {
  return (
    <Suspense fallback={<KidLoading />}>
      <Quizzes />
    </Suspense>
  );
}

function Quizzes() {
  const { data, error, loading, reload } = useService(() => listMyAssessments());
  const params = useSearchParams();
  const router = useRouter();
  const [chosen, setChosen] = React.useState<string | null>(null);
  const startId = chosen ?? params.get("start");

  if (loading) return <KidLoading />;
  if (error || !data) return <KidError error={error ?? new Error("Not found")} onRetry={reload} />;

  const all = [...data.diagnostics, ...data.quizzes, ...data.mocks, ...data.revision];
  const selected = startId ? all.find((c) => c.assessment.id === startId) : undefined;
  const close = () => {
    setChosen(null);
    if (params.get("start")) router.replace("/learn/quizzes");
  };

  const empty = all.length === 0;

  return (
    <div className="flex flex-col gap-14">
      <div>
        <h1 className="text-4xl font-bold sm:text-5xl">Quizzes &amp; Mocks</h1>
        <p className="mt-2 text-xl text-slate">Show what you know. Your answers save as you go.</p>
      </div>

      {empty && (
        <div className="flex flex-col items-center text-center">
          <Mascot mood="think" className="w-36" />
          <p className="mt-4 max-w-md text-xl text-slate">No quizzes here yet. Ask your grown-up to choose some for you.</p>
        </div>
      )}

      {data.mocks.length > 0 && (
        <section aria-labelledby="mocks-h" className="relative -mx-5 overflow-hidden bg-ink px-5 py-10 text-white sm:-mx-8 sm:rounded-[2.5rem] sm:px-10">
          <div aria-hidden className="absolute -right-10 -top-16 size-60 rounded-full bg-primary/60" />
          <h2 id="mocks-h" className="relative flex items-center gap-3 text-3xl font-bold">
            <Timer className="size-8 text-sun" aria-hidden /> Timed 11+ mocks
          </h2>
          <p className="relative mt-1 text-lg text-white/75">Like the real exam. The timer keeps going even if you leave, and your answers are always saved.</p>
          <ul className="relative mt-6 flex flex-col divide-y divide-white/15">
            {data.mocks.map((c) => (
              <li key={c.assessment.id}>
                <button
                  onClick={() => setChosen(c.assessment.id)}
                  disabled={c.attemptsLeft === 0 && !c.inProgressAttemptId}
                  className="group flex min-h-20 w-full items-center gap-5 py-4 text-left disabled:opacity-60"
                >
                  <span className="grid size-16 shrink-0 place-items-center rounded-full border-[3px] border-sun text-xl font-bold text-sun tabular">
                    {c.timeLimitMin}
                    <span className="sr-only"> minutes</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl font-bold">{c.assessment.title}</span>
                    <span className="block text-base text-white/70">
                      {c.questionCount} questions · {attemptsText(c)}
                      {c.bestPct !== undefined && ` · Best ${c.bestPct}%`}
                    </span>
                  </span>
                  <StatusArrow c={c} dark />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.diagnostics.length > 0 && (
        <section aria-labelledby="diag-h">
          <h2 id="diag-h" className="flex items-center gap-3 text-3xl font-bold">
            <Compass className="size-8 text-primary" aria-hidden /> Starting point checks
          </h2>
          <p className="mt-1 text-lg text-slate">A friendly check that helps us find the best place for you to start.</p>
          <ul className="mt-6 flex flex-wrap gap-5">
            {data.diagnostics.map((c, i) => (
              <li key={c.assessment.id}>
                <button
                  onClick={() => setChosen(c.assessment.id)}
                  disabled={c.attemptsLeft === 0 && !c.inProgressAttemptId}
                  className={cn(
                    "flex min-h-32 w-64 flex-col justify-between rounded-[2rem_2rem_2rem_0.75rem] p-6 text-left transition-transform hover:-translate-y-1 disabled:opacity-60",
                    ["bg-sky-soft", "bg-mint-soft", "bg-sun-soft"][i % 3],
                  )}
                >
                  <span className="text-xl font-bold">{c.assessment.title.split(":")[0]}</span>
                  <span className="text-base text-slate">
                    {c.questionCount} questions · {attemptsText(c)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.quizzes.length > 0 && (
        <section aria-labelledby="quiz-h">
          <h2 id="quiz-h" className="flex items-center gap-3 text-3xl font-bold">
            <PencilLine className="size-8 text-coral" aria-hidden /> Topic quizzes
          </h2>
          <ul className="mt-6 grid gap-x-10 sm:grid-cols-2">
            {data.quizzes.map((c) => (
              <li key={c.assessment.id} className="border-b-2 border-dashed border-[#dcdbf0]">
                <button
                  onClick={() => setChosen(c.assessment.id)}
                  disabled={c.attemptsLeft === 0 && !c.inProgressAttemptId}
                  className="flex min-h-20 w-full items-center gap-4 py-3 text-left disabled:opacity-60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold leading-snug">{c.assessment.title}</span>
                    <span className="block text-base text-slate">
                      {c.questionCount} questions{c.timeLimitMin ? ` · ${c.timeLimitMin} min` : ""} · {attemptsText(c)}
                    </span>
                  </span>
                  <StatusArrow c={c} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {selected && <StartPanel card={selected} onClose={close} />}
    </div>
  );
}

function attemptsText(c: AssessmentCard) {
  if (c.inProgressAttemptId) return "In progress";
  if (c.attemptLimit >= 50) return "Try as often as you like";
  if (c.attemptsLeft === 0) return "No tries left";
  return `${c.attemptsLeft} ${c.attemptsLeft === 1 ? "try" : "tries"} left`;
}

function StatusArrow({ c, dark }: { c: AssessmentCard; dark?: boolean }) {
  if (c.inProgressAttemptId)
    return <span className={cn("rounded-full px-3 py-1 text-sm font-bold", dark ? "bg-sun text-ink" : "bg-sun-soft text-amber-text")}>Carry on</span>;
  return <ArrowRight className={cn("size-7 shrink-0", dark ? "text-white/70" : "text-slate")} aria-hidden />;
}

function StartPanel({ card, onClose }: { card: AssessmentCard; onClose: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string>();
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const go = async () => {
    setBusy(true);
    setErr(undefined);
    try {
      const id = card.inProgressAttemptId ?? (await startAttempt(card.assessment.id));
      router.push(`/learn/attempt/${id}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const isMock = card.assessment.kind === "mock";
  const noTries = card.attemptsLeft === 0 && !card.inProgressAttemptId;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-h"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-t-[2.5rem] bg-white px-7 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 font-kid sm:rounded-[2.5rem]"
      >
        <button onClick={onClose} className="absolute right-5 top-5 grid size-12 place-items-center rounded-full hover:bg-[#f0f3fb]" aria-label="Close">
          <X className="size-6" />
        </button>
        <Mascot mood={isMock ? "think" : "wave"} className="-mt-20 w-28" />
        <h2 id="start-h" className="mt-2 pr-10 text-3xl font-bold">
          {card.assessment.title}
        </h2>
        <ul className="mt-4 flex flex-col gap-2 text-lg text-slate">
          <li>{card.questionCount} questions</li>
          {card.timeLimitMin ? (
            <li className="flex items-center gap-2">
              <Clock3 className="size-5 text-primary" aria-hidden /> {card.timeLimitMin} minutes. The timer keeps going even if you close the page.
            </li>
          ) : (
            <li>No timer. Take your time!</li>
          )}
          <li>Your answers save every time you choose one.</li>
          <li>{attemptsText(card)}</li>
        </ul>
        {err && (
          <p role="alert" className="mt-4 text-lg font-semibold text-amber-text">
            {err}
          </p>
        )}
        <KidButton onClick={go} disabled={busy || noTries} className="mt-6 min-h-16 w-full text-2xl">
          {card.inProgressAttemptId ? "Carry on" : busy ? "Getting ready…" : "Start"} <ArrowRight className="size-6" aria-hidden />
        </KidButton>
      </div>
    </div>
  );
}
