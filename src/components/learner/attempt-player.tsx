"use client";
/**
 * Quiz & mock player (M7.2, M7.3, flow C).
 * - One question per screen, big answer tiles, number pad for numeric answers, "Check later" flag.
 * - Timer = deadlineAt − now (demo clock). Never resets on refresh, tab close or offline.
 * - Every answer is saved locally first (queue in localStorage), then synced (debounced).
 *   While offline (navigator.onLine false OR demo connection drop) saves queue up and flush on reconnect.
 * - At time up: auto-submit with saved answers (queued answers made before the deadline still count).
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CloudOff,
  Delete,
  Flag,
  Loader2,
  LogOut,
  Wifi,
  WifiOff,
} from "lucide-react";
import type { AnswerValue } from "@/types";
import { siteConfig } from "@/config/site";
import { Mascot } from "@/components/brand";
import { useDemoStore } from "@/lib/demo-db/store";
import { useNow } from "@/lib/hooks";
import { nowMs } from "@/lib/demo-db/clock";
import { remainingMs } from "@/lib/services/marking";
import {
  getAttemptView,
  saveAnswers,
  submitAttempt,
  toggleFlag,
  type PlayerView,
} from "@/lib/services/assessment";
import { cn, formatDuration } from "@/lib/utils";
import { KidButton } from "./kid-ui";

type Pending = Record<string, { value: AnswerValue; at: number }>;
const pendingKey = (id: string) => `rsc-pending-${id}`;

function readPending(id: string): Pending {
  try {
    return JSON.parse(localStorage.getItem(pendingKey(id)) ?? "{}") as Pending;
  } catch {
    return {};
  }
}
function writePending(id: string, p: Pending) {
  try {
    if (Object.keys(p).length === 0) localStorage.removeItem(pendingKey(id));
    else localStorage.setItem(pendingKey(id), JSON.stringify(p));
  } catch {
    /* in-memory only */
  }
}

function isAnswered(v: AnswerValue | undefined) {
  if (v === undefined) return false;
  return Array.isArray(v) ? v.length > 0 : v.trim() !== "";
}

const TILE_COLOURS = [
  { idle: "bg-sky-soft", on: "bg-sky text-ink", key: "bg-sky text-ink" },
  { idle: "bg-coral-soft", on: "bg-coral text-ink", key: "bg-coral text-ink" },
  { idle: "bg-mint-soft", on: "bg-mint text-ink", key: "bg-mint text-ink" },
  { idle: "bg-sun-soft", on: "bg-sun text-ink", key: "bg-sun text-ink" },
];
const TILE_SHAPES = [
  "rounded-[1.75rem_1.75rem_1.75rem_0.6rem]",
  "rounded-[1.75rem_1.75rem_0.6rem_1.75rem]",
  "rounded-[0.6rem_1.75rem_1.75rem_1.75rem]",
  "rounded-[1.75rem_0.6rem_1.75rem_1.75rem]",
];

