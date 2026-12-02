/**
 * Renders lesson text written in a small, safe Markdown subset. No HTML is ever injected.
 *   ## Heading / ### Subheading
 *   **bold**, *italic*
 *   - bullet list, 1. numbered list
 *   | table | rows |  (first row = header, second row = --- separator)
 *   > Tip callout
 * Used on the child's lesson page and in the admin lesson editor preview.
 */
import * as React from "react";
import { Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

type Block =
  | { kind: "h2" | "h3" | "p" | "tip"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] };

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

export function parseLessonContent(src: string): Block[] {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) {
      i++;
      continue;
    }
    if (t.startsWith("### ")) out.push({ kind: "h3", text: t.slice(4) });
    else if (t.startsWith("## ")) out.push({ kind: "h2", text: t.slice(3) });
    else if (t.startsWith("> ")) out.push({ kind: "tip", text: t.slice(2).replace(/^Tip:\s*/i, "") });
    else if (t.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const r = cells(lines[i]);
        if (!r.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(r);
        i++;
      }
      out.push({ kind: "table", head: rows[0] ?? [], rows: rows.slice(1) });
      continue;
    } else if (/^- /.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^- /.test(lines[i].trim())) items.push(lines[i++].trim().slice(2));
      out.push({ kind: "ul", items });
      continue;
    } else if (/^\d+\. /.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i].trim())) items.push(lines[i++].trim().replace(/^\d+\. /, ""));
      out.push({ kind: "ol", items });
      continue;
    } else out.push({ kind: "p", text: t });
    i++;
  }
  return out;
}

/** **bold** and *italic* only. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, k) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <strong key={k} className="font-bold text-ink">
            {p.slice(2, -2)}
          </strong>
        ) : p.startsWith("*") && p.endsWith("*") && p.length > 2 ? (
          <em key={k}>{p.slice(1, -1)}</em>
        ) : (
          <React.Fragment key={k}>{p}</React.Fragment>
        ),
      )}
    </>
  );
}

/** A "## Check your answers" section is hidden behind a button so children try first. */
export function LessonContent({ source, className }: { source: string; className?: string }) {
  const blocks = React.useMemo(() => parseLessonContent(source), [source]);
  const isAnswers = (b: Block) => b.kind === "h2" && /check your answers/i.test(b.text);
  const start = blocks.findIndex(isAnswers);
  if (start < 0) return <Blocks blocks={blocks} className={className} />;
  let end = blocks.findIndex((b, k) => k > start && b.kind === "h2");
  if (end < 0) end = blocks.length;
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <Blocks blocks={blocks.slice(0, start)} />
      <details className="group mt-4 rounded-2xl border-2 border-mint/40 bg-mint-soft/50 px-4 py-3">
        <summary className="cursor-pointer list-none text-xl font-bold text-mint-text">
          <span className="group-open:hidden">Show the answers</span>
          <span className="hidden group-open:inline">Answers</span>
        </summary>
        <Blocks blocks={blocks.slice(start + 1, end)} className="mt-3" />
      </details>
      <Blocks blocks={blocks.slice(end)} />
    </div>
  );
}

function Blocks({ blocks, className }: { blocks: Block[]; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 text-lg leading-relaxed text-ink", className)}>
      {blocks.map((b, k) => {
        switch (b.kind) {
          case "h2":
            return (
              <h2 key={k} className="mt-5 font-display text-2xl font-bold text-ink first:mt-0">
                <Inline text={b.text} />
              </h2>
            );
          case "h3":
            return (
              <h3 key={k} className="mt-2 text-xl font-bold text-primary">
                <Inline text={b.text} />
              </h3>
            );
          case "p":
            return (
              <p key={k}>
                <Inline text={b.text} />
              </p>
            );
          case "tip":
            return (
              <p key={k} className="flex gap-3 rounded-2xl bg-sun-soft px-4 py-3">
                <Lightbulb className="mt-1 size-5 shrink-0 text-amber-text" aria-hidden />
                <span>
                  <strong className="font-bold">Tip: </strong>
                  <Inline text={b.text} />
                </span>
              </p>
            );
          case "ul":
            return (
              <ul key={k} className="ml-6 list-disc space-y-1">
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Inline text={it} />
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={k} className="ml-6 list-decimal space-y-1">
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Inline text={it} />
                  </li>
                ))}
              </ol>
            );
          case "table":
            return (
              <div key={k} className="overflow-x-auto">
                <table className="min-w-full border-collapse overflow-hidden rounded-2xl text-base tabular">
                  <thead>
                    <tr>
                      {b.head.map((h, j) => (
                        <th key={j} className="border border-[#dcdbf0] bg-primary-soft px-3 py-2 text-left font-bold text-ink">
                          <Inline text={h} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j} className="bg-white">
                        {r.map((c, m) => (
                          <td key={m} className="border border-[#dcdbf0] px-3 py-2">
                            <Inline text={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
