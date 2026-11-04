"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Eye, History, Info, Plus, Save, Send, Trash2, Undo2 } from "lucide-react";
import {
  Button,
  ConfirmDialog,
  ErrorState,
  Field,
  Input,
  NativeSelect,
  PageHeader,
  PageSkeleton,
  SectionTitle,
  Switch,
  Textarea,
} from "@/components/ui";
import { Breadcrumbs, ChildQuestionPreview, StatusBadge, yearLabel } from "@/components/studio/common";
import { useService, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import {
  createQuestion,
  deleteDraftQuestion,
  getQuestion,
  questionInputSchema,
  submitForReview,
  updateQuestion,
  withdrawFromReview,
  type QuestionInput,
} from "@/lib/services/content-workflow";
import { getQuestionVersions } from "@/lib/services/versions";
import { can } from "@/lib/permissions";
import { cn, formatDateTime } from "@/lib/utils";
import type { QuestionType } from "@/types";

type Errors = Partial<Record<keyof QuestionInput, string>>;

const EMPTY: QuestionInput = {
  yearGroup: "5",
  topicId: "",
  type: "single",
  difficulty: 2,
  marks: 1,
  prompt: "",
  options: ["", "", "", ""],
  correct: [],
  numericAnswer: "",
  tolerance: "0",
  unit: "",
  explanation: "",
  changeNote: "",
};

export default function QuestionEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const { data, error, loading, reload } = useService(() => (isNew ? Promise.resolve(null) : getQuestion(id)), [id]);
  if (loading) return <PageSkeleton rows={6} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return <Editor key={data ? `${data.question.id}-${data.question.currentVersion}-${data.question.status}` : "new"} data={data ?? null} />;
}

