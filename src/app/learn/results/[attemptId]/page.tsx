"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Lock, Target, X } from "lucide-react";
import { Mascot } from "@/components/brand";
import { KidError, KidLink, KidLoading, KidTopicBand, kindWords, Stars } from "@/components/learner/kid-ui";
import { useService } from "@/lib/hooks";
import { getResult, type ResultItem } from "@/lib/services/assessment";
import { cn } from "@/lib/utils";

export default function ResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { data, error, loading, reload } = useService(() => getResult(attemptId), [attemptId]);
  if (loading) return <KidLoading />;
  if (error || !data) return <KidError error={error ?? new Error("Not found")} onRetry={reload} />;

  const pct = data.attempt.scorePct ?? 0;
  const words = kindWords(pct);

  return (
    <div className="flex flex-col gap-12">
      <Link href="/learn/results" className="inline-flex min-h-12 items-center gap-2 self-start text-lg font-semibold text-slate hover:text-ink">
        <ArrowLeft className="size-5" aria-hidden /> My Results
      </Link>

      {/* Celebration header */}
      <section className="relative flex flex-col items-center text-center">
        <div aria-hidden className="absolute left-1/2 top-6 -z-10 size-72 -translate-x-1/2 rounded-[45%_55%_50%_50%] bg-sun-soft" />
        <Mascot mood={pct >= 50 ? "wave" : "happy"} className="w-32" />
        <p className="mt-2 text-lg font-semibold text-slate">{data.assessment.title}</p>
        <h1 className="mt-1 text-4xl font-bold sm:text-5xl">{words.title}</h1>
        <Stars count={data.stars} size={52} className="mt-4 animate-pop" />
        <p className="mt-3 text-6xl font-bold tabular">
          {pct}
          <span className="text-3xl">%</span>
        </p>
        <p className="mt-1 text-lg text-slate tabular">
          {data.attempt.marksAwarded} out of {data.attempt.marksTotal} marks
        </p>
        <p className="mt-3 max-w-md text-xl text-slate">{words.body}</p>
        {data.attempt.status === "auto_submitted" && (
          <p className="mt-3 rounded-full bg-sky-soft px-4 py-1.5 text-base font-semibold text-[#0b5f86]">
            Time ran out, so we handed in your saved answers for you.
          </p>
        )}
      </section>

      {/* Topic breakdown in child language */}
      {data.topics.length > 0 && (
        <section aria-labelledby="topics-h">
          <h2 id="topics-h" className="text-3xl font-bold">
            How you did in each topic
          </h2>
          <ul className="mt-5 flex flex-col">
            {data.topics.map((t) => (
              <li key={t.topicId} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-dashed border-[#dcdbf0] py-4">
                <span className="min-w-0 flex-1 text-xl font-bold">{t.title}</span>
                <KidTopicBand pct={t.pct} />
                <span className="w-16 text-right text-xl font-bold tabular">{t.pct}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.revisionTopics.length > 0 && (
        <section className="flex flex-col items-start gap-4 rounded-[2rem_2rem_2rem_0.75rem] bg-amber-soft px-7 py-7 sm:flex-row sm:items-center">
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white text-amber-text">
            <Target className="size-8" aria-hidden />
          </span>
          <div className="flex-1">
            <h2 className="text-2xl font-bold">Some practice picked just for you</h2>
            <p className="mt-1 text-lg text-slate">We added revision for {data.revisionTopics.join(" and ")}.</p>
          </div>
          <KidLink href="/learn/revision" tone="coral">
            Revision for Me
          </KidLink>
        </section>
      )}

      {/* Answers per reveal rule */}
      <section aria-labelledby="answers-h">
        <h2 id="answers-h" className="text-3xl font-bold">
          Your answers
        </h2>
        {!data.reveal && (
          <p className="mt-3 flex items-start gap-3 text-lg text-slate">
            <Lock className="mt-1 size-5 shrink-0" aria-hidden />
            {data.revealRule === "never"
              ? "The right answers for this one stay secret, so you can try it fresh another time."
              : `The right answers will appear after your last try${data.attemptsLeft > 0 ? ` (${data.attemptsLeft} ${data.attemptsLeft === 1 ? "try" : "tries"} left)` : ""}.`}
          </p>
        )}
        <ol className="mt-5 flex flex-col gap-6">
          {data.items.map((item, i) => (
            <AnswerRow key={item.questionId} item={item} n={i + 1} />
          ))}
        </ol>
      </section>

      <div className="flex flex-wrap gap-4">
        <KidLink href="/learn/quizzes">More quizzes</KidLink>
        <KidLink href="/learn" tone="white">
          My Learning
        </KidLink>
      </div>
    </div>
  );
}

function answerText(item: ResultItem, value: ResultItem["answer"]) {
  if (value === undefined || (Array.isArray(value) && value.length === 0) || value === "") return "No answer";
  if (typeof value === "string") return `${item.unit === "£" ? "£" : ""}${value}${item.unit && item.unit !== "£" ? ` ${item.unit}` : ""}`;
  return value.map((i) => item.options[i]).join(", ");
}

function AnswerRow({ item, n }: { item: ResultItem; n: number }) {
  const showMark = item.reveal !== undefined;
  const correctText = item.reveal
    ? item.type === "numeric"
      ? answerText(item, String(item.reveal.numericAnswer))
      : item.reveal.correctOptions.map((i) => item.options[i]).join(", ")
    : "";
  return (
    <li className="flex gap-4">
      <span
        className={cn(
          "grid size-12 shrink-0 place-items-center rounded-full text-lg font-bold",
          !showMark ? "bg-[#ecebf5] text-slate" : item.correct ? "bg-mint text-white" : "bg-amber-soft text-amber-text",
        )}
      >
        {!showMark ? n : item.correct ? <Check className="size-6" strokeWidth={3} aria-label="Correct" /> : <X className="size-6" aria-label="Not quite" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold leading-snug">{item.prompt}</p>
        <p className="mt-1 text-lg text-slate">
          You said: <span className="font-semibold text-ink">{answerText(item, item.answer)}</span>
        </p>
        {item.reveal && (
          <>
            {!item.correct && (
              <p className="mt-1 text-lg text-slate">
                The answer is: <span className="font-semibold text-mint-text">{correctText}</span>
              </p>
            )}
            <p className="mt-2 border-l-4 border-sky pl-4 text-lg leading-relaxed text-ink">{item.reveal.explanation}</p>
          </>
        )}
      </div>
    </li>
  );
}
