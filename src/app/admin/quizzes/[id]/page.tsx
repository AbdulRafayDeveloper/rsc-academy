"use client";
import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Info, Minus, Plus, Rocket, Save, Search, Timer } from "lucide-react";
import { Button, EmptyState, ErrorState, Field, Input, NativeSelect, PageHeader, PageSkeleton, SectionTitle, Switch, Textarea } from "@/components/ui";
import { Breadcrumbs, ChildQuestionPreview, DIFFICULTY_LABEL, StatusBadge, TYPE_LABEL, yearLabel } from "@/components/content/common";
import { useService, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { assessmentInputSchema, getAssessment, latestVersion, publishContent, saveAssessment, type AssessmentInput } from "@/lib/services/content-workflow";
import { cn } from "@/lib/utils";
import type { RevealRule } from "@/types";

export default function BuilderPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const { data, error, loading, reload } = useService(() => (isNew ? Promise.resolve(null) : getAssessment(id)), [id]);
  if (loading) return <PageSkeleton rows={8} />;
  if (error) return error.message.includes("not found") ? <EmptyState title="Not found" /> : <ErrorState error={error} onRetry={reload} />;
  return <Builder key={data ? `${data.assessment.id}-${data.assessment.currentVersion}-${data.assessment.status}` : "new"} data={data ?? null} />;
}

type Settings = AssessmentInput["settings"];

