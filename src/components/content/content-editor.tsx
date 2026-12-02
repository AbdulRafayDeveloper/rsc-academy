"use client";
/**
 * Lesson content editor for admins: formatting toolbar + Write / Preview.
 * Stores the safe Markdown subset that LessonContent renders, so the preview is exactly what a child sees.
 */
import * as React from "react";
import { Bold, Eye, Heading2, Heading3, Italic, Lightbulb, List, ListChecks, ListOrdered, PencilLine, Table } from "lucide-react";
import { cn } from "@/lib/utils";
import { LessonContent } from "./lesson-content";

type Action = { label: string; icon: React.ComponentType<{ className?: string }>; run: (sel: string) => { text: string; block?: boolean } };

const ACTIONS: Action[] = [
  { label: "Heading", icon: Heading2, run: (s) => ({ text: `## ${s || "Heading"}`, block: true }) },
  { label: "Subheading", icon: Heading3, run: (s) => ({ text: `### ${s || "Subheading"}`, block: true }) },
  { label: "Bold", icon: Bold, run: (s) => ({ text: `**${s || "bold text"}**` }) },
  { label: "Italic", icon: Italic, run: (s) => ({ text: `*${s || "italic text"}*` }) },
  { label: "Bullet list", icon: List, run: (s) => ({ text: (s || "First point\nSecond point").split("\n").map((l) => `- ${l}`).join("\n"), block: true }) },
  { label: "Numbered list", icon: ListOrdered, run: (s) => ({ text: (s || "First step\nSecond step").split("\n").map((l, i) => `${i + 1}. ${l}`).join("\n"), block: true }) },
  { label: "Table", icon: Table, run: () => ({ text: "| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |", block: true }) },
  { label: "Tip", icon: Lightbulb, run: (s) => ({ text: `> Tip: ${s || "A helpful hint for the child."}`, block: true }) },
  { label: "Answers section", icon: ListChecks, run: () => ({ text: "## Check your answers\n1. Answer one\n2. Answer two", block: true }) },
];

export function ContentEditor({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = React.useState<"write" | "preview">("write");

  const apply = (a: Action) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const sel = value.slice(s, e);
    const { text, block } = a.run(sel);
    const before = value.slice(0, s);
    const after = value.slice(e);
    const pre = block && before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const post = block && after && !after.startsWith("\n") ? "\n\n" : "";
    const next = before + pre + text + post + after;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = (before + pre + text).length;
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="overflow-hidden rounded-[var(--radius-staff)] border border-line bg-white focus-within:border-primary">
      <div className="flex flex-wrap items-center gap-1 border-b border-line bg-lavender/60 px-2 py-1.5">
        <div className="mr-2 inline-flex rounded-lg bg-white p-0.5 text-sm font-semibold" role="group" aria-label="Editor mode">
          {(["write", "preview"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1", mode === m ? "bg-primary-soft text-primary" : "text-slate hover:text-ink")}
            >
              {m === "write" ? <PencilLine className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
              {m === "write" ? "Write" : "Preview"}
            </button>
          ))}
        </div>
        {mode === "write" &&
          ACTIONS.map((a) => (
            <button
              key={a.label}
              type="button"
              disabled={disabled}
              onClick={() => apply(a)}
              title={a.label}
              aria-label={a.label}
              className="grid size-8 place-items-center rounded-md text-slate hover:bg-white hover:text-ink disabled:opacity-40"
            >
              <a.icon className="size-4" />
            </button>
          ))}
      </div>
      {mode === "write" ? (
        <textarea
          id={id}
          ref={ref}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          rows={22}
          spellCheck
          className="block w-full resize-y bg-white px-4 py-3 font-mono text-[13.5px] leading-relaxed text-ink outline-none"
          placeholder={"## What you'll learn\nI can …\n\n## Learn\nExplain the idea with a worked example.\n\n## Your turn\n1. …\n\n## Check your answers\n1. …"}
        />
      ) : (
        <div className="max-h-[38rem] overflow-y-auto bg-[#f7f6ff] p-5 font-kid">
          {value.trim() ? <LessonContent source={value} /> : <p className="text-slate">Nothing to preview yet.</p>}
        </div>
      )}
    </div>
  );
}
