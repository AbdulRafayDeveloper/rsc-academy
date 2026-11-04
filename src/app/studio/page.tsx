"use client";
import Link from "next/link";
import { ClipboardCheck, FilePlus2, Upload } from "lucide-react";
import { Button, ErrorState, Figure, FigureRow, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { WorkList } from "@/components/studio/common";
import { useNow, useService } from "@/lib/hooks";
import { getStudioDashboard } from "@/lib/services/content-workflow";
import { can } from "@/lib/permissions";
import { formatRelative } from "@/lib/utils";

const KIND = { question: "Question", lesson: "Lesson", assessment: "Quiz / mock", course: "Course" } as const;

export default function StudioDashboard() {
  const { data, error, loading, reload } = useService(getStudioDashboard);
  const now = useNow(60_000);
  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Could not load"} onRetry={reload} />;
  const isAuthor = can(data.user.roles, "studio.author");
  const isReviewer = can(data.user.roles, "studio.review");
  const toRow = (i: (typeof data.drafts)[number]) => ({
    href: i.href,
    title: i.title,
    status: i.status,
    meta: `${KIND[i.kind]} · v${i.version}${i.updatedAt ? ` · edited ${formatRelative(i.updatedAt, now)}` : ""}`,
  });

  return (
    <>
      <PageHeader
        eyebrow={`Good to see you, ${data.user.name.split(" ")[0]}`}
        title="Content Studio"
        description="Write lessons and questions, send them for a second check, and publish only what has been approved."
        actions={
          <>
            {isAuthor && (
              <>
                <Link href="/studio/questions/new">
                  <Button>
                    <FilePlus2 className="size-4" aria-hidden /> New question
                  </Button>
                </Link>
                <Link href="/studio/import">
                  <Button variant="outline">
                    <Upload className="size-4" aria-hidden /> Bulk import
                  </Button>
                </Link>
              </>
            )}
            {isReviewer && (
              <Link href="/studio/review">
                <Button variant={isAuthor ? "secondary" : "primary"}>
                  <ClipboardCheck className="size-4" aria-hidden /> Review queue ({data.reviewQueueCount})
                </Button>
              </Link>
            )}
          </>
        }
      />

      <FigureRow className="mb-10 border-y border-line py-6">
        <Figure label="My drafts" value={data.drafts.length} />
        <Figure label="In review" value={data.inReview.length} />
        <Figure label="Needs changes" value={data.rejected.length} tone={data.rejected.length ? "warn" : "default"} />
        <Figure label="Live questions" value={`${data.totals.publishedQuestions}/${data.totals.questions}`} tone="good" />
      </FigureRow>

      <div className="grid gap-10 lg:grid-cols-2">
        {data.rejected.length > 0 && (
          <section className="lg:col-span-2">
            <SectionTitle>Rejected: changes needed</SectionTitle>
            <ul className="divide-y divide-line">
              {data.rejected.map((i) => (
                <li key={i.href} className="py-3">
                  <Link href={i.href} className="font-medium text-ink hover:text-primary">
                    {i.title}
                  </Link>
                  {i.review?.comments.length ? (
                    <p className="mt-1 border-l-2 border-amber pl-3 text-sm text-slate">
                      “{i.review.comments[i.review.comments.length - 1].text}”
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        )}
        {isAuthor && (
          <section>
            <SectionTitle action={<Link href="/studio/drafts" className="text-sm font-semibold text-primary hover:underline">All drafts</Link>}>
              My drafts
            </SectionTitle>
            <WorkList items={data.drafts.slice(0, 6).map(toRow)} empty="No drafts. Start a new question or lesson." />
          </section>
        )}
        <section>
          <SectionTitle action={isReviewer ? <Link href="/studio/review" className="text-sm font-semibold text-primary hover:underline">Open queue</Link> : undefined}>
            {isReviewer ? "Waiting for review" : "My items in review"}
          </SectionTitle>
          <WorkList items={data.inReview.slice(0, 6).map(toRow)} empty="Nothing in review right now." />
        </section>
        <section className={isAuthor ? "lg:col-span-2" : ""}>
          <SectionTitle>Recently published</SectionTitle>
          {data.published.length === 0 ? (
            <p className="py-4 text-sm text-slate">Nothing published yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.published.map((p) => (
                <li key={p.entry.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-ink">{p.title}</span>
                  <span className="text-slate">
                    v{p.entry.version} · {p.byName} · {formatRelative(p.entry.at, now)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
