"use client";
import * as React from "react";
import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { Button, EmptyState, ErrorState, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { WorkList } from "@/components/studio/common";
import { useNow, useService } from "@/lib/hooks";
import { listMyDrafts } from "@/lib/services/content-workflow";
import { formatRelative } from "@/lib/utils";

const KIND = { question: "Question", lesson: "Lesson", assessment: "Quiz / mock", course: "Course" } as const;

export default function DraftsPage() {
  const { data, error, loading, reload } = useService(listMyDrafts);
  const now = useNow(60_000);
  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Could not load"} onRetry={reload} />;

  const row = (i: (typeof data)[number]) => ({
    href: i.href,
    title: i.title,
    status: i.status,
    meta: (
      <>
        {KIND[i.kind]} · v{i.version}
        {i.updatedAt ? ` · edited ${formatRelative(i.updatedAt, now)}` : ""}
        {i.status === "rejected" && i.review?.comments.length ? ` · “${i.review.comments[i.review.comments.length - 1].text}”` : ""}
      </>
    ),
  });
  const groups = [
    { title: "Changes requested", items: data.filter((i) => i.status === "rejected"), empty: "No rejected items." },
    { title: "Drafts", items: data.filter((i) => i.status === "draft"), empty: "No drafts." },
    { title: "Waiting for review", items: data.filter((i) => i.status === "in_review"), empty: "Nothing waiting." },
  ];

  return (
    <>
      <PageHeader
        title="My Drafts"
        description="Everything you are working on. Items go live only after a second person approves them."
        actions={
          <Link href="/studio/questions/new">
            <Button>
              <FilePlus2 className="size-4" aria-hidden /> New question
            </Button>
          </Link>
        }
      />
      {data.length === 0 ? (
        <EmptyState title="No drafts yet" body="Create a question, import a spreadsheet or edit a lesson to start a draft." />
      ) : (
        <div className="flex flex-col gap-10">
          {groups.map((g) => (
            <section key={g.title}>
              <SectionTitle>
                {g.title} ({g.items.length})
              </SectionTitle>
              <WorkList items={g.items.map(row)} empty={g.empty} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