function Builder({ data }: { data: Awaited<ReturnType<typeof getAssessment>> | null }) {
  const router = useRouter();
  const session = useSession();
  const db = useDemoStore((s) => s.db);
  const me = session.kind === "staff" ? db.staff.find((u) => u.id === session.staffId) : undefined;
  const isAuthor = !!me;
  const a = data?.assessment;

  const [title, setTitle] = React.useState(a?.title ?? "");
  const [description, setDescription] = React.useState(a?.description ?? "");
  const [kind, setKind] = React.useState<AssessmentInput["kind"]>(a?.kind ?? "quiz");
  const [year, setYear] = React.useState<string>(a ? String(a.yearGroup) : "5");
  const [picked, setPicked] = React.useState<string[]>(data?.current.questionRefs.map((r) => r.questionId) ?? []);
  const [settings, setSettings] = React.useState<Settings>(
    data?.current.settings ?? { attemptLimit: 3, passMarkPct: 60, reveal: "after_submit", randomise: false, partialCredit: true },
  );
  const [timed, setTimed] = React.useState(!!data?.current.settings.timeLimitMin);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string>();

  // bank filters
  const [fq, setFq] = React.useState("");
  const [fTopic, setFTopic] = React.useState("");
  const [fType, setFType] = React.useState("");
  const [fDiff, setFDiff] = React.useState("");

  const readOnly = !isAuthor;
  const live = a?.status === "published";
  const courseId = year === "11plus" ? "c-11plus" : `c-y${year}`;
  const topics = db.topics.filter((t) => t.courseId === courseId);
  const bank = db.questions.filter(
    (q) =>
      String(q.yearGroup) === year &&
      q.publishedVersion !== undefined &&
      (!fTopic || q.topicId === fTopic) &&
      (!fType || q.type === fType) &&
      (!fDiff || String(q.difficulty) === fDiff) &&
      (!fq || q.id.toLowerCase().includes(fq.toLowerCase()) || latestVersion(q).prompt.toLowerCase().includes(fq.toLowerCase())),
  );
  const pickedQs = picked.map((id) => db.questions.find((q) => q.id === id)).filter((q): q is NonNullable<typeof q> => !!q);
  const totalMarks = pickedQs.reduce((n, q) => n + q.marks, 0);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const move = (i: number, d: number) =>
    setPicked((p) => {
      const n = [...p];
      const j = i + d;
      if (j < 0 || j >= n.length) return p;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const setS = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v }));

  const input = (): AssessmentInput => ({
    title,
    description,
    kind,
    yearGroup: year as AssessmentInput["yearGroup"],
    topicIds: [],
    questionIds: picked,
    settings: { ...settings, timeLimitMin: timed ? (settings.timeLimitMin ?? 20) : undefined },
  });

  const save = async (publish: boolean) => {
    const r = assessmentInputSchema.safeParse(input());
    if (!r.success) {
      setErr(r.error.issues[0]?.message);
      toast.error(r.error.issues[0]?.message ?? "Please fix the form");
      return;
    }
    setErr(undefined);
    setBusy(publish ? "publish" : "save");
    try {
      const id = await saveAssessment(a?.id ?? null, input());
      if (publish) {
        await publishContent("assessment", id);
        toast.success("Published", { description: "Children with access can take it now." });
      } else toast.success(live ? "Changes saved and live" : "Saved as draft");
      if (!a) router.replace(`/admin/quizzes/${id}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Breadcrumbs items={[{ href: "/admin", label: "Admin" }, { href: "/admin/quizzes", label: "Quizzes & Mocks" }, { label: a?.title ?? "New" }]} />
      <PageHeader
        title={a ? a.title : "New quiz or mock"}
        description={
          a ? (
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={a.status} /> {live ? "Children can take it" : "Not live yet"}
            </span>
          ) : (
            "Only published questions can be added, so children never see unchecked content."
          )
        }
      />
      {live && isAuthor && (
        <p className="mb-6 flex gap-2 border-l-4 border-primary bg-primary-soft/60 px-4 py-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          This is live. Saved changes go live straight away; attempts children already took keep their original questions and marks.
        </p>
      )}

      <div className="grid gap-10 2xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-10">
          {/* Details & settings */}
          <fieldset disabled={readOnly} className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <SectionTitle>Details</SectionTitle>
              <Field id="b-title" label="Title">
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field id="b-desc" label="Description (shown to children)">
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field id="b-kind" label="Kind">
                  <NativeSelect value={kind} onChange={(e) => setKind(e.target.value as AssessmentInput["kind"])}>
                    <option value="quiz">Topic quiz</option>
                    <option value="diagnostic">Diagnostic</option>
                    <option value="mock">Timed 11+ mock</option>
                  </NativeSelect>
                </Field>
                <Field id="b-year" label="Year group">
                  <NativeSelect
                    value={year}
                    onChange={(e) => {
                      setYear(e.target.value);
                      setFTopic("");
                    }}
                  >
                    {["3", "4", "5", "11plus"].map((y) => (
                      <option key={y} value={y}>
                        {yearLabel(y)}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              </div>
            </div>
            <div className="flex flex-col gap-4">
              <SectionTitle>Rules</SectionTitle>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="b-timed" className="text-sm font-semibold text-ink">
                  Timed
                </label>
                <Switch id="b-timed" checked={timed} onCheckedChange={setTimed} label="Timed" disabled={readOnly} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field id="b-time" label="Time limit (min)">
                  <Input type="number" min={1} max={180} disabled={!timed} value={timed ? String(settings.timeLimitMin ?? 20) : ""} onChange={(e) => setS("timeLimitMin", Number(e.target.value) || 1)} />
                </Field>
                <Field id="b-attempts" label="Attempt limit">
                  <Input type="number" min={1} max={99} value={String(settings.attemptLimit)} onChange={(e) => setS("attemptLimit", Number(e.target.value) || 1)} />
                </Field>
                <Field id="b-pass" label="Pass mark %">
                  <Input type="number" min={0} max={100} value={String(settings.passMarkPct)} onChange={(e) => setS("passMarkPct", Math.min(100, Number(e.target.value) || 0))} />
                </Field>
              </div>
              <Field id="b-reveal" label="Show answers and explanations">
                <NativeSelect value={settings.reveal} onChange={(e) => setS("reveal", e.target.value as RevealRule)}>
                  <option value="after_submit">After each submit</option>
                  <option value="after_final_attempt">Only after the final attempt</option>
                  <option value="never">Never (score and topic breakdown only)</option>
                </NativeSelect>
              </Field>
              <div className="flex flex-col gap-3 text-sm">
                <label className="flex items-center justify-between gap-3">
                  <span>
                    <span className="font-semibold text-ink">Randomise question order</span>
                    <span className="block text-xs text-slate">Each attempt gets a fresh order.</span>
                  </span>
                  <Switch checked={settings.randomise} onCheckedChange={(v) => setS("randomise", v)} label="Randomise order" disabled={readOnly} />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span>
                    <span className="font-semibold text-ink">Partial credit</span>
                    <span className="block text-xs text-slate">Multiple-choice: marks for each right pick, minus wrong picks, never below zero.</span>
                  </span>
                  <Switch checked={settings.partialCredit} onCheckedChange={(v) => setS("partialCredit", v)} label="Partial credit" disabled={readOnly} />
                </label>
              </div>
            </div>
          </fieldset>

          {/* Picker */}
          <div className="grid gap-8 lg:grid-cols-2">
            <section aria-labelledby="bank-h" className="min-w-0">
              <SectionTitle>
                <span id="bank-h">Question bank ({bank.length})</span>
              </SectionTitle>
              <div className="mb-3 grid grid-cols-2 gap-2">
                <label className="relative col-span-2">
                  <span className="sr-only">Search bank</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
                  <Input value={fq} onChange={(e) => setFq(e.target.value)} placeholder="Search" className="h-9 pl-9 text-sm" />
                </label>
                <NativeSelect aria-label="Topic" value={fTopic} onChange={(e) => setFTopic(e.target.value)} className="col-span-2 h-9 text-sm">
                  <option value="">All topics</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </NativeSelect>
                <NativeSelect aria-label="Type" value={fType} onChange={(e) => setFType(e.target.value)} className="h-9 text-sm">
                  <option value="">All types</option>
                  <option value="single">Single choice</option>
                  <option value="multiple">Multiple choice</option>
                  <option value="numeric">Number answer</option>
                </NativeSelect>
                <NativeSelect aria-label="Difficulty" value={fDiff} onChange={(e) => setFDiff(e.target.value)} className="h-9 text-sm">
                  <option value="">Any difficulty</option>
                  <option value="1">Easy</option>
                  <option value="2">Medium</option>
                  <option value="3">Hard</option>
                </NativeSelect>
              </div>
              <ul className="max-h-[28rem] divide-y divide-line overflow-y-auto border-y border-line">
                {bank.length === 0 && <li className="py-6 text-center text-sm text-slate">No published questions match.</li>}
                {bank.map((q) => {
                  const on = picked.includes(q.id);
                  return (
                    <li key={q.id} className="flex items-start gap-2 py-2.5">
                      <div className="min-w-0 flex-1 text-sm">
                        <div className="line-clamp-2 text-ink">{latestVersion(q).prompt}</div>
                        <div className="text-xs text-slate">
                          {q.id} · {TYPE_LABEL[q.type]} · {DIFFICULTY_LABEL[q.difficulty]} · {q.marks} mark{q.marks === 1 ? "" : "s"}
                        </div>
                      </div>
                      <Button size="sm" variant={on ? "secondary" : "outline"} disabled={readOnly} onClick={() => toggle(q.id)} aria-pressed={on} aria-label={`${on ? "Remove" : "Add"} ${q.id}`}>
                        {on ? <Minus className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
                        {on ? "Added" : "Add"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section aria-labelledby="sel-h" className="min-w-0">
              <SectionTitle>
                <span id="sel-h">
                  In this {kind === "mock" ? "mock" : "quiz"} ({picked.length} · {totalMarks} marks)
                </span>
              </SectionTitle>
              {err && (
                <p role="alert" className="mb-2 text-sm font-medium text-danger">
                  {err}
                </p>
              )}
              {pickedQs.length === 0 ? (
                <p className="py-6 text-sm text-slate">Add questions from the bank.</p>
              ) : (
                <ol className="divide-y divide-line border-y border-line">
                  {pickedQs.map((q, i) => (
                    <li key={q.id} className="flex items-center gap-2 py-2 text-sm">
                      <span className="w-6 text-right font-semibold text-slate tabular">{i + 1}.</span>
                      <span className="min-w-0 flex-1 truncate text-ink">{latestVersion(q).prompt}</span>
                      {!readOnly && (
                        <span className="flex">
                          <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${q.id} up`} className="rounded p-1.5 hover:bg-lavender disabled:opacity-30">
                            <ArrowUp className="size-3.5" />
                          </button>
                          <button onClick={() => move(i, 1)} disabled={i === pickedQs.length - 1} aria-label={`Move ${q.id} down`} className="rounded p-1.5 hover:bg-lavender disabled:opacity-30">
                            <ArrowDown className="size-3.5" />
                          </button>
                          <button onClick={() => toggle(q.id)} aria-label={`Remove ${q.id}`} className="rounded p-1.5 text-danger hover:bg-danger-soft">
                            <Minus className="size-3.5" />
                          </button>
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          {!readOnly && (
            <div className="sticky bottom-0 -mx-4 flex flex-wrap gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
              {live ? (
                <Button onClick={() => save(false)} loading={busy === "save"}>
                  <Save className="size-4" aria-hidden /> Save changes
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => save(false)} loading={busy === "save"}>
                    <Save className="size-4" aria-hidden /> Save draft
                  </Button>
                  <Button onClick={() => save(true)} loading={busy === "publish"}>
                    <Rocket className="size-4" aria-hidden /> Save &amp; publish
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        <aside className="2xl:sticky 2xl:top-24 2xl:self-start">
          <ChildPreview title={title} kind={kind} settings={settings} timed={timed} qs={pickedQs} />
        </aside>
      </div>
    </>
  );
}

function ChildPreview({
  title,
  kind,
  settings,
  timed,
  qs,
}: {
  title: string;
  kind: string;
  settings: Settings;
  timed: boolean;
  qs: ReturnType<typeof useDemoStore.getState>["db"]["questions"];
}) {
  const [i, setI] = React.useState(0);
  const idx = Math.min(i, Math.max(0, qs.length - 1));
  const q = qs[idx];
  return (
    <section aria-label="Preview as a child would see it">
      <SectionTitle>Child preview</SectionTitle>
      <div className="rounded-[var(--radius-blob)] bg-sky-soft/60 p-4 font-kid">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="truncate text-lg font-bold text-ink">{title || (kind === "mock" ? "Mock exam" : "Quiz")}</span>
          {timed && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1 text-sm font-bold tabular text-ink">
              <Timer className="size-4" aria-hidden /> {String(settings.timeLimitMin ?? 20).padStart(2, "0")}:00
            </span>
          )}
        </div>
        {q ? (
          <>
            <div className="mb-3 flex flex-wrap gap-1.5" aria-hidden>
              {qs.map((_, j) => (
                <span key={j} className={cn("size-2.5 rounded-full", j === idx ? "bg-primary" : "bg-white")} />
              ))}
            </div>
            <ChildQuestionPreview key={q.id} type={q.type} version={latestVersion(q)} className="bg-white" />
            <div className="mt-3 flex items-center justify-between">
              <Button size="sm" variant="ghost" onClick={() => setI(idx - 1)} disabled={idx === 0}>
                <ChevronLeft className="size-4" aria-hidden /> Back
              </Button>
              <span className="text-sm text-slate tabular">
                {idx + 1} / {qs.length}
              </span>
              <Button size="sm" variant="ghost" onClick={() => setI(idx + 1)} disabled={idx >= qs.length - 1}>
                Next <ChevronRight className="size-4" aria-hidden />
              </Button>
            </div>
          </>
        ) : (
          <p className="py-10 text-center text-slate">Add questions to see the preview.</p>
        )}
        <p className="mt-3 border-t border-white pt-3 text-xs text-slate">
          {settings.attemptLimit >= 99 ? "Unlimited attempts" : `${settings.attemptLimit} attempt${settings.attemptLimit === 1 ? "" : "s"}`} · pass mark {settings.passMarkPct}% ·{" "}
          {settings.reveal === "never" ? "answers not shown" : settings.reveal === "after_submit" ? "answers shown after submitting" : "answers shown after the last attempt"}
          {settings.randomise ? " · shuffled" : ""}
        </p>
      </div>
    </section>
  );
}
