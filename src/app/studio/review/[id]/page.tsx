"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Check, Lock, Rocket, X } from "lucide-react";
import { Button, EmptyState, ErrorState, Field, PageHeader, PageSkeleton, SectionTitle, Textarea, Tip } from "@/components/ui";
import { Breadcrumbs, ChildQuestionPreview, DiffTable, StatusBadge } from "@/components/studio/common";
import { useService } from "@/lib/hooks";
import { approveReview, getReviewDetail, publishReview, rejectReview } from "@/lib/services/content-workflow";
import { formatDateTime } from "@/lib/utils";

const KIND = { question: "Question", lesson: "Lesson", assessment: "Quiz / mock", course: "Course" } as const;

function Guarded({ reason, children }: { reason: string | null; children: React.ReactElement }) {
  return reason ? <Tip content={reason}>{children}</Tip> : children;
}

export default function ReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useService(() => getReviewDetail(id), [id]);
  const [comment, setComment] = React.useState("");
  const [commentErr, setCommentErr] = React.useState<string>();
  const [busy, setBusy] = React.useState<string | null>(null);

  if (loading) return <PageSkeleton rows={6} />;
  if (error) return error.message.includes("not found") ? <EmptyState title="Review not found" /> : <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;
  const { review, blockReason } = data;
  const open = review.status === "in_review" || review.status === "approved";
  const itemHref =
    review.kind === "question"
      ? `/studio/questions/${review.itemId}`
      : review.kind === "lesson"
        ? `/studio/lessons/${review.itemId}`
        : review.kind === "assessment"
          ? `/studio/builder/${review.itemId}`
          : `/studio/courses/${review.itemId}`;

  const act = async (kind: "approve" | "reject" | "publish") => {
    if (kind === "reject" && !comment.trim()) {
      setCommentErr("Add a comment so the author knows what to change.");
      document.getElementById("rv-comment")?.focus();
      return;
    }
    setBusy(kind);
    try {
      if (kind === "approve") await approveReview(review.id, comment);
      if (kind === "publish") await publishReview(review.id, comment);
      if (kind === "reject") await rejectReview(review.id, comment);
      toast.success(kind === "approve" ? "Approved. Publish when ready." : kind === "publish" ? `Published v${review.version}. It is now live for entitled children.` : "Sent back to the author with your comment");
      setComment("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Breadcrumbs items={[{ href: "/studio", label: "Studio" }, { href: "/studio/review", label: "Review Queue" }, { label: review.itemId }]} />
      <PageHeader
        eyebrow={`${KIND[review.kind]} · v${review.version}`}
        title={data.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={review.status} /> Written by {data.authorName} · submitted {formatDateTime(review.submittedAt)}
            {data.reviewerName ? ` · decided by ${data.reviewerName}` : ""}
          </span>
        }
        actions={
          <Link href={itemHref} className="text-sm font-semibold text-primary hover:underline">
            Open item
          </Link>
        }
      />

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <section>
            <SectionTitle>Changes</SectionTitle>
            {!data.hasBefore && <p className="mb-3 text-sm text-slate">This is a new item, so there is no earlier version to compare.</p>}
            <DiffTable rows={data.diff} beforeLabel={data.beforeLabel} afterLabel={data.afterLabel} hasBefore={data.hasBefore} />
          </section>
          {data.preview.question && data.preview.version && (
            <section>
              <SectionTitle>As a child will see it</SectionTitle>
              <ChildQuestionPreview type={data.preview.question.type} version={data.preview.version} showAnswer />
            </section>
          )}
          <section>
            <SectionTitle>Comments</SectionTitle>
            {review.comments.length === 0 ? (
              <p className="text-sm text-slate">No comments yet.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {review.comments.map((c, i) => (
                  <li key={i} className="border-l-2 border-primary pl-3 text-sm">
                    <div className="text-xs text-slate">
                      {data.commentAuthors[c.by] ?? "Staff"} · {formatDateTime(c.at)}
                    </div>
                    <p className="text-ink">{c.text}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4 xl:sticky xl:top-24 xl:self-start">
          <SectionTitle>Decision</SectionTitle>
          {!open ? (
            <p className="text-sm text-slate">This review is closed ({review.status}).</p>
          ) : (
            <>
              {blockReason && (
                <p role="note" className="flex gap-2 border-l-4 border-amber bg-amber-soft/60 px-3 py-2.5 text-sm text-ink">
                  <Lock className="mt-0.5 size-4 shrink-0 text-amber-text" aria-hidden />
                  {blockReason}
                </p>
              )}
              <Field id="rv-comment" label="Comment for the author" error={commentErr} hint="Required when rejecting.">
                <Textarea
                  value={comment}
                  disabled={!!blockReason}
                  onChange={(e) => {
                    setComment(e.target.value);
                    setCommentErr(undefined);
                  }}
                  rows={4}
                />
              </Field>
              <div className="flex flex-col gap-2">
                <Guarded reason={blockReason}>
                  <Button onClick={() => act("publish")} disabled={!!blockReason} loading={busy === "publish"} className="w-full">
                    <Rocket className="size-4" aria-hidden /> {review.status === "approved" ? "Publish" : "Approve & publish"} v{review.version}
                  </Button>
                </Guarded>
                {review.status === "in_review" && (
                  <Guarded reason={blockReason}>
                    <Button variant="secondary" onClick={() => act("approve")} disabled={!!blockReason} loading={busy === "approve"} className="w-full">
                      <Check className="size-4" aria-hidden /> Approve only (publish later)
                    </Button>
                  </Guarded>
                )}
                <Guarded reason={blockReason}>
                  <Button variant="outline" onClick={() => act("reject")} disabled={!!blockReason} loading={busy === "reject"} className="w-full text-danger">
                    <X className="size-4" aria-hidden /> Reject with comment
                  </Button>
                </Guarded>
              </div>
              <p className="text-xs text-slate">Publishing makes this version live for entitled children. Attempts already taken stay linked to the version they used.</p>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