function Editor({ data }: { data: Awaited<ReturnType<typeof getQuestion>> | null }) {
  const router = useRouter();
  const session = useSession();
  const staff = useDemoStore((s) => s.db.staff);
  const topics = useDemoStore((s) => s.db.topics);
  const me = session.kind === "staff" ? staff.find((u) => u.id === session.staffId) : undefined;
  const isAuthor = !!me && can(me.roles, "studio.author");

  const q = data?.question;
  const initial: QuestionInput = q
    ? {
        yearGroup: String(q.yearGroup) as QuestionInput["yearGroup"],
        topicId: q.topicId,
        type: q.type,
        difficulty: q.difficulty,
        marks: q.marks,
        prompt: data.latest.prompt,
        options: q.type === "numeric" ? ["", "", "", ""] : [...data.latest.options],
        correct: [...data.latest.correct],
        numericAnswer: data.latest.numericAnswer !== undefined ? String(data.latest.numericAnswer) : "",
        tolerance: String(data.latest.tolerance ?? 0),
        unit: data.latest.unit ?? "",
        explanation: data.latest.explanation,
        changeNote: "",
      }
    : EMPTY;

  const [v, setV] = React.useState<QuestionInput>(initial);
  const [errors, setErrors] = React.useState<Errors>({});
  const [busy, setBusy] = React.useState<"save" | "submit" | "withdraw" | "delete" | null>(null);
  const [showAnswer, setShowAnswer] = React.useState(true);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);

  const inReview = q?.status === "in_review";
  const readOnly = !isAuthor || inReview;
  const editingPublished = !!q && q.publishedVersion !== undefined && q.currentVersion === q.publishedVersion;
  const pendingOverLive = !!q && q.publishedVersion !== undefined && q.currentVersion !== q.publishedVersion;

  const set = <K extends keyof QuestionInput>(k: K, val: QuestionInput[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setDirty(true);
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const courseFor = (y: string) => (y === "11plus" ? "c-11plus" : `c-y${y}`);
  const topicChoices = topics.filter((t) => t.courseId === courseFor(String(v.yearGroup)));

  const validate = (): boolean => {
    const r = questionInputSchema.safeParse(v);
    if (r.success) {
      setErrors({});
      return true;
    }
    const e: Errors = {};
    for (const iss of r.error.issues) {
      const k = iss.path[0] as keyof QuestionInput;
      if (k && !e[k]) e[k] = iss.message;
    }
    setErrors(e);
    toast.error("Please fix the highlighted fields", { description: Object.values(e)[0] });
    const first = Object.keys(e)[0];
    document.getElementById(`f-${first}`)?.focus();
    return false;
  };

  const save = async (andSubmit: boolean) => {
    if (!validate()) return;
    setBusy(andSubmit ? "submit" : "save");
    try {
      let qid = q?.id;
      if (!qid) {
        qid = await createQuestion(v);
      } else if (dirty || q?.status === "rejected") {
        const r = await updateQuestion(qid, v);
        if (r.newVersion) toast.info(`Version v${r.version} created`, { description: `Children keep seeing v${q?.publishedVersion} until v${r.version} is approved.` });
      }
      if (andSubmit) {
        await submitForReview("question", qid);
        toast.success("Sent for review", { description: "An Academic Approver will check it before it goes live." });
      } else toast.success("Draft saved");
      setDirty(false);
      if (!q) router.replace(`/studio/questions/${qid}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const changeType = (t: QuestionType) => {
    set("type", t);
    if (t === "single" && v.correct.length > 1) set("correct", v.correct.slice(0, 1));
    if (t === "multiple" && Number(v.marks) < 2) set("marks", 2);
  };

  const toggleCorrect = (i: number) => {
    if (v.type === "single") set("correct", [i]);
    else set("correct", v.correct.includes(i) ? v.correct.filter((x) => x !== i) : [...v.correct, i].sort());
  };

  const removeOption = (i: number) => {
    set(
      "options",
      v.options.filter((_, j) => j !== i),
    );
    set(
      "correct",
      v.correct.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)),
    );
  };

  const lastComment = data?.review?.comments[data.review.comments.length - 1];
  const authorName = staff.find((s) => s.id === q?.authorId)?.name;

  return (
    <>
      <Breadcrumbs items={[{ href: "/studio", label: "Studio" }, { href: "/studio/questions", label: "Question Bank" }, { label: q ? q.id : "New question" }]} />
      <PageHeader
        title={q ? `Question ${q.id}` : "New question"}
        description={
          q ? (
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={q.status} /> v{q.currentVersion}
              {q.publishedVersion ? ` · live version v${q.publishedVersion}` : " · not live yet"} · author {authorName}
            </span>
          ) : (
            "All fields are required unless marked optional. New questions start as drafts."
          )
        }
        actions={
          q && (
            <Link href={`/studio/versions?item=${q.id}`}>
              <Button variant="outline" size="sm">
                <History className="size-4" aria-hidden /> History
              </Button>
            </Link>
          )
        }
      />

      {/* Status notices */}
      <div className="mb-6 flex flex-col gap-2">
        {q?.status === "rejected" && lastComment && (
          <p role="status" className="flex gap-2 border-l-4 border-amber bg-amber-soft/60 px-4 py-3 text-sm text-ink">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-text" aria-hidden />
            <span>
              <strong>Changes requested:</strong> “{lastComment.text}” Edit the question and submit it again.
            </span>
          </p>
        )}
        {inReview && (
          <p role="status" className="flex flex-wrap items-center gap-2 border-l-4 border-sky bg-sky-soft/60 px-4 py-3 text-sm text-ink">
            <Info className="size-4 shrink-0 text-[#0b5f86]" aria-hidden />
            In review: editing is locked until an approver decides.
            {data?.review && data.review.status === "in_review" && isAuthor && (data.review.authorId === me?.id || me?.roles.includes("super_admin")) && (
              <Button
                size="sm"
                variant="outline"
                className="ml-auto"
                loading={busy === "withdraw"}
                onClick={async () => {
                  setBusy("withdraw");
                  try {
                    await withdrawFromReview(data.review!.id);
                    toast.success("Withdrawn from review");
                  } catch (e) {
                    toast.error((e as Error).message);
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                <Undo2 className="size-3.5" aria-hidden /> Withdraw
              </Button>
            )}
          </p>
        )}
        {editingPublished && isAuthor && (
          <p className="flex gap-2 border-l-4 border-primary bg-primary-soft/60 px-4 py-3 text-sm text-ink">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            This question is live. Saving creates <strong>v{q!.currentVersion + 1}</strong>; children keep seeing v{q!.publishedVersion} and old results stay
            marked against v{q!.publishedVersion} until the new version is approved.
          </p>
        )}
        {pendingOverLive && !inReview && (
          <p className="flex gap-2 border-l-4 border-primary bg-primary-soft/60 px-4 py-3 text-sm text-ink">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            Editing draft v{q!.currentVersion}. Live version v{q!.publishedVersion} is unchanged until approval.
          </p>
        )}
        {!isAuthor && <p className="text-sm text-slate">You can view this question. Only content editors can change it.</p>}
      </div>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(false);
          }}
          noValidate
          className="flex flex-col gap-5"
        >
          <fieldset disabled={readOnly} className="flex flex-col gap-5 disabled:opacity-80">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field id="f-yearGroup" label="Year group" error={errors.yearGroup}>
                <NativeSelect value={String(v.yearGroup)} onChange={(e) => { set("yearGroup", e.target.value as QuestionInput["yearGroup"]); set("topicId", ""); }}>
                  {["3", "4", "5", "11plus"].map((y) => (
                    <option key={y} value={y}>
                      {yearLabel(y)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field id="f-topicId" label="Topic" error={errors.topicId} className="lg:col-span-1">
                <NativeSelect value={v.topicId} onChange={(e) => set("topicId", e.target.value)}>
                  <option value="">Choose a topic…</option>
                  {topicChoices.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field id="f-difficulty" label="Difficulty" error={errors.difficulty}>
                <NativeSelect value={String(v.difficulty)} onChange={(e) => set("difficulty", Number(e.target.value))}>
                  <option value="1">Easy</option>
                  <option value="2">Medium</option>
                  <option value="3">Hard</option>
                </NativeSelect>
              </Field>
              <Field id="f-marks" label="Marks" error={errors.marks}>
                <Input type="number" min={1} max={10} value={String(v.marks)} onChange={(e) => set("marks", e.target.value === "" ? "" : Number(e.target.value))} />
              </Field>
            </div>

            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold text-ink">Question type</legend>
              <div className="inline-flex rounded-[var(--radius-staff)] bg-lavender p-1" role="radiogroup">
                {(["single", "multiple", "numeric"] as const).map((t) => (
                  <button
                    type="button"
                    key={t}
                    role="radio"
                    aria-checked={v.type === t}
                    onClick={() => changeType(t)}
                    className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold", v.type === t ? "bg-white text-primary shadow-sm" : "text-slate hover:text-ink")}
                  >
                    {t === "single" ? "Single choice" : t === "multiple" ? "Multiple choice" : "Number answer"}
                  </button>
                ))}
              </div>
            </fieldset>

            <Field id="f-prompt" label="Question (prompt)" error={errors.prompt} hint="Short, clear and in British English. One idea per question.">
              <Textarea value={v.prompt} onChange={(e) => set("prompt", e.target.value)} rows={3} />
            </Field>

            {v.type !== "numeric" ? (
              <fieldset aria-describedby={errors.options || errors.correct ? "f-options-error" : undefined}>
                <legend className="mb-1.5 text-sm font-semibold text-ink">
                  Answer options <span className="font-normal text-slate">· tick the {v.type === "single" ? "one correct answer" : "correct answers"}</span>
                </legend>
                <ol className="flex flex-col gap-2">
                  {v.options.map((o, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <input
                        type={v.type === "single" ? "radio" : "checkbox"}
                        name="correct"
                        checked={v.correct.includes(i)}
                        onChange={() => toggleCorrect(i)}
                        aria-label={`Option ${String.fromCharCode(65 + i)} is correct`}
                        className="size-5 shrink-0 accent-[var(--mint-text)]"
                      />
                      <span className="w-5 text-sm font-bold text-slate">{String.fromCharCode(65 + i)}</span>
                      <Input
                        id={i === 0 ? "f-options" : undefined}
                        value={o}
                        aria-label={`Option ${String.fromCharCode(65 + i)}`}
                        onChange={(e) => set("options", v.options.map((x, j) => (j === i ? e.target.value : x)))}
                        className={cn("h-10", v.correct.includes(i) && "border-mint bg-mint-soft/40")}
                      />
                      <Button type="button" variant="ghost" size="icon" aria-label={`Remove option ${String.fromCharCode(65 + i)}`} onClick={() => removeOption(i)} disabled={v.options.length <= 2}>
                        <Trash2 className="size-4" />
                      </Button>
                    </li>
                  ))}
                </ol>
                {v.options.length < 6 && (
                  <Button type="button" variant="link" size="sm" className="mt-2" onClick={() => set("options", [...v.options, ""])}>
                    <Plus className="size-4" aria-hidden /> Add option
                  </Button>
                )}
                {(errors.options || errors.correct) && (
                  <p id="f-options-error" role="alert" className="mt-1 text-[13px] font-medium text-danger">
                    {errors.options ?? errors.correct}
                  </p>
                )}
              </fieldset>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                <Field id="f-numericAnswer" label="Correct answer" error={errors.numericAnswer} hint='Children can type "1,000" or "1000".'>
                  <Input inputMode="decimal" value={v.numericAnswer} onChange={(e) => set("numericAnswer", e.target.value)} />
                </Field>
                <Field id="f-tolerance" label="Tolerance (±)" error={errors.tolerance} hint="0 for exact answers.">
                  <Input inputMode="decimal" value={v.tolerance} onChange={(e) => set("tolerance", e.target.value)} />
                </Field>
                <Field id="f-unit" label={<>Unit <span className="font-normal text-slate">(optional)</span></>}>
                  <Input value={v.unit} onChange={(e) => set("unit", e.target.value)} placeholder="cm, £, °" />
                </Field>
              </div>
            )}

            <Field id="f-explanation" label="Explanation for children" error={errors.explanation} hint="Shown after marking if the quiz's reveal rule allows it. Kind and step by step.">
              <Textarea value={v.explanation} onChange={(e) => set("explanation", e.target.value)} rows={3} />
            </Field>

            {q && (
              <Field id="f-changeNote" label={<>What changed? <span className="font-normal text-slate">(optional, shown in version history)</span></>}>
                <Input value={v.changeNote} onChange={(e) => set("changeNote", e.target.value)} placeholder="e.g. Fixed the answer key: 18/24 = 3/4" />
              </Field>
            )}
          </fieldset>

          {!readOnly && (
            <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
              <Button type="submit" variant="outline" loading={busy === "save"}>
                <Save className="size-4" aria-hidden /> Save draft
              </Button>
              <Button type="button" onClick={() => save(true)} loading={busy === "submit"}>
                <Send className="size-4" aria-hidden /> Save &amp; submit for review
              </Button>
              {q && !q.publishedVersion && (q.authorId === me?.id || me?.roles.includes("super_admin")) && (
                <Button type="button" variant="ghost" className="ml-auto text-danger" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="size-4" aria-hidden /> Delete draft
                </Button>
              )}
              <span className="w-full text-xs text-slate">You cannot approve or publish your own work. A second person checks every item.</span>
            </div>
          )}
        </form>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-24 xl:self-start">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold text-ink">
                <Eye className="size-4" aria-hidden /> Live preview
              </h2>
              <label className="flex items-center gap-2 text-sm text-slate">
                Show answer
                <Switch checked={showAnswer} onCheckedChange={setShowAnswer} label="Show answer in preview" />
              </label>
            </div>
            <ChildQuestionPreview
              type={v.type}
              showAnswer={showAnswer}
              version={{
                prompt: v.prompt,
                options: v.options,
                correct: v.correct,
                numericAnswer: v.numericAnswer ? Number(v.numericAnswer) : undefined,
                unit: v.unit,
                explanation: v.explanation,
              }}
            />
            {showAnswer && v.type === "numeric" && v.numericAnswer && (
              <p className="mt-2 text-sm text-slate">
                Accepted answer: <strong className="text-ink">{v.numericAnswer}</strong>
                {Number(v.tolerance) > 0 ? ` ± ${v.tolerance}` : " (exact)"}
              </p>
            )}
          </div>
          {q && <VersionsPanel questionId={q.id} />}
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this draft?"
        body="This cannot be undone. Published questions can never be deleted, so old results stay traceable."
        confirmLabel="Delete draft"
        loading={busy === "delete"}
        onConfirm={async () => {
          setBusy("delete");
          try {
            await deleteDraftQuestion(q!.id);
            toast.success("Draft deleted");
            router.push("/studio/questions");
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setBusy(null);
          }
        }}
      />
    </>
  );
}

function VersionsPanel({ questionId }: { questionId: string }) {
  const { data } = useService(() => getQuestionVersions(questionId), [questionId]);
  const [open, setOpen] = React.useState<number | null>(null);
  if (!data) return null;
  return (
    <section>
      <SectionTitle>Versions</SectionTitle>
      <ol className="divide-y divide-line text-sm">
        {data.versions.map((v) => (
          <li key={v.version.version} className="py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">v{v.version.version}</span>
              {v.isLive && <span className="rounded bg-mint-soft px-1.5 text-xs font-bold text-mint-text">Live</span>}
              {v.isPending && <span className="rounded bg-sky-soft px-1.5 text-xs font-bold text-[#0b5f86]">Pending</span>}
              <span className="text-slate">
                {v.editorName} · {formatDateTime(v.version.editedAt)}
              </span>
              <button className="ml-auto text-xs font-semibold text-primary hover:underline" onClick={() => setOpen(open === v.version.version ? null : v.version.version)} aria-expanded={open === v.version.version}>
                {open === v.version.version ? "Hide" : "View"}
              </button>
            </div>
            <p className="mt-0.5 text-xs text-slate">
              {v.attemptCount} attempt{v.attemptCount === 1 ? "" : "s"} marked against this answer key{v.version.changeNote ? ` · “${v.version.changeNote}”` : ""}
            </p>
            {open === v.version.version && (
              <ChildQuestionPreview type={data.question.type} version={v.version} showAnswer className="mt-2 p-4 text-sm" />
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
