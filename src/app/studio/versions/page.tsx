"use client";
import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, FilePen, Pencil, Rocket, Search, Send, XCircle } from "lucide-react";
import { EmptyState, ErrorState, Input, NativeSelect, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { ChildQuestionPreview } from "@/components/studio/common";
import { useService } from "@/lib/hooks";
import { getQuestionVersions, listVersionedItems, listVersionHistory } from "@/lib/services/versions";
import { cn, formatDateTime } from "@/lib/utils";
import type { ContentKind } from "@/types";

const ACTION = {
  created: { icon: FilePen, label: "Created", cls: "text-slate" },
  edited: { icon: Pencil, label: "Edited", cls: "text-primary" },
  submitted: { icon: Send, label: "Submitted", cls: "text-[#0b5f86]" },
  approved: { icon: CheckCircle2, label: "Approved", cls: "text-mint-text" },
  rejected: { icon: XCircle, label: "Rejected", cls: "text-amber-text" },
  published: { icon: Rocket, label: "Published", cls: "text-mint-text" },
} as const;

const hrefFor = (kind: ContentKind, id: string) =>
  kind === "question" ? `/studio/questions/${id}` : kind === "lesson" ? `/studio/lessons/${id}` : kind === "assessment" ? `/studio/builder/${id}` : `/studio/courses/${id}`;

function VersionsInner() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const item = params.get("item") ?? "";
  const kind = (params.get("kind") ?? "") as ContentKind | "";
  const [q, setQ] = React.useState("");
  const { data, error, loading, reload } = useService(() => listVersionHistory({ itemId: item || undefined, kind: kind || undefined, q }), [item, kind, q]);
  const versioned = useService(listVersionedItems);

  const setParam = (k: string, v: string) => {
    const n = new URLSearchParams(params.toString());
    if (v) n.set(k, v);
    else n.delete(k);
    router.replace(`${pathname}${n.toString() ? `?${n}` : ""}`, { scroll: false });
  };

  return (
    <>
      <PageHeader
        title="Version History"
        description="Who changed what and when. Old test attempts keep the answer key they were marked with."
      />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search history</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search item or change" className="h-10 pl-9 text-sm" />
            </label>
            <NativeSelect aria-label="Kind" value={kind} onChange={(e) => setParam("kind", e.target.value)} className="h-10 text-sm sm:w-44">
              <option value="">All content</option>
              <option value="question">Questions</option>
              <option value="lesson">Lessons</option>
              <option value="assessment">Quizzes & mocks</option>
              <option value="course">Courses</option>
            </NativeSelect>
          </div>
          {item && (
            <p className="mb-4 flex items-center gap-2 text-sm">
              Showing <strong>{item}</strong>
              <button onClick={() => setParam("item", "")} className="font-semibold text-primary hover:underline">
                Show all
              </button>
            </p>
          )}
          {item.startsWith("Q-") && <QuestionVersions id={item} />}
          <SectionTitle>Timeline</SectionTitle>
          {loading ? (
            <PageSkeleton rows={6} />
          ) : error || !data ? (
            <ErrorState error={error ?? "Could not load"} onRetry={reload} />
          ) : data.length === 0 ? (
            <EmptyState title="No changes found" />
          ) : (
            <ol className="relative ml-3 border-l border-line">
              {data.slice(0, 150).map(({ entry, title, byName }) => {
                const a = ACTION[entry.action];
                const Icon = a.icon;
                return (
                  <li key={entry.id} className="relative pb-5 pl-6">
                    <span className="absolute -left-[11px] top-0.5 grid size-[22px] place-items-center rounded-full bg-white ring-1 ring-line">
                      <Icon className={cn("size-3.5", a.cls)} aria-hidden />
                    </span>
                    <div className="text-sm">
                      <span className={cn("font-semibold", a.cls)}>{a.label}</span> <span className="text-slate">v{entry.version} ·</span>{" "}
                      <button onClick={() => setParam("item", entry.itemId)} className="font-medium text-ink hover:text-primary hover:underline">
                        {title}
                      </button>
                    </div>
                    <div className="text-xs text-slate">
                      {byName} · {formatDateTime(entry.at)} · {entry.summary} ·{" "}
                      <Link href={hrefFor(entry.kind, entry.itemId)} className="text-primary hover:underline">
                        open
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
        <aside>
          <SectionTitle>Items with several versions</SectionTitle>
          {versioned.data?.length ? (
            <ul className="divide-y divide-line text-sm">
              {versioned.data.map((v) => (
                <li key={v.id}>
                  <button
                    onClick={() => setParam("item", v.id)}
                    className={cn("w-full py-2.5 text-left hover:text-primary", item === v.id && "font-semibold text-primary")}
                  >
                    <span className="line-clamp-2">{v.title}</span>
                    <span className="text-xs text-slate">
                      {v.versions} versions · live v{v.live ?? "none"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate">No item has more than one version yet.</p>
          )}
        </aside>
      </div>
    </>
  );
}

function QuestionVersions({ id }: { id: string }) {
  const { data, error } = useService(() => getQuestionVersions(id), [id]);
  const [view, setView] = React.useState<number | null>(null);
  if (error) return <ErrorState error={error} />;
  if (!data) return <PageSkeleton rows={2} />;
  return (
    <section className="mb-10">
      <SectionTitle>Versions of {id}</SectionTitle>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-slate">
            <tr className="border-b border-line">
              <th className="py-2 pr-3">Version</th>
              <th className="py-2 pr-3">Answer</th>
              <th className="py-2 pr-3">Edited</th>
              <th className="py-2 pr-3">Attempts marked with it</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {data.versions.map((v) => {
              const ver = v.version;
              const answer =
                data.question.type === "numeric" ? `${ver.numericAnswer}${ver.unit ? ` ${ver.unit}` : ""}` : ver.correct.map((i) => ver.options[i]).join(", ");
              return (
                <React.Fragment key={ver.version}>
                  <tr className="border-b border-line align-top">
                    <td className="py-2.5 pr-3 font-semibold">
                      v{ver.version}{" "}
                      {v.isLive && <span className="ml-1 rounded bg-mint-soft px-1.5 text-xs text-mint-text">Live</span>}
                      {v.isPending && <span className="ml-1 rounded bg-sky-soft px-1.5 text-xs text-[#0b5f86]">Pending</span>}
                    </td>
                    <td className="py-2.5 pr-3">{answer}</td>
                    <td className="py-2.5 pr-3 text-slate">
                      {v.editorName}
                      <br />
                      {formatDateTime(ver.editedAt)}
                    </td>
                    <td className="py-2.5 pr-3">
                      {v.attemptCount === 0 ? (
                        <span className="text-slate">None</span>
                      ) : (
                        <details>
                          <summary className="cursor-pointer text-primary">{v.attemptCount} attempts</summary>
                          <ul className="mt-1 text-xs text-slate">
                            {v.attempts.map((a) => (
                              <li key={a.id}>
                                {a.child} · {a.assessment} · {formatDateTime(a.at)} · {a.correct ? "correct" : "incorrect"} (marked with v{ver.version})
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      <button className="font-semibold text-primary hover:underline" onClick={() => setView(view === ver.version ? null : ver.version)} aria-expanded={view === ver.version}>
                        {view === ver.version ? "Hide" : "View version"}
                      </button>
                    </td>
                  </tr>
                  {view === ver.version && (
                    <tr>
                      <td colSpan={5} className="py-3">
                        <ChildQuestionPreview type={data.question.type} version={ver} showAnswer />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function VersionsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <VersionsInner />
    </Suspense>
  );
}
