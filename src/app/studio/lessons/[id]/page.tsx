"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, FileText, FileVideo, Info, Save, Send, Subtitles, Undo2, UploadCloud } from "lucide-react";
import { Button, DemoTag, EmptyState, ErrorState, Field, Input, NativeSelect, PageHeader, PageSkeleton, Textarea } from "@/components/ui";
import { Breadcrumbs, StatusBadge } from "@/components/studio/common";
import { useService, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import {
  getLesson,
  lessonInputSchema,
  submitForReview,
  updateLesson,
  UPLOAD_RULES,
  validateUpload,
  withdrawFromReview,
  type LessonInput,
} from "@/lib/services/content-workflow";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export default function LessonEditorPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useService(() => getLesson(id), [id]);
  if (loading) return <PageSkeleton rows={6} />;
  if (error) return error.message.includes("not found") ? <EmptyState title="Lesson not found" /> : <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;
  const l = data.lesson;
  return <LessonEditor key={`${l.id}-${l.version}-${l.status}-${l.pendingDraft?.editedAt ?? ""}-${l.pendingDraft?.inReview ?? ""}`} data={data} />;
}

type Errors = Partial<Record<keyof LessonInput, string>>;

function LessonEditor({ data }: { data: Awaited<ReturnType<typeof getLesson>> }) {
  const { lesson, topic, course, review, workbooks } = data;
  const session = useSession();
  const staff = useDemoStore((s) => s.db.staff);
  const me = session.kind === "staff" ? staff.find((u) => u.id === session.staffId) : undefined;
  const isAuthor = !!me && can(me.roles, "studio.author");
  const src = lesson.pendingDraft ?? lesson;
  const [v, setV] = React.useState<LessonInput>({
    title: src.title,
    summary: src.summary,
    durationMin: src.durationMin,
    transcript: src.transcript,
    videoUrl: src.videoUrl,
    captionsUrl: src.captionsUrl,
    workbookId: src.workbookId ?? "",
  });
  const [errors, setErrors] = React.useState<Errors>({});
  const [busy, setBusy] = React.useState<string | null>(null);
  const [pdfName, setPdfName] = React.useState<string>();

  const inReview = lesson.status === "in_review" || !!lesson.pendingDraft?.inReview;
  const rejected = lesson.status === "rejected" || !!lesson.pendingDraft?.rejected;
  const readOnly = !isAuthor || inReview;
  const status = lesson.pendingDraft ? (inReview ? "in_review" : rejected ? "rejected" : "draft") : lesson.status;

  const set = <K extends keyof LessonInput>(k: K, val: LessonInput[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const save = async (submit: boolean) => {
    const r = lessonInputSchema.safeParse(v);
    if (!r.success) {
      const e: Errors = {};
      r.error.issues.forEach((i) => {
        const k = i.path[0] as keyof LessonInput;
        if (!e[k]) e[k] = i.message;
      });
      setErrors(e);
      toast.error("Please fix the highlighted fields");
      return;
    }
    setBusy(submit ? "submit" : "save");
    try {
      await updateLesson(lesson.id, v);
      if (submit) {
        await submitForReview("lesson", lesson.id);
        toast.success("Lesson sent for review");
      } else toast.success(lesson.status === "published" ? `Changes saved as v${lesson.version + 1} draft` : "Draft saved");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/studio", label: "Studio" },
          { href: "/studio/courses", label: "Courses & Lessons" },
          ...(course ? [{ href: `/studio/courses/${course.id}`, label: course.title }] : []),
          { label: topic?.title ?? "Lesson" },
        ]}
      />
      <PageHeader
        title={v.title || "Untitled lesson"}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={status} /> Live version v{lesson.version}
            {lesson.pendingDraft ? ` · draft v${lesson.version + 1} pending` : ""}
          </span>
        }
      />

      <div className="mb-6 flex flex-col gap-2">
        {rejected && review?.comments.length ? (
          <p className="flex gap-2 border-l-4 border-amber bg-amber-soft/60 px-4 py-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-text" aria-hidden />
            <span>
              <strong>Changes requested:</strong> “{review.comments[review.comments.length - 1].text}”
            </span>
          </p>
        ) : null}
        {inReview && (
          <p className="flex flex-wrap items-center gap-2 border-l-4 border-sky bg-sky-soft/60 px-4 py-3 text-sm">
            <Info className="size-4 text-[#0b5f86]" aria-hidden /> In review: editing is locked.
            {review?.status === "in_review" && review.authorId === me?.id && (
              <Button
                size="sm"
                variant="outline"
                className="ml-auto"
                loading={busy === "withdraw"}
                onClick={async () => {
                  setBusy("withdraw");
                  try {
                    await withdrawFromReview(review.id);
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
        {lesson.status === "published" && !lesson.pendingDraft && isAuthor && (
          <p className="flex gap-2 border-l-4 border-primary bg-primary-soft/60 px-4 py-3 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            This lesson is live. Your changes are saved as a draft of v{lesson.version + 1}; children keep seeing v{lesson.version} until approval.
          </p>
        )}
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save(false);
        }}
        className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]"
      >
        <fieldset disabled={readOnly} className="flex flex-col gap-5">
          <Field id="l-title" label="Lesson title" error={errors.title}>
            <Input value={v.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field id="l-summary" label="Summary" error={errors.summary} hint="One or two sentences children and parents will see.">
            <Textarea value={v.summary} onChange={(e) => set("summary", e.target.value)} rows={2} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="l-duration" label="Duration (minutes)" error={errors.durationMin}>
              <Input type="number" min={1} max={60} value={String(v.durationMin)} onChange={(e) => set("durationMin", Number(e.target.value))} />
            </Field>
            <Field id="l-workbook" label={<>Linked workbook <span className="font-normal text-slate">(optional)</span></>}>
              <NativeSelect value={v.workbookId} onChange={(e) => set("workbookId", e.target.value)}>
                <option value="">None</option>
                {workbooks.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <Field id="l-transcript" label="Transcript" error={errors.transcript} hint="Required for accessibility. Shown beside the video.">
            <Textarea value={v.transcript} onChange={(e) => set("transcript", e.target.value)} rows={6} />
          </Field>
        </fieldset>

        <aside className="flex flex-col gap-6">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-ink">Files</h2>
            <DemoTag>Demo: nothing is uploaded</DemoTag>
          </div>
          <UploadSlot
            kind="video"
            icon={<FileVideo className="size-5" aria-hidden />}
            label="Lesson video"
            current={v.videoUrl}
            error={errors.videoUrl}
            disabled={readOnly}
            onFile={(name) => set("videoUrl", `/demo/uploads/${name}`)}
          />
          <UploadSlot
            kind="captions"
            icon={<Subtitles className="size-5" aria-hidden />}
            label="Captions (WebVTT)"
            current={v.captionsUrl}
            error={errors.captionsUrl}
            disabled={readOnly}
            onFile={(name) => set("captionsUrl", `/demo/uploads/${name}`)}
          />
          <UploadSlot
            kind="pdf"
            icon={<FileText className="size-5" aria-hidden />}
            label={<>Worksheet PDF <span className="font-normal text-slate">(optional)</span></>}
            current={pdfName ? `/demo/uploads/${pdfName}` : ""}
            disabled={readOnly}
            onFile={(name) => setPdfName(name)}
          />
          <p className="text-xs text-slate">
            In the final product, videos stream from secure hosting with signed, expiring links and PDFs are stored privately. Children never see a raw file URL.
          </p>
        </aside>

        {!readOnly && (
          <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0 xl:col-span-2">
            <Button type="submit" variant="outline" loading={busy === "save"}>
              <Save className="size-4" aria-hidden /> Save draft
            </Button>
            <Button type="button" onClick={() => save(true)} loading={busy === "submit"}>
              <Send className="size-4" aria-hidden /> Save &amp; submit for review
            </Button>
            {course && (
              <Link href={`/studio/courses/${course.id}`} className="ml-auto text-sm font-semibold text-primary hover:underline">
                Back to course
              </Link>
            )}
          </div>
        )}
      </form>
    </>
  );
}

function UploadSlot({
  kind,
  icon,
  label,
  current,
  error,
  disabled,
  onFile,
}: {
  kind: keyof typeof UPLOAD_RULES;
  icon: React.ReactNode;
  label: React.ReactNode;
  current: string;
  error?: string;
  disabled?: boolean;
  onFile: (name: string) => void;
}) {
  const rule = UPLOAD_RULES[kind];
  const [err, setErr] = React.useState<string>();
  const [progress, setProgress] = React.useState<number | null>(null);
  const [over, setOver] = React.useState(false);
  const id = `up-${kind}`;
  const accept = rule.exts.join(",");

  const handle = (file: File | undefined) => {
    if (!file) return;
    const problem = validateUpload(kind, file);
    if (problem) {
      setErr(problem);
      toast.error("Upload rejected", { description: problem });
      return;
    }
    setErr(undefined);
    setProgress(0);
    let p = 0;
    const t = setInterval(() => {
      p += 20;
      setProgress(p);
      if (p >= 100) {
        clearInterval(t);
        setProgress(null);
        onFile(file.name.replace(/[^\w.\-]+/g, "-"));
        toast.success(`${file.name} attached (demo)`);
      }
    }, 120);
  };

  const shown = err ?? error;
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-ink">
        {icon} {label}
      </div>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!disabled) handle(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-1 rounded-[var(--radius-staff)] border-2 border-dashed px-4 py-5 text-center text-sm transition-colors",
          over ? "border-primary bg-primary-soft" : "border-line hover:border-primary",
          shown && "border-danger bg-danger-soft/40",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <UploadCloud className="size-6 text-slate" aria-hidden />
        <span className="font-semibold text-ink">Drop a file or choose one</span>
        <span className="text-xs text-slate">{rule.label}</span>
        <input
          id={id}
          type="file"
          accept={accept}
          disabled={disabled}
          className="sr-only"
          aria-describedby={shown ? `${id}-err` : undefined}
          onChange={(e) => {
            handle(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {progress !== null && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-lavender" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
      {shown && (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
          {shown}
        </p>
      )}
      {current && !shown && (
        <p className="mt-1.5 flex items-center gap-1.5 truncate text-xs text-mint-text">
          <CheckCircle2 className="size-3.5 shrink-0" aria-hidden /> {current.split("/").pop()}
        </p>
      )}
    </div>
  );
}
