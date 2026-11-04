"use client";
import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, ChevronDown, Lock, PencilLine } from "lucide-react";
import { Avatar, DrawnArrow } from "@/components/brand";
import { Badge, EmptyState, ErrorState, Figure, FigureRow, PageSkeleton, Progress, SectionTitle, Skeleton, TopicStatus } from "@/components/ui";
import { useService } from "@/lib/hooks";
import { getChildProgress, type TopicScore } from "@/lib/services/progress";
import { cn, formatDate, formatGBP } from "@/lib/utils";

const TrendChart = dynamic(() => import("@/components/parent/trend-chart"), { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> });

function band(p: number) {
  return p >= 80 ? "mint" : p >= 60 ? "sky" : "amber";
}

export default function ChildProgressPage() {
  const { childId } = useParams<{ childId: string }>();
  const { data, error, loading, reload } = useService(() => getChildProgress(childId), [childId]);
  const [open, setOpen] = React.useState<string>();
  if (loading) return <PageSkeleton rows={6} />;
  if (error || !data) return <ErrorState error={error ?? "Not found"} onRetry={reload} />;
  const p = data;
  const avg = p.attempts.length ? Math.round(p.attempts.slice(0, 5).reduce((s, a) => s + (a.scorePct ?? 0), 0) / Math.min(5, p.attempts.length)) : undefined;
  const byCourse = p.topicScores.reduce<Record<string, TopicScore[]>>((acc, t) => {
    (acc[t.courseTitle] ??= []).push(t);
    return acc;
  }, {});
  const lastMock = p.mockTrend[p.mockTrend.length - 1];
  const prevMock = p.mockTrend[p.mockTrend.length - 2];

  return (
    <div>
      <Link href="/parent/progress" className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> All children
      </Link>
      <header className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar id={p.child.avatarId} size={88} ring />
        <div>
          <h1 className="font-display text-4xl font-bold text-ink sm:text-5xl">{p.child.nickname}&apos;s progress</h1>
          <p className="mt-1 text-slate">
            Year {p.child.yearGroup}
            {p.child.goal ? ` · ${p.child.goal}` : ""}
          </p>
        </div>
      </header>

      <FigureRow className="mb-12 border-y border-line py-6">
        <Figure label="Latest score" value={p.latest ? `${p.latest.scorePct}%` : "—"} hint={p.latest ? p.latest.assessment.title : "No tests yet"} />
        <Figure label="Recent average" value={avg !== undefined ? `${avg}%` : "—"} hint="Last 5 tests" />
        <Figure label="Lessons done" value={p.lessonsCompleted} hint={`${p.lessonsStarted} started`} />
        <Figure label="Weak topics" value={p.weakTopics.length} tone={p.weakTopics.length ? "warn" : "good"} hint={p.weakTopics.length ? "Revision assigned" : "All on track"} />
      </FigureRow>

      {/* Next steps / revision */}
      <section aria-labelledby="next-h" className="mb-14 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          <h2 id="next-h" className="font-display text-2xl font-bold text-ink">
            Next step
          </h2>
          <p className="mt-2 font-display text-3xl font-bold text-primary">{p.nextStep.label}</p>
          <p className="mt-1 text-slate">{p.nextStep.detail}</p>
          {lastMock && prevMock && (
            <p className="mt-4 text-ink">
              Mock scores went from <strong>{prevMock.pct}%</strong> to <strong>{lastMock.pct}%</strong>
              {lastMock.pct >= prevMock.pct ? ", heading the right way." : ". A dip is normal; the revision below targets the gaps."}
            </p>
          )}
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Revision we&apos;ve set</h2>
          <p className="text-sm text-slate">When a topic scores under 60%, a revision lesson and quiz are added to &quot;Revision for Me&quot;.</p>
          {p.recommendations.length === 0 ? (
            <p className="mt-4 text-slate">Nothing needed right now.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {p.recommendations.map((r) => (
                <li key={r.id} className="py-4">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    {r.topic.title}
                    {r.completedAt ? <Badge tone="success">Done</Badge> : <Badge tone="warning">To do</Badge>}
                  </p>
                  <p className="text-xs text-slate">
                    Set {formatDate(r.createdAt)}
                    {r.fromAssessment ? ` after ${r.fromAssessment}` : ""}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {r.items.map((i) => (
                      <li key={i.id} className="flex flex-wrap items-center gap-2 text-sm">
                        {i.kind === "lesson" ? <BookOpen className="size-4 text-slate" aria-hidden /> : <PencilLine className="size-4 text-slate" aria-hidden />}
                        <span className={cn(i.entitled ? "text-ink" : "text-slate")}>{i.title}</span>
                        {!i.entitled && (
                          <span className="flex items-center gap-1 text-amber-text">
                            <Lock className="size-3.5" aria-hidden /> Not unlocked
                            {i.unlockWith && (
                              <Link href={`/checkout/${i.unlockWith.id}`} className="font-semibold text-primary underline">
                                Unlock with {i.unlockWith.title} ({formatGBP(i.unlockWith.pricePence)})
                              </Link>
                            )}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Mock trend */}
      <section aria-labelledby="trend-h" className="mb-14">
        <div className="flex items-end gap-3">
          <h2 id="trend-h" className="font-display text-2xl font-bold text-ink">
            Mock and diagnostic history
          </h2>
          <span className="hidden items-center gap-1 pb-1 text-sm italic text-slate sm:flex">
            <DrawnArrow className="w-10 rotate-180" color="var(--coral)" /> dashed line = 60% target
          </span>
        </div>
        {p.mockTrend.length < 2 ? (
          <p className="mt-4 text-slate">The trend appears after two mocks or diagnostics.</p>
        ) : (
          <div className="mt-4">
            <TrendChart points={p.mockTrend} />
          </div>
        )}
      </section>

      {/* Topic heatmap */}
      <section aria-labelledby="topics-h" className="mb-14">
        <h2 id="topics-h" className="font-display text-2xl font-bold text-ink">
          Scores by topic
        </h2>
        <p className="mt-1 flex flex-wrap gap-3 text-sm text-slate">
          <TopicStatus pct={90} /> 80% or more <TopicStatus pct={70} /> 60 to 79% <TopicStatus pct={30} /> under 60%
        </p>
        {p.topicScores.length === 0 ? (
          <EmptyState title="No scores yet" body={`Topic scores appear after ${p.child.nickname} finishes a quiz or test.`} />
        ) : (
          Object.entries(byCourse).map(([course, topics]) => (
            <div key={course} className="mt-6">
              <SectionTitle>{course}</SectionTitle>
              <ul className="divide-y divide-line">
                {topics.map((t) => (
                  <li key={t.topic.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_3.5rem_9rem]">
                    <span className="font-medium text-ink">{t.topic.title}</span>
                    <Progress value={t.pct} tone={band(t.pct)} label={`${t.topic.title} ${t.pct}%`} className="order-3 col-span-2 sm:order-none sm:col-span-1" />
                    <span className="text-right font-display font-bold tabular">{t.pct}%</span>
                    <span className="hidden sm:block">
                      <TopicStatus pct={t.pct} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      {/* Course completion */}
      <section className="mb-14">
        <SectionTitle>Lessons completed</SectionTitle>
        <ul className="divide-y divide-line">
          {p.courseProgress
            .filter((c) => c.entitled || c.done > 0)
            .map((c) => (
              <li key={c.courseId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_6rem]">
                <span className="font-medium text-ink">{c.title}</span>
                <Progress value={c.total ? (c.done / c.total) * 100 : 0} tone="primary" label={`${c.title} lessons`} className="hidden sm:block" />
                <span className="text-right text-sm text-slate tabular">
                  {c.done} / {c.total}
                </span>
              </li>
            ))}
        </ul>
      </section>

      {/* Attempts */}
      <section>
        <SectionTitle>All tests</SectionTitle>
        {p.attempts.length === 0 ? (
          <p className="py-4 text-slate">No tests yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {p.attempts.map((a) => (
              <li key={a.id}>
                <button className="flex w-full flex-wrap items-center gap-3 py-3 text-left" aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? undefined : a.id)}>
                  <span className="flex-1 font-medium text-ink">{a.assessment.title}</span>
                  <Badge tone={a.assessment.kind === "mock" ? "primary" : a.assessment.kind === "diagnostic" ? "info" : "neutral"}>{a.assessment.kind}</Badge>
                  <span className="text-sm text-slate tabular">{formatDate(a.submittedAt)}</span>
                  <span className="w-14 text-right font-display text-lg font-bold tabular">{a.scorePct}%</span>
                  <ChevronDown className={cn("size-4 text-slate transition-transform", open === a.id && "rotate-180")} aria-hidden />
                </button>
                {open === a.id && (
                  <div className="mb-4 bg-white px-4 py-3 ring-1 ring-line sm:rounded-xl">
                    <p className="text-xs text-slate">
                      {a.marksAwarded} of {a.marksTotal} marks · answer key version {Object.values(a.answerKeyVersions).every((v) => v === 1) ? "v1" : "mixed"} ·{" "}
                      {a.status === "auto_submitted" ? "auto-submitted when time ran out" : "submitted"}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {(a.topicBreakdown ?? []).map((t) => (
                        <li key={t.topicId} className="flex items-center gap-3 text-sm">
                          <span className="flex-1 text-ink">{p.topicScores.find((x) => x.topic.id === t.topicId)?.topic.title ?? t.topicId}</span>
                          <span className="tabular">
                            {t.awarded}/{t.max}
                          </span>
                          <TopicStatus pct={t.pct} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
