"use client";
/**
 * Public sample lesson (P1 "Preview"): a simulated video lesson + a 3-question taster quiz,
 * marked instantly with the real marking engine. No account or payment needed.
 */
import * as React from "react";
import Link from "next/link";
import { Captions, Pause, Play, RotateCcw, Star } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui";
import { Mascot } from "@/components/brand";
import { markQuestion, starsFor } from "@/lib/services/marking";
import { cn } from "@/lib/utils";
import type { AnswerValue, QuestionType, QuestionVersion } from "@/types";

interface TasterQ {
  id: string;
  type: QuestionType;
  marks: number;
  key: QuestionVersion;
}

const v = (p: Partial<QuestionVersion> & Pick<QuestionVersion, "prompt" | "explanation">): QuestionVersion => ({
  version: 1,
  options: [],
  correct: [],
  editedBy: "sample",
  editedAt: "2026-11-01T00:00:00.000Z",
  ...p,
});

const QUESTIONS: TasterQ[] = [
  {
    id: "s1",
    type: "single",
    marks: 1,
    key: v({ prompt: "Which fraction is the same as one half?", options: ["2/3", "3/6", "1/4", "4/6"], correct: [1], explanation: "3 out of 6 equal parts is the same amount as 1 out of 2: 3/6 = 1/2." }),
  },
  {
    id: "s2",
    type: "numeric",
    marks: 1,
    key: v({ prompt: "What is 1/4 of 20?", numericAnswer: 5, tolerance: 0, explanation: "Split 20 into 4 equal groups: 20 ÷ 4 = 5." }),
  },
  {
    id: "s3",
    type: "multiple",
    marks: 2,
    key: v({ prompt: "Select ALL the fractions that are bigger than one half.", options: ["3/4", "1/3", "5/8", "2/5"], correct: [0, 2], explanation: "3/4 = 6/8 and 5/8 are more than 4/8 (a half). 1/3 and 2/5 are less than a half." }),
  },
];

const CUES = [
  { at: 0, text: "Hello! Today we're looking at fractions." },
  { at: 4, text: "A fraction is part of a whole, split into equal parts." },
  { at: 8, text: "The bottom number tells us how many equal parts there are." },
  { at: 12, text: "The top number tells us how many parts we have." },
  { at: 16, text: "So 3/6 means 3 out of 6 equal parts. That's the same as one half!" },
];
const DURATION = 20;

function FakePlayer() {
  const [t, setT] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [cc, setCc] = React.useState(true);
  React.useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((x) => (x + 0.25 >= DURATION ? (setPlaying(false), DURATION) : x + 0.25)), 250);
    return () => clearInterval(id);
  }, [playing]);
  const cue = [...CUES].reverse().find((c) => t >= c.at);
  const parts = Math.min(6, Math.floor(t / 3));
  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-[1.75rem] bg-primary" role="region" aria-label="Sample lesson video (simulated)">
        <svg viewBox="0 0 320 180" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect width="320" height="180" fill="var(--primary)" />
          <g transform="translate(110 40)">
            {Array.from({ length: 6 }).map((_, i) => (
              <path
                key={i}
                d={`M50 50 L${50 + 48 * Math.cos((i * Math.PI) / 3 - Math.PI / 2)} ${50 + 48 * Math.sin((i * Math.PI) / 3 - Math.PI / 2)} A48 48 0 0 1 ${50 + 48 * Math.cos(((i + 1) * Math.PI) / 3 - Math.PI / 2)} ${50 + 48 * Math.sin(((i + 1) * Math.PI) / 3 - Math.PI / 2)} Z`}
                fill={i < parts && i < 3 ? "var(--sun)" : i < parts ? "var(--coral)" : "#fff"}
                stroke="var(--ink)"
                strokeWidth="2"
              />
            ))}
          </g>
          <text x="20" y="34" fontFamily="var(--font-lexend)" fontWeight="700" fontSize="16" fill="#fff">
            Fractions: equal parts
          </text>
        </svg>
        {!playing && t === 0 && (
          <button
            onClick={() => setPlaying(true)}
            className="absolute inset-0 m-auto flex size-20 items-center justify-center rounded-full bg-white text-primary shadow-[var(--shadow-float)] transition-transform hover:scale-105"
            aria-label="Play sample lesson"
          >
            <Play className="ml-1 size-9 fill-primary" />
          </button>
        )}
        {cc && cue && t > 0 && (
          <p className="absolute inset-x-6 bottom-14 mx-auto w-fit max-w-[90%] rounded-lg bg-ink/85 px-3 py-1.5 text-center font-kid text-sm text-white sm:text-base" aria-live="off">
            {cue.text}
          </p>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-ink/70 to-transparent px-4 pb-3 pt-6 text-white">
          <button onClick={() => (t >= DURATION ? (setT(0), setPlaying(true)) : setPlaying((p) => !p))} aria-label={playing ? "Pause" : t >= DURATION ? "Replay" : "Play"} className="rounded-full p-1.5 hover:bg-white/15">
            {playing ? <Pause className="size-5" /> : t >= DURATION ? <RotateCcw className="size-5" /> : <Play className="size-5" />}
          </button>
          <div className="h-1.5 flex-1 rounded-full bg-white/30" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={DURATION} aria-valuenow={Math.round(t)}>
            <div className="h-full rounded-full bg-sun" style={{ width: `${(t / DURATION) * 100}%` }} />
          </div>
          <span className="text-xs tabular">0:{String(Math.floor(t)).padStart(2, "0")} / 0:{DURATION}</span>
          <button onClick={() => setCc((c) => !c)} aria-pressed={cc} aria-label="Captions" className={cn("rounded-md p-1.5", cc ? "bg-white text-ink" : "hover:bg-white/15")}>
            <Captions className="size-5" />
          </button>
        </div>
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer font-semibold text-primary">Read the transcript</summary>
        <p className="mt-2 font-kid text-slate">{CUES.map((c) => c.text).join(" ")}</p>
      </details>
      <p className="mt-2 text-sm text-slate">Preview video is simulated in this demo. Real lessons stream securely to signed-in learners.</p>
    </div>
  );
}

