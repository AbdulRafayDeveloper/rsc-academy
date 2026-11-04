"use client";
import * as React from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { EmptyState, ErrorState, PageHeader, PageSkeleton } from "@/components/ui";
import { StatusBadge } from "@/components/studio/common";
import { useNow, useService, useSession } from "@/lib/hooks";
import { listReviews } from "@/lib/services/content-workflow";
import { cn, formatRelative } from "@/lib/utils";

const KIND = { question: "Question", lesson: "Lesson", assessment: "Quiz / mock", course: "Course" } as const;
const TABS = [
  { key: "open", label: "Waiting" },
  { key: "published", label: "Published" },
  { key: "rejected", label: "Rejected" },
] as const;

export default function ReviewQueuePage() {
  const [tab, setTab] = React.useState<(typeof TABS)[number]["key"]>("open");
  const { data, error, loading, reload } = useService(() => listReviews({ status: tab }), [tab]);
  const session = useSession();
  const myId = session.kind === "staff" ? session.staffId : "";
  const now = useNow(60_000);

  return (
    <>
      <PageHeader title="Review Queue" description="Check each change side by side, then approve, reject with a comment, or publish. You cannot approve your own work." />
      <div role="tablist" aria-label="Review status" className="mb-6 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn("-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold", tab === t.key ? "border-primary text-primary" : "border-transparent text-slate hover:text-ink")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {loading ? (
        <PageSkeleton rows={5} />
      ) : error || !data ? (
        <ErrorState error={error ?? "Could not load"} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState title={tab === "open" ? "Queue is clear" : "Nothing here yet"} body={tab === "open" ? "No items are waiting for review." : undefined} />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {data.map(({ review: r, title, authorName, reviewerName }) => {
            const own = r.authorId === myId;
            return (
              <li key={r.id}>
                <Link href={`/studio/review/${r.id}`} className="group flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-lavender/50 sm:flex-nowrap sm:px-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-ink group-hover:text-primary">{title}</div>
                    <div className="text-xs text-slate">
                      {KIND[r.kind]} · v{r.version} · by {authorName} · submitted {formatRelative(r.submittedAt, now)}
                      {reviewerName ? ` · decided by ${reviewerName}` : ""}
                    </div>
                  </div>
                  {own && tab === "open" && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-text">
                      <Lock className="size-3.5" aria-hidden /> Your item: needs another approver
                    </span>
                  )}
                  <StatusBadge status={r.status === "in_review" ? "in_review" : r.status} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
