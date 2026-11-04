"use client";
import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button, EmptyState, ErrorState, Figure, FigureRow, PageHeader, PageSkeleton } from "@/components/ui";
import { CourseTree } from "@/components/studio/course-tree";
import { Breadcrumbs, StatusBadge, yearLabel } from "@/components/studio/common";
import { useService, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { getCourseTree, submitForReview } from "@/lib/services/content-workflow";
import { can } from "@/lib/permissions";

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useService(getCourseTree);
  const session = useSession();
  const staff = useDemoStore((s) => s.db.staff);
  const me = session.kind === "staff" ? staff.find((u) => u.id === session.staffId) : undefined;
  const canEdit = !!me && can(me.roles, "studio.author");
  const [busy, setBusy] = React.useState(false);

  if (loading) return <PageSkeleton rows={8} />;
  if (error || !data) return <ErrorState error={error ?? "Could not load"} onRetry={reload} />;
  const tree = data.find((t) => t.course.id === id);
  if (!tree) return <EmptyState title="Course not found" body="It may have been removed." />;
  const topics = tree.strands.flatMap((s) => s.topics);
  const lessons = topics.flatMap((t) => t.lessons);
  const minutes = lessons.reduce((n, l) => n + l.durationMin, 0);

  return (
    <>
      <Breadcrumbs items={[{ href: "/studio", label: "Studio" }, { href: "/studio/courses", label: "Courses & Lessons" }, { label: tree.course.title }]} />
      <PageHeader
        title={tree.course.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={tree.course.status} /> {yearLabel(tree.course.yearGroup)} · {tree.course.description}
          </span>
        }
        actions={
          canEdit &&
          (tree.course.status === "draft" || tree.course.status === "rejected") && (
            <Button
              loading={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await submitForReview("course", tree.course.id);
                  toast.success("Course sent for review");
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Send className="size-4" aria-hidden /> Submit course for review
            </Button>
          )
        }
      />
      <FigureRow className="mb-8 border-y border-line py-5">
        <Figure label="Strands" value={tree.strands.length} />
        <Figure label="Topics" value={topics.length} />
        <Figure label="Lessons" value={lessons.length} />
        <Figure label="Video minutes" value={minutes} />
      </FigureRow>
      <CourseTree tree={tree} canEdit={canEdit} />
    </>
  );
}