export function SampleTaster() {
  const [answers, setAnswers] = React.useState<Record<string, AnswerValue>>({});
  const [checked, setChecked] = React.useState(false);

  const results = QUESTIONS.map((q) => markQuestion(q, q.key, answers[q.id], true));
  const awarded = results.reduce((n, r) => n + r.awarded, 0);
  const max = results.reduce((n, r) => n + r.max, 0);
  const pct = Math.round((awarded / max) * 100);
  const stars = starsFor(pct);
  const complete = QUESTIONS.every((q) => {
    const a = answers[q.id];
    return typeof a === "string" ? a.trim() !== "" : Array.isArray(a) && a.length > 0;
  });

  const toggle = (q: TasterQ, i: number) => {
    if (checked) return;
    setAnswers((prev) => {
      if (q.type === "single") return { ...prev, [q.id]: [i] };
      const cur = (prev[q.id] as number[] | undefined) ?? [];
      return { ...prev, [q.id]: cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i] };
    });
  };

  return (
    <div className="grid gap-16 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <h2 className="font-display text-3xl font-extrabold text-ink">1. Watch</h2>
        <div className="mt-5">
          <FakePlayer />
        </div>
      </div>

      <div className="font-kid">
        <h2 className="font-display text-3xl font-extrabold text-ink">2. Try 3 questions</h2>
        <ol className="mt-5 space-y-8">
          {QUESTIONS.map((q, qi) => {
            const r = results[qi];
            return (
              <li key={q.id}>
                <fieldset>
                  <legend className="text-lg font-bold text-ink">
                    <span className="mr-2 text-coral-text tabular">{qi + 1}.</span>
                    {q.key.prompt}
                  </legend>
                  {q.type === "numeric" ? (
                    <div className="mt-3">
                      <label htmlFor={`a-${q.id}`} className="sr-only">
                        Your answer
                      </label>
                      <input
                        id={`a-${q.id}`}
                        inputMode="decimal"
                        disabled={checked}
                        value={(answers[q.id] as string) ?? ""}
                        onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                        className="h-16 w-40 rounded-2xl border-2 border-line bg-white px-4 text-2xl font-bold tabular text-ink focus-visible:border-primary"
                        placeholder="?"
                      />
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-2 gap-3" role={q.type === "single" ? "radiogroup" : "group"}>
                      {q.key.options.map((o, i) => {
                        const sel = ((answers[q.id] as number[] | undefined) ?? []).includes(i);
                        const isRight = q.key.correct.includes(i);
                        return (
                          <button
                            key={o}
                            type="button"
                            role={q.type === "single" ? "radio" : "checkbox"}
                            aria-checked={sel}
                            disabled={checked}
                            onClick={() => toggle(q, i)}
                            className={cn(
                              "min-h-16 rounded-2xl px-4 text-xl font-bold tabular transition-all",
                              checked && isRight ? "bg-mint text-white" : sel ? "bg-primary text-white ring-4 ring-primary/25" : "bg-sky-soft text-ink hover:bg-[#cdeeff]",
                              checked && sel && !isRight && "bg-amber-soft text-amber-text ring-0",
                            )}
                          >
                            {o}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {q.type === "multiple" && !checked && <p className="mt-2 text-sm text-slate">Pick all that are true.</p>}
                  {checked && (
                    <p className={cn("mt-3 text-[15px]", r.correct ? "text-mint-text" : "text-amber-text")} role="status">
                      <strong>{r.correct ? "Correct! " : r.awarded > 0 ? "Nearly! " : "Not quite. "}</strong>
                      <span className="text-ink">{q.key.explanation}</span>
                    </p>
                  )}
                </fieldset>
              </li>
            );
          })}
        </ol>

        {!checked ? (
          <Button size="kid" className="mt-8" disabled={!complete} onClick={() => setChecked(true)}>
            Check my answers
          </Button>
        ) : (
          <div className="mt-10 border-t border-ink/15 pt-8" role="status" aria-live="polite">
            <div className="flex items-center gap-4">
              <Mascot mood="happy" className="w-20" />
              <div>
                <div className="flex gap-1" aria-label={`${stars} out of 3 stars`}>
                  {[1, 2, 3].map((s) => (
                    <Star key={s} className={cn("size-8", s <= stars ? "fill-sun text-sun" : "text-line")} aria-hidden />
                  ))}
                </div>
                <p className="mt-1 text-2xl font-bold text-ink tabular">{pct}%</p>
                <p className="text-slate">{pct >= 80 ? "Fantastic work!" : pct >= 50 ? "Great effort, you're getting there!" : "Good try! Fractions get easier with practice."}</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3 font-sans">
              <Link href="/signup" className={buttonVariants({ size: "lg" })}>
                Create a free account
              </Link>
              <Link href="/courses/workbook-y5-fractions" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Fractions workbook
              </Link>
              <Button
                variant="ghost"
                size="lg"
                onClick={() => {
                  setAnswers({});
                  setChecked(false);
                }}
              >
                <RotateCcw className="size-4" aria-hidden /> Try again
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