export function AttemptPlayer({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const dropped = useDemoStore((s) => s.connectionDropped);
  const setDropped = useDemoStore((s) => s.setConnectionDropped);
  const now = useNow(500);

  const [view, setView] = React.useState<PlayerView | null>(null);
  const [loadError, setLoadError] = React.useState<string>();
  const [answers, setAnswers] = React.useState<Record<string, AnswerValue>>({});
  const [flagged, setFlagged] = React.useState<string[]>([]);
  const [index, setIndex] = React.useState(0);
  const [browserOnline, setBrowserOnline] = React.useState(true);
  const [saveState, setSaveState] = React.useState<
    "idle" | "saving" | "saved" | "queued"
  >("idle");
  const [savedAt, setSavedAt] = React.useState<number>();
  const [confirming, setConfirming] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [timeUpOffline, setTimeUpOffline] = React.useState(false);
  const [announce, setAnnounce] = React.useState("");
  const flushTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushing = React.useRef(false);
  const submittedRef = React.useRef(false);
  const warned = React.useRef<{ five?: boolean; one?: boolean }>({});

  const online = browserOnline && !dropped;
  const onlineRef = React.useRef(online);
  React.useEffect(() => {
    onlineRef.current = online;
  }, [online]);

  /* ---------- load (once) ---------- */
  React.useEffect(() => {
    let alive = true;
    const pending = readPending(attemptId);
    getAttemptView(attemptId, pending)
      .then((v) => {
        if (!alive) return;
        if (v.attempt.status !== "in_progress") {
          writePending(attemptId, {});
          router.replace(`/learn/results/${attemptId}`);
          return;
        }
        const merged = { ...v.attempt.answers };
        for (const [q, p] of Object.entries(pending)) merged[q] = p.value;
        setView(v);
        setAnswers(merged);
        setFlagged(v.attempt.flagged);
        const firstUnanswered = v.questions.findIndex(
          (q) => !isAnswered(merged[q.id]),
        );
        setIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
        if (Object.keys(pending).length) setSaveState("queued");
      })
      .catch((e: Error) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, [attemptId, router]);

  /* ---------- browser online/offline ---------- */
  React.useEffect(() => {
    const update = () => setBrowserOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  /* ---------- sync queue ---------- */
  const flush = React.useCallback(async () => {
    if (flushing.current || !onlineRef.current) return;
    const snapshot = readPending(attemptId);
    if (Object.keys(snapshot).length === 0) return;
    flushing.current = true;
    setSaveState("saving");
    try {
      await saveAnswers(attemptId, snapshot);
      // remove only entries that haven't changed since the snapshot
      const latest = readPending(attemptId);
      for (const [q, p] of Object.entries(snapshot))
        if (latest[q]?.at === p.at) delete latest[q];
      writePending(attemptId, latest);
      setSavedAt(Date.now());
      setSaveState(Object.keys(latest).length ? "queued" : "saved");
      setAnnounce("Answer saved");
    } catch {
      setSaveState("queued");
    } finally {
      flushing.current = false;
    }
  }, [attemptId]);

  const scheduleFlush = React.useCallback(() => {
    if (flushTimer.current) clearTimeout(flushTimer.current);
    flushTimer.current = setTimeout(() => void flush(), 400);
  }, [flush]);

  // Flush the queue on (re)connect; announce when going offline.
  React.useEffect(() => {
    const t = setTimeout(() => {
      if (online) {
        void flush();
      } else {
        setAnnounce(
          "You're offline. Your answers are kept safe on this device.",
        );
        if (Object.keys(readPending(attemptId)).length) setSaveState("queued");
      }
    }, 0);
    return () => clearTimeout(t);
  }, [online, flush, attemptId]);

  React.useEffect(
    () => () => {
      if (flushTimer.current) clearTimeout(flushTimer.current);
    },
    [],
  );

  /* ---------- answering ---------- */
  const setAnswer = (qid: string, value: AnswerValue) => {
    if (submittedRef.current || timeUpOffline) return;
    setAnswers((a) => ({ ...a, [qid]: value }));
    const p = readPending(attemptId);
    p[qid] = { value, at: nowMs() };
    writePending(attemptId, p);
    setSaveState(online ? "saving" : "queued");
    if (online) scheduleFlush();
  };

  const doSubmit = React.useCallback(
    async (auto: boolean) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        await submitAttempt(attemptId, {
          auto,
          pending: readPending(attemptId),
        });
        writePending(attemptId, {});
        router.replace(`/learn/results/${attemptId}`);
      } catch (e) {
        submittedRef.current = false;
        setSubmitting(false);
        setLoadError((e as Error).message);
      }
    },
    [attemptId, router],
  );

  /* ---------- timer ---------- */
  const deadline = view?.attempt.deadlineAt;
  const remaining = remainingMs(deadline, now);
  const timed = !!deadline;
  const lowTime = timed && remaining <= 5 * 60_000;

  React.useEffect(() => {
    if (!timed || !view) return;
    const t = setTimeout(() => tick(), 0);
    return () => clearTimeout(t);
    function tick() {
      if (!view) return;
      if (
        remaining <= 5 * 60_000 &&
        remaining > 60_000 &&
        !warned.current.five &&
        (view.settings.timeLimitMin ?? 0) > 5
      ) {
        warned.current.five = true;
        setAnnounce("5 minutes left. You're doing great.");
      }
      if (remaining <= 60_000 && remaining > 0 && !warned.current.one) {
        warned.current.one = true;
        setAnnounce("1 minute left.");
      }
      if (remaining <= 0 && !submittedRef.current) {
        if (online) void doSubmit(true);
        else setTimeUpOffline(true);
      }
    }
  }, [remaining, timed, online, view, doSubmit]);

  // Time ran out while offline: hand in as soon as we reconnect.
  React.useEffect(() => {
    if (!(timeUpOffline && online)) return;
    const t = setTimeout(() => void doSubmit(true), 0);
    return () => clearTimeout(t);
  }, [timeUpOffline, online, doSubmit]);

  /* ---------- render ---------- */
  if (loadError)
    return (
      <div
        className="flex min-h-dvh flex-col items-center justify-center p-6 text-center"
        role="alert"
      >
        <Mascot mood="think" className="w-32" />
        <h1 className="mt-3 text-3xl font-bold">This quiz can&apos;t open</h1>
        <p className="mt-2 max-w-md text-lg text-slate">{loadError}</p>
        <KidButton className="mt-6" onClick={() => router.push("/learn")}>
          Back to my learning
        </KidButton>
      </div>
    );
  if (!view)
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status">
        <Loader2 className="size-10 animate-spin text-primary" aria-hidden />
        <span className="sr-only">Opening your quiz…</span>
      </div>
    );

  const q = view.questions[index];
  const isMock = view.assessment.kind === "mock";
  const answeredCount = view.questions.filter((x) =>
    isAnswered(answers[x.id]),
  ).length;
  const unanswered = view.questions.length - answeredCount;
  const isFlagged = flagged.includes(q.id);

  const flag = () => {
    setFlagged((f) =>
      f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id],
    );
    if (online) void toggleFlag(attemptId, q.id);
  };

  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col",
        isMock ? "bg-[#f7f7fc]" : "bg-[#f4f8ff]",
      )}
    >
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <button
            onClick={() => router.push("/learn/quizzes")}
            className="flex min-h-14 items-center gap-2 rounded-2xl px-3 text-lg font-semibold text-slate hover:bg-[#f0f3fb] hover:text-ink"
            aria-label={
              timed
                ? "Save and leave. The timer keeps going."
                : "Save and leave"
            }
          >
            <LogOut className="size-5 rotate-180" aria-hidden />{" "}
            <span className="hidden sm:inline">Save &amp; leave</span>
          </button>
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold sm:text-xl">
            {view.assessment.title}
          </h1>
          <SaveIndicator state={saveState} online={online} savedAt={savedAt} />
          {timed && (
            <div
              className={cn(
                "flex min-h-14 items-center gap-2 rounded-2xl px-4 text-2xl font-bold tabular transition-colors sm:text-3xl",
                lowTime
                  ? "bg-amber-soft text-amber-text"
                  : "bg-primary-soft text-primary",
              )}
              role="timer"
              aria-label={`Time left ${formatDuration(remaining)}`}
            >
              {formatDuration(remaining)}
            </div>
          )}
        </div>
        {siteConfig.demoMode && timed && (
          <div className="mx-auto mt-2 flex max-w-5xl justify-end">
            <button
              onClick={() => setDropped(!dropped)}
              className={cn(
                "flex min-h-10 items-center gap-2 rounded-full border border-dashed px-3 text-sm font-semibold",
                dropped
                  ? "border-coral bg-coral-soft text-[#9a3412]"
                  : "border-amber-text/40 bg-amber-soft text-amber-text",
              )}
            >
              {dropped ? (
                <Wifi className="size-4" aria-hidden />
              ) : (
                <WifiOff className="size-4" aria-hidden />
              )}
              Demo: {dropped ? "reconnect" : "simulate connection drop"}
            </button>
          </div>
        )}
      </header>

      {!online && (
        <div
          role="status"
          className="flex items-center justify-center gap-3 bg-ink px-4 py-3 text-center text-lg font-semibold text-white"
        >
          <CloudOff className="size-6 shrink-0 text-sun" aria-hidden />
          You&apos;re offline. Keep going! Your answers are kept safe and will
          save when you&apos;re back.
          {timed && " The timer is still running."}
        </div>
      )}

      <p className="sr-only" aria-live="polite" aria-atomic>
        {announce}
      </p>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-8 lg:flex-row">
        {/* Question navigator (mocks) / progress dots (quizzes) */}
        {isMock ? (
          <nav
            aria-label="Questions"
            className="order-2 lg:order-1 lg:w-56 lg:shrink-0"
          >
            <p className="mb-3 text-base font-semibold text-slate">
              {answeredCount} of {view.questions.length} answered
            </p>
            <ol className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-4">
              {view.questions.map((x, i) => {
                const a = isAnswered(answers[x.id]);
                const f = flagged.includes(x.id);
                return (
                  <li key={x.id}>
                    <button
                      onClick={() => setIndex(i)}
                      aria-current={i === index ? "step" : undefined}
                      aria-label={`Question ${i + 1}${a ? ", answered" : ", not answered"}${f ? ", marked to check later" : ""}`}
                      className={cn(
                        "relative grid size-12 place-items-center rounded-xl text-lg font-bold tabular",
                        i === index
                          ? "ring-[3px] ring-primary ring-offset-2"
                          : "",
                        a
                          ? "bg-primary text-white"
                          : "bg-white text-ink shadow-[0_2px_0_0_#e3e2f1]",
                      )}
                    >
                      {i + 1}
                      {f && (
                        <Flag
                          className="absolute -right-1 -top-1 size-4 fill-sun text-amber-text"
                          aria-hidden
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : (
          <ol
            className="order-2 flex flex-wrap justify-center gap-2 lg:hidden"
            aria-label="Progress"
          >
            {view.questions.map((x, i) => (
              <li key={x.id}>
                <button
                  onClick={() => setIndex(i)}
                  aria-label={`Question ${i + 1}`}
                  aria-current={i === index ? "step" : undefined}
                  className={cn(
                    "block h-4 rounded-full transition-all",
                    i === index
                      ? "w-10 bg-primary"
                      : isAnswered(answers[x.id])
                        ? "w-4 bg-primary/50"
                        : "w-4 bg-[#dcdbf0]",
                    flagged.includes(x.id) && "ring-2 ring-sun ring-offset-1",
                  )}
                />
              </li>
            ))}
          </ol>
        )}

        {/* Question */}
        <section
          className="order-1 flex min-w-0 flex-1 flex-col lg:order-2"
          aria-labelledby="q-prompt"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-lg font-semibold text-slate">
              Question {index + 1} of {view.questions.length}
              <span className="sr-only">
                , {q.marks} {q.marks === 1 ? "mark" : "marks"}
              </span>
            </p>
            <button
              onClick={flag}
              aria-pressed={isFlagged}
              className={cn(
                "flex min-h-14 items-center gap-2 rounded-2xl px-4 text-lg font-semibold",
                isFlagged
                  ? "bg-sun-soft text-amber-text"
                  : "text-slate hover:bg-white",
              )}
            >
              <Flag
                className={cn("size-5", isFlagged && "fill-sun")}
                aria-hidden
              />{" "}
              {isFlagged ? "Checking later" : "Check later"}
            </button>
          </div>
          <h2
            id="q-prompt"
            className="mt-3 text-3xl font-bold leading-snug sm:text-4xl"
          >
            {q.prompt}
          </h2>
          {q.type === "multiple" && (
            <p className="mt-2 text-lg font-semibold text-primary">
              Choose all the right answers.
            </p>
          )}

          <div className="mt-8">
            {q.type === "numeric" ? (
              <NumberAnswer
                key={q.id}
                value={
                  typeof answers[q.id] === "string"
                    ? (answers[q.id] as string)
                    : ""
                }
                unit={q.unit}
                onChange={(v) => setAnswer(q.id, v)}
              />
            ) : (
              <ChoiceTiles
                key={q.id}
                multiple={q.type === "multiple"}
                options={q.options}
                selected={
                  Array.isArray(answers[q.id])
                    ? (answers[q.id] as number[])
                    : []
                }
                onChange={(v) => setAnswer(q.id, v)}
              />
            )}
          </div>

          <div className="mt-auto flex items-center gap-3 pt-10">
            <KidButton
              tone="white"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              aria-label="Previous question"
            >
              <ArrowLeft className="size-6" aria-hidden />{" "}
              <span className="hidden sm:inline">Back</span>
            </KidButton>
            {index < view.questions.length - 1 ? (
              <KidButton
                className="ml-auto"
                onClick={() => setIndex((i) => i + 1)}
              >
                Next <ArrowRight className="size-6" aria-hidden />
              </KidButton>
            ) : (
              <KidButton
                tone="mint"
                className="ml-auto"
                onClick={() => setConfirming(true)}
              >
                <Check className="size-6" strokeWidth={3} aria-hidden /> Hand it
                in
              </KidButton>
            )}
          </div>
          {index < view.questions.length - 1 && (
            <button
              onClick={() => setConfirming(true)}
              className="mt-4 self-end text-lg font-semibold text-slate underline-offset-4 hover:text-ink hover:underline"
            >
              Finished? Hand it in
            </button>
          )}
        </section>
      </div>

      {/* Submit confirmation */}
      {confirming && !submitting && (
        <Overlay labelledBy="confirm-h" onClose={() => setConfirming(false)}>
          <Mascot mood="think" className="-mt-20 w-28" />
          <h2 id="confirm-h" className="mt-2 text-3xl font-bold">
            Ready to hand it in?
          </h2>
          <p className="mt-2 text-lg text-slate">
            {unanswered > 0
              ? `You have ${unanswered} question${unanswered === 1 ? "" : "s"} without an answer.`
              : "You've answered every question."}
            {flagged.length > 0 && ` ${flagged.length} marked to check later.`}
          </p>
          {!online && (
            <p className="mt-2 text-lg font-semibold text-amber-text">
              You&apos;re offline. We&apos;ll hand it in as soon as you
              reconnect.
            </p>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <KidButton
              tone="white"
              className="flex-1"
              onClick={() => setConfirming(false)}
            >
              Keep checking
            </KidButton>
            <KidButton
              tone="mint"
              className="flex-1"
              disabled={!online}
              onClick={() => void doSubmit(false)}
            >
              Hand it in
            </KidButton>
          </div>
        </Overlay>
      )}

      {(submitting || timeUpOffline) && (
        <Overlay labelledBy="submit-h">
          <Mascot mood="wave" className="-mt-20 w-28" />
          <h2 id="submit-h" className="mt-2 text-3xl font-bold">
            {timeUpOffline && !submitting
              ? "Time's up!"
              : remaining <= 0 && timed
                ? "Time's up! Marking…"
                : "Marking your answers…"}
          </h2>
          <p className="mt-2 text-lg text-slate">
            {timeUpOffline && !submitting
              ? "Your answers are kept safe. Reconnect to the internet and they'll be handed in straight away."
              : "This only takes a moment."}
          </p>
          {submitting && (
            <Loader2
              className="mx-auto mt-4 size-8 animate-spin text-primary"
              aria-hidden
            />
          )}
        </Overlay>
      )}
    </div>
  );
}

function SaveIndicator({
  state,
  online,
  savedAt,
}: {
  state: string;
  online: boolean;
  savedAt?: number;
}) {
  if (!online || state === "queued")
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1.5 text-sm font-bold text-amber-text">
        <CloudOff className="size-4" aria-hidden />{" "}
        <span className="hidden sm:inline">Kept on this device</span>
        <span className="sm:hidden">Kept</span>
      </span>
    );
  if (state === "saving")
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-[#f0f3fb] px-3 py-1.5 text-sm font-bold text-slate">
        <Loader2 className="size-4 animate-spin" aria-hidden /> Saving
      </span>
    );
  if (state === "saved")
    return (
      <span
        className="flex items-center gap-1.5 rounded-full bg-mint-soft px-3 py-1.5 text-sm font-bold text-mint-text"
        title={
          savedAt ? new Date(savedAt).toLocaleTimeString("en-GB") : undefined
        }
      >
        <Check className="size-4" strokeWidth={3} aria-hidden /> Saved
      </span>
    );
  return null;
}

function ChoiceTiles({
  options,
  selected,
  multiple,
  onChange,
}: {
  options: string[];
  selected: number[];
  multiple: boolean;
  onChange: (v: number[]) => void;
}) {
  const letters = "ABCDEFGH";
  return (
    <div
      role={multiple ? "group" : "radiogroup"}
      aria-labelledby="q-prompt"
      className="grid gap-4 sm:grid-cols-2"
    >
      {options.map((opt, i) => {
        const on = selected.includes(i);
        const c = TILE_COLOURS[i % TILE_COLOURS.length];
        return (
          <button
            key={i}
            role={multiple ? "checkbox" : "radio"}
            aria-checked={on}
            onClick={() =>
              onChange(
                multiple
                  ? on
                    ? selected.filter((x) => x !== i)
                    : [...selected, i].sort()
                  : [i],
              )
            }
            onKeyDown={(e) => {
              if (multiple) return;
              const n = options.length;
              if (e.key === "ArrowDown" || e.key === "ArrowRight") {
                e.preventDefault();
                onChange([(i + 1) % n]);
                (
                  e.currentTarget.parentElement?.children[(i + 1) % n] as
                    HTMLElement | undefined
                )?.focus();
              } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
                e.preventDefault();
                onChange([(i - 1 + n) % n]);
                (
                  e.currentTarget.parentElement?.children[(i - 1 + n) % n] as
                    HTMLElement | undefined
                )?.focus();
              }
            }}
            tabIndex={
              multiple || on || (selected.length === 0 && i === 0) ? 0 : -1
            }
            className={cn(
              "flex min-h-20 items-center gap-4 px-5 py-4 text-left text-2xl font-bold transition-all",
              TILE_SHAPES[i % TILE_SHAPES.length],
              on
                ? cn(c.on, "scale-[1.02] shadow-[0_6px_0_0_rgb(22_22_63/0.18)]")
                : cn(
                    c.idle,
                    "text-ink shadow-[0_4px_0_0_rgb(22_22_63/0.06)] hover:-translate-y-0.5",
                  ),
            )}
          >
            <span
              className={cn(
                "grid size-11 shrink-0 place-items-center text-xl",
                multiple ? "rounded-xl" : "rounded-full",
                on ? "bg-white text-ink" : "bg-white/80 text-slate",
              )}
              aria-hidden
            >
              {on ? <Check className="size-6" strokeWidth={3} /> : letters[i]}
            </span>
            <span className="min-w-0">{opt}</span>
          </button>
        );
      })}
    </div>
  );
}

function NumberAnswer({
  value,
  unit,
  onChange,
}: {
  value: string;
  unit?: string;
  onChange: (v: string) => void;
}) {
  const press = (k: string) => {
    if (k === "del") return onChange(value.slice(0, -1));
    if (k === "." && value.includes(".")) return;
    if (k === "-")
      return onChange(value.startsWith("-") ? value.slice(1) : "-" + value);
    if (value.replace(/[-.]/g, "").length >= 9) return;
    onChange(value + k);
  };
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start sm:gap-10">
      <div className="flex w-full max-w-xs flex-col gap-2">
        <label
          htmlFor="numeric-answer"
          className="text-lg font-semibold text-slate"
        >
          Your answer
        </label>
        <div className="flex items-center gap-3">
          {unit === "£" && <span className="text-3xl font-bold">£</span>}
          <input
            id="numeric-answer"
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(e) =>
              onChange(e.target.value.replace(/[^0-9.,\-\s]/g, ""))
            }
            className="h-20 w-full rounded-3xl border-[3px] border-[#dcdbf0] bg-white px-5 text-center text-4xl font-bold tabular text-ink focus-visible:border-primary"
          />
          {unit && unit !== "£" && (
            <span className="text-2xl font-bold text-slate">{unit}</span>
          )}
        </div>
      </div>
      <div
        className="grid grid-cols-3 gap-3"
        role="group"
        aria-label="Number pad"
      >
        {["7", "8", "9", "4", "5", "6", "1", "2", "3", ".", "0", "del"].map(
          (k) => (
            <button
              key={k}
              onClick={() => press(k)}
              aria-label={
                k === "del" ? "Delete" : k === "." ? "Decimal point" : k
              }
              className="grid size-16 place-items-center rounded-2xl bg-white text-2xl font-bold text-ink shadow-[0_4px_0_0_#dcdbf0] active:translate-y-1 active:shadow-none sm:size-[4.5rem]"
            >
              {k === "del" ? <Delete className="size-6" aria-hidden /> : k}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

function Overlay({
  children,
  labelledBy,
  onClose,
}: {
  children: React.ReactNode;
  labelledBy: string;
  onClose?: () => void;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    ref.current?.focus();
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-ink/45 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-[2.5rem] bg-white px-7 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 text-center font-kid sm:rounded-[2.5rem] [&>svg:first-child]:mx-auto"
      >
        {children}
      </div>
    </div>
  );
}
