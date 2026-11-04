"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FolderPlus } from "lucide-react";
import { Button, Dialog, DialogContent, ErrorState, Field, Input, NativeSelect, PageHeader, PageSkeleton, Textarea } from "@/components/ui";
import { CourseTree } from "@/components/studio/course-tree";
import { StatusBadge, yearLabel } from "@/components/studio/common";
import { useService, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { createCourse, getCourseTree } from "@/lib/services/content-workflow";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export default function CoursesPage() {
  const { data, error, loading, reload } = useService(getCourseTree);
  const session = useSession();
  const staff = useDemoStore((s) => s.db.staff);
  const me = session.kind === "staff" ? staff.find((u) => u.id === session.staffId) : undefined;
  const canEdit = !!me && can(me.roles, "studio.author");
  const [active, setActive] = React.useState<string | null>(null);
  const [newOpen, setNewOpen] = React.useState(false);

  if (loading) return <PageSkeleton rows={8} />;
  if (error || !data) return <ErrorState error={error ?? "Could not load"} onRetry={reload} />;
  const current = data.find((t) => t.course.id === active) ?? data[0];

  return (
    <>
      <PageHeader
        title="Courses & Lessons"
        description="Year → Subject → Strand → Topic → Lesson. Drag to reorder, or use the arrow buttons with the keyboard."
        actions={
          canEdit && (
            <Button onClick={() => setNewOpen(true)}>
              <FolderPlus className="size-4" aria-hidden /> New course
            </Button>
          )
        }
      />
      <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="Courses" className="lg:border-r lg:border-line lg:pr-6">
          <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col">
            {data.map(({ course, strands }) => {
              const lessons = strands.reduce((n, s) => n + s.topics.reduce((m, t) => m + t.lessons.length, 0), 0);
              const on = current?.course.id === course.id;
              return (
                <li key={course.id} className="shrink-0">
                  <button
                    onClick={() => setActive(course.id)}
                    aria-current={on ? "true" : undefined}
                    className={cn("w-full rounded-[var(--radius-staff)] px-3 py-2.5 text-left", on ? "bg-primary-soft text-primary" : "hover:bg-lavender")}
                  >
                    <div className="font-semibold">{course.title}</div>
                    <div className="text-xs text-slate">
                      {yearLabel(course.yearGroup)} · {strands.length} strands · {lessons} lessons
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        {current && (
          <section aria-labelledby="course-title" className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
              <div className="min-w-0">
                <h2 id="course-title" className="font-display text-2xl font-bold text-ink">
                  {current.course.title}
                </h2>
                <p className="text-sm text-slate">{current.course.description}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={current.course.status} />
                <Link href={`/studio/courses/${current.course.id}`} className="text-sm font-semibold text-primary hover:underline">
                  Open course
                </Link>
              </div>
            </div>
            <CourseTree key={current.course.id} tree={current} canEdit={canEdit} />
          </section>
        )}
      </div>
      <NewCourseDialog open={newOpen} onOpenChange={setNewOpen} onCreated={(id) => setActive(id)} />
    </>
  );
}

function NewCourseDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: (id: string) => void }) {
  const [title, setTitle] = React.useState("");
  const [year, setYear] = React.useState("5");
  const [desc, setDesc] = React.useState("");
  const [err, setErr] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="New course" description="Courses start as drafts and need approval before children can see them.">
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setErr(undefined);
            try {
              const id = await createCourse({ title, yearGroup: year, description: desc });
              toast.success("Course created");
              onCreated(id);
              onOpenChange(false);
              setTitle("");
              setDesc("");
            } catch (er) {
              setErr((er as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field id="c-title" label="Title" error={err}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field id="c-year" label="Year group">
            <NativeSelect value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="3">Year 3</option>
              <option value="4">Year 4</option>
              <option value="5">Year 5</option>
              <option value="11plus">11+</option>
            </NativeSelect>
          </Field>
          <Field id="c-desc" label="Description">
            <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>
          <Button type="submit" loading={busy}>
            Create course
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
