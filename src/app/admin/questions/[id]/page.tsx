"use client";
import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, Info, Plus, Rocket, Save, Trash2 } from "lucide-react";
import {
  Button,
  ConfirmDialog,
  ErrorState,
  Field,
  Input,
  NativeSelect,
  PageHeader,
  PageSkeleton,
  Switch,
  Textarea,
} from "@/components/ui";
import { Breadcrumbs, ChildQuestionPreview, StatusBadge, yearLabel } from "@/components/content/common";
import { useService, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import {
  createQuestion,
  deleteDraftQuestion,
  getQuestion,
  publishContent,
  questionInputSchema,
  updateQuestion,
  type QuestionInput,
} from "@/lib/services/content-workflow";
import { cn } from "@/lib/utils";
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
  const isAuthor = !!me;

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
      }
    : EMPTY;

  const [v, setV] = React.useState<QuestionInput>(initial);
  const [errors, setErrors] = React.useState<Errors>({});
  const [busy, setBusy] = React.useState<"save" | "publish" | "delete" | null>(null);
  const [showAnswer, setShowAnswer] = React.useState(true);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);

  const readOnly = !isAuthor;
  const live = q?.status === "published";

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

  const save = async (publish: boolean) => {
    if (!validate()) return;
    setBusy(publish ? "publish" : "save");
    try {
      let qid = q?.id;
      if (!qid) qid = await createQuestion(v);
      else if (dirty) await updateQuestion(qid, v);
      if (publish) {
        await publishContent("question", qid);
        toast.success("Question published", { description: "It can now be used in quizzes and mocks." });
      } else toast.success(live ? "Changes saved and live" : "Draft saved");
      setDirty(false);
      if (!q) router.replace(`/admin/questions/${qid}`);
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

  const authorName = staff.find((s) => s.id === q?.authorId)?.name;

  return (
    <>
      <Breadcrumbs items={[{ href: "/admin", label: "Admin" }, { href: "/admin/questions", label: "Question Bank" }, { label: q ? q.id : "New question" }]} />
      <PageHeader
        title={q ? `Question ${q.id}` : "New question"}
        description={
          q ? (
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={q.status} /> {live ? "In use" : "Not live yet"} · added by {authorName}
            </span>
          ) : (
            "All fields are required unless marked optional. Save as a draft or publish straight away."
          )
        }
      />

      {live && !readOnly && (
        <p className="mb-6 flex gap-2 border-l-4 border-primary bg-primary-soft/60 px-4 py-3 text-sm text-ink">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          This question is live. Saved changes go live straight away. Results children already have stay marked against the answer they saw.
        </p>
      )}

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

          </fieldset>

          {!readOnly && (
            <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
              {live ? (
                <Button type="submit" loading={busy === "save"}>
                  <Save className="size-4" aria-hidden /> Save changes
                </Button>
              ) : (
                <>
                  <Button type="submit" variant="outline" loading={busy === "save"}>
                    <Save className="size-4" aria-hidden /> Save draft
                  </Button>
                  <Button type="button" onClick={() => save(true)} loading={busy === "publish"}>
                    <Rocket className="size-4" aria-hidden /> Save &amp; publish
                  </Button>
                </>
              )}
              {q && !q.publishedVersion && (
                <Button type="button" variant="ghost" className="ml-auto text-danger" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="size-4" aria-hidden /> Delete draft
                </Button>
              )}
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
            router.push("/admin/questions");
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
