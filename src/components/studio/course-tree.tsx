"use client";
/**
 * Course tree: Year → Subject → Strand → Topic → Lesson.
 * Reorder siblings by drag and drop (native HTML5) or with the up/down buttons (keyboard).
 */
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, FileVideo, GripVertical, Plus } from "lucide-react";
import type { Lesson } from "@/types";
import { Button, Input } from "@/components/ui";
import { StatusBadge, yearLabel } from "./common";
import { createLesson, createStrand, createTopic, reorder, type getCourseTree } from "@/lib/services/content-workflow";
import { cn } from "@/lib/utils";

type Tree = Awaited<ReturnType<typeof getCourseTree>>[number];

function useReorderable<T extends { id: string }>(items: T[], kind: "strand" | "topic" | "lesson", parentId: string, canEdit: boolean) {
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [overId, setOverId] = React.useState<string | null>(null);
  const commit = async (ids: string[], label: string) => {
    try {
      await reorder(kind, parentId, ids);
      toast.success(label);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const move = (id: string, delta: number) => {
    const ids = items.map((i) => i.id);
    const from = ids.indexOf(id);
    const to = from + delta;
    if (to < 0 || to >= ids.length) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    commit(ids, `Moved ${delta < 0 ? "up" : "down"}`);
  };
  const dragProps = (id: string) =>
    canEdit
      ? {
          draggable: true,
          onDragStart: (e: React.DragEvent) => {
            e.stopPropagation();
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", id);
            setDragId(id);
          },
          onDragOver: (e: React.DragEvent) => {
            if (!dragId || !items.some((i) => i.id === dragId)) return;
            e.preventDefault();
            e.stopPropagation();
            setOverId(id);
          },
          onDragEnd: () => {
            setDragId(null);
            setOverId(null);
          },
          onDrop: (e: React.DragEvent) => {
            if (!dragId || !items.some((i) => i.id === dragId)) return;
            e.preventDefault();
            e.stopPropagation();
            const ids = items.map((i) => i.id).filter((x) => x !== dragId);
            ids.splice(ids.indexOf(id) + (items.findIndex((i) => i.id === dragId) < items.findIndex((i) => i.id === id) ? 1 : 0), 0, dragId);
            setDragId(null);
            setOverId(null);
            if (ids.join() !== items.map((i) => i.id).join()) commit(ids, "Order updated");
          },
        }
      : {};
  return { move, dragProps, dragId, overId };
}

function MoveButtons({ onUp, onDown, first, last, label }: { onUp: () => void; onDown: () => void; first: boolean; last: boolean; label: string }) {
  return (
    <span className="flex shrink-0 opacity-60 group-hover:opacity-100 group-focus-within:opacity-100">
      <button type="button" onClick={onUp} disabled={first} aria-label={`Move ${label} up`} className="rounded p-1.5 hover:bg-lavender disabled:opacity-30">
        <ArrowUp className="size-3.5" />
      </button>
      <button type="button" onClick={onDown} disabled={last} aria-label={`Move ${label} down`} className="rounded p-1.5 hover:bg-lavender disabled:opacity-30">
        <ArrowDown className="size-3.5" />
      </button>
    </span>
  );
}

function AddInline({ label, onAdd }: { label: string; onAdd: (title: string) => Promise<unknown> }) {
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <Plus className="size-3.5" aria-hidden /> {label}
      </button>
    );
  return (
    <form
      className="flex max-w-md items-center gap-2 py-1"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await onAdd(title);
          toast.success(`${label.replace("Add ", "")} added`);
          setTitle("");
          setOpen(false);
        } catch (er) {
          toast.error((er as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" aria-label={`${label} title`} className="h-9 text-sm" />
      <Button size="sm" type="submit" loading={busy}>
        Add
      </Button>
      <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </form>
  );
}

function lessonStatus(l: Lesson) {
  if (l.pendingDraft) return l.pendingDraft.inReview ? "in_review" : l.pendingDraft.rejected ? "rejected" : "draft";
  return l.status;
}

function LessonList({ topicId, lessons, canEdit }: { topicId: string; lessons: Lesson[]; canEdit: boolean }) {
  const { move, dragProps, dragId, overId } = useReorderable(lessons, "lesson", topicId, canEdit);
  return (
    <ul className="ml-6 border-l border-line pl-3">
      {lessons.map((l, i) => (
        <li
          key={l.id}
          {...dragProps(l.id)}
          className={cn("group flex items-center gap-2 rounded-md py-1 pr-1 text-sm", dragId === l.id && "opacity-40", overId === l.id && dragId !== l.id && "bg-primary-soft")}
        >
          {canEdit && <GripVertical className="size-4 shrink-0 cursor-grab text-slate/60" aria-hidden />}
          <FileVideo className="size-4 shrink-0 text-slate" aria-hidden />
          <Link href={`/studio/lessons/${l.id}`} className="min-w-0 flex-1 truncate text-ink hover:text-primary hover:underline">
            {l.pendingDraft?.title ?? l.title}
          </Link>
          <span className="hidden text-xs text-slate tabular sm:inline">{l.durationMin} min · v{l.version}</span>
          <StatusBadge status={lessonStatus(l)} />
          {canEdit && <MoveButtons label={l.title} first={i === 0} last={i === lessons.length - 1} onUp={() => move(l.id, -1)} onDown={() => move(l.id, 1)} />}
        </li>
      ))}
      {canEdit && (
        <li className="py-1">
          <AddInline label="Add lesson" onAdd={(t) => createLesson(topicId, t)} />
        </li>
      )}
    </ul>
  );
}

function TopicList({ strandId, topics, canEdit }: { strandId: string; topics: Tree["strands"][number]["topics"]; canEdit: boolean }) {
  const { move, dragProps, dragId, overId } = useReorderable(
    topics.map((t) => ({ id: t.topic.id })),
    "topic",
    strandId,
    canEdit,
  );
  const [open, setOpen] = React.useState<Record<string, boolean>>({});
  return (
    <ul className="ml-6 border-l border-line pl-3">
      {topics.map(({ topic, lessons }, i) => {
        const isOpen = open[topic.id] ?? true;
        return (
          <li key={topic.id} {...dragProps(topic.id)} className={cn(dragId === topic.id && "opacity-40")}>
            <div className={cn("group flex items-center gap-2 rounded-md py-1.5 pr-1", overId === topic.id && dragId !== topic.id && "bg-primary-soft")}>
              {canEdit && <GripVertical className="size-4 shrink-0 cursor-grab text-slate/60" aria-hidden />}
              <button type="button" onClick={() => setOpen({ ...open, [topic.id]: !isOpen })} aria-expanded={isOpen} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
                {isOpen ? <ChevronDown className="size-4 shrink-0 text-slate" aria-hidden /> : <ChevronRight className="size-4 shrink-0 text-slate" aria-hidden />}
                <span className="truncate font-medium text-ink">{topic.title}</span>
                <span className="text-xs text-slate">Topic · {lessons.length} lessons</span>
              </button>
              {canEdit && <MoveButtons label={topic.title} first={i === 0} last={i === topics.length - 1} onUp={() => move(topic.id, -1)} onDown={() => move(topic.id, 1)} />}
            </div>
            {isOpen && <LessonList topicId={topic.id} lessons={lessons} canEdit={canEdit} />}
          </li>
        );
      })}
      {canEdit && (
        <li className="py-1">
          <AddInline label="Add topic" onAdd={(t) => createTopic(strandId, t)} />
        </li>
      )}
    </ul>
  );
}

export function CourseTree({ tree, canEdit, defaultOpen = true }: { tree: Tree; canEdit: boolean; defaultOpen?: boolean }) {
  const { course, strands } = tree;
  const { move, dragProps, dragId, overId } = useReorderable(
    strands.map((s) => ({ id: s.strand.id })),
    "strand",
    course.id,
    canEdit,
  );
  const [open, setOpen] = React.useState<Record<string, boolean>>({});
  return (
    <div role="tree" aria-label={`${course.title} structure`} className="text-[15px]">
      <div className="flex items-center gap-2 py-1 text-sm text-slate">
        <span className="font-semibold text-ink">{yearLabel(course.yearGroup)}</span> ›<span>{course.subject}</span>
      </div>
      <ul className="border-l border-line pl-3">
        {strands.map(({ strand, topics }, i) => {
          const isOpen = open[strand.id] ?? defaultOpen;
          return (
            <li key={strand.id} {...dragProps(strand.id)} className={cn(dragId === strand.id && "opacity-40")}>
              <div className={cn("group flex items-center gap-2 rounded-md py-1.5 pr-1", overId === strand.id && dragId !== strand.id && "bg-primary-soft")}>
                {canEdit && <GripVertical className="size-4 shrink-0 cursor-grab text-slate/60" aria-hidden />}
                <button type="button" onClick={() => setOpen({ ...open, [strand.id]: !isOpen })} aria-expanded={isOpen} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
                  {isOpen ? <ChevronDown className="size-4 shrink-0 text-slate" aria-hidden /> : <ChevronRight className="size-4 shrink-0 text-slate" aria-hidden />}
                  <span className="truncate font-semibold text-ink">{strand.title}</span>
                  <span className="text-xs text-slate">Strand</span>
                </button>
                {canEdit && <MoveButtons label={strand.title} first={i === 0} last={i === strands.length - 1} onUp={() => move(strand.id, -1)} onDown={() => move(strand.id, 1)} />}
              </div>
              {isOpen && <TopicList strandId={strand.id} topics={topics} canEdit={canEdit} />}
            </li>
          );
        })}
        {canEdit && (
          <li className="py-1">
            <AddInline label="Add strand" onAdd={(t) => createStrand(course.id, t)} />
          </li>
        )}
      </ul>
    </div>
  );
}
