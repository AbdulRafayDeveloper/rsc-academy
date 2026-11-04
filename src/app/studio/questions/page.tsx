"use client";
import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { flexRender, type RowSelectionState, type SortingState } from "@tanstack/react-table";
import {
  legacyCreateColumnHelper,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useLegacyTable,
} from "@tanstack/react-table/legacy";
import { ArrowDownUp, ChevronLeft, ChevronRight, FilePlus2, Search, Send, X } from "lucide-react";
import { toast } from "sonner";
import { Button, EmptyState, ErrorState, Input, NativeSelect, PageHeader, PageSkeleton } from "@/components/ui";
import { DIFFICULTY_LABEL, StatusBadge, TYPE_LABEL, yearLabel } from "@/components/studio/common";
import { useService, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { listQuestions, submitManyForReview, type QuestionRow } from "@/lib/services/content-workflow";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const col = legacyCreateColumnHelper<QuestionRow>();
const PAGE_SIZE = 12;

function QuestionBank() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { data, error, loading, reload } = useService(listQuestions);
  const session = useSession();
  const staff = useDemoStore((s) => s.db.staff);
  const topics = useDemoStore((s) => s.db.topics);
  const me = session.kind === "staff" ? staff.find((u) => u.id === session.staffId) : undefined;
  const isAuthor = !!me && can(me.roles, "studio.author");

  const f = {
    q: params.get("q") ?? "",
    year: params.get("year") ?? "",
    topic: params.get("topic") ?? "",
    type: params.get("type") ?? "",
    difficulty: params.get("difficulty") ?? "",
    status: params.get("status") ?? "",
    sort: params.get("sort") ?? "id",
    dir: params.get("dir") ?? "asc",
    page: Number(params.get("page") ?? "1") || 1,
  };

  const setParam = React.useCallback(
    (patch: Record<string, string | number | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === "" || (k === "page" && v === 1)) next.delete(k);
        else next.set(k, String(v));
      }
      if (!("page" in patch)) next.delete("page");
      router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );

  const [selection, setSelection] = React.useState<RowSelectionState>({});
  const [search, setSearch] = React.useState(f.q);
  // Keep the box in sync when the URL changes elsewhere (e.g. "Clear filters")
  const [syncedQ, setSyncedQ] = React.useState(f.q);
  if (syncedQ !== f.q) {
    setSyncedQ(f.q);
    setSearch(f.q);
  }
  React.useEffect(() => {
    const t = setTimeout(() => search !== f.q && setParam({ q: search }), 250);
    return () => clearTimeout(t);
  }, [search, f.q, setParam]);

  const filtered = React.useMemo(() => {
    const q = f.q.toLowerCase();
    return (data ?? []).filter(
      (r) =>
        (!q || r.id.toLowerCase().includes(q) || r.prompt.toLowerCase().includes(q) || r.topicTitle.toLowerCase().includes(q)) &&
        (!f.year || String(r.yearGroup) === f.year) &&
        (!f.topic || r.topicId === f.topic) &&
        (!f.type || r.type === f.type) &&
        (!f.difficulty || String(r.difficulty) === f.difficulty) &&
        (!f.status || r.status === f.status),
    );
  }, [data, f.q, f.year, f.topic, f.type, f.difficulty, f.status]);

  const sorting: SortingState = [{ id: f.sort, desc: f.dir === "desc" }];

  const columns = React.useMemo(
    () => [
      col.display({
        id: "select",
        header: ({ table }) => (
          <input
            type="checkbox"
            className="size-4 accent-[var(--primary)]"
            aria-label="Select all on this page"
            checked={table.getIsAllPageRowsSelected()}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            className="size-4 accent-[var(--primary)]"
            aria-label={`Select ${row.original.id}`}
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
          />
        ),
      }),
      col.accessor("id", { header: "ID", cell: (c) => <span className="font-mono text-xs font-semibold text-ink">{c.getValue()}</span> }),
      col.accessor("prompt", {
        header: "Question",
        cell: (c) => (
          <Link href={`/studio/questions/${c.row.original.id}`} className="line-clamp-2 font-medium text-ink hover:text-primary hover:underline">
            {c.getValue()}
          </Link>
        ),
      }),
      col.accessor((r) => String(r.yearGroup), { id: "year", header: "Year", cell: (c) => yearLabel(c.getValue()) }),
      col.accessor("topicTitle", { header: "Topic" }),
      col.accessor("type", { header: "Type", cell: (c) => TYPE_LABEL[c.getValue()] }),
      col.accessor("difficulty", { header: "Difficulty", cell: (c) => DIFFICULTY_LABEL[c.getValue()] }),
      col.accessor("marks", { header: "Marks", cell: (c) => <span className="tabular">{c.getValue()}</span> }),
      col.accessor("currentVersion", {
        header: "Version",
        cell: (c) => (
          <span className="tabular text-xs">
            v{c.getValue()}
            {c.row.original.publishedVersion && c.row.original.publishedVersion !== c.getValue() ? (
              <span className="text-slate"> (live v{c.row.original.publishedVersion})</span>
            ) : null}
          </span>
        ),
      }),
      col.accessor("status", { header: "Status", cell: (c) => <StatusBadge status={c.getValue()} /> }),
    ],
    [],
  );

  const table = useLegacyTable({
    data: filtered,
    // column helper unions are wider than the legacy ColumnDef type in v9; runtime shape is identical
    columns: columns as never,
    state: { sorting, rowSelection: selection, pagination: { pageIndex: f.page - 1, pageSize: PAGE_SIZE } },
    getRowId: (r) => r.id,
    onRowSelectionChange: setSelection,
    enableRowSelection: true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: false,
  });

  if (loading) return <PageSkeleton rows={8} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const selectedIds = Object.keys(selection).filter((k) => selection[k]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const sortBy = (id: string) => setParam({ sort: id, dir: f.sort === id && f.dir === "asc" ? "desc" : "asc" });
  const activeFilters = ["q", "year", "topic", "type", "difficulty", "status"].filter((k) => params.get(k));
  const topicChoices = topics.filter((t) => !f.year || t.courseId === (f.year === "11plus" ? "c-11plus" : `c-y${f.year}`));

  const bulkSubmit = async () => {
    const res = await submitManyForReview(selectedIds.map((id) => ({ kind: "question" as const, itemId: id })));
    if (res.submitted) toast.success(`${res.submitted} question${res.submitted === 1 ? "" : "s"} sent for review`);
    if (res.skipped.length) toast.warning(`${res.skipped.length} skipped`, { description: res.skipped.slice(0, 3).join("\n") });
    setSelection({});
  };

  return (
    <>
      <PageHeader
        title="Question Bank"
        description={`${data?.length ?? 0} questions. Single choice, multiple choice and number answers, all marked automatically.`}
        actions={
          isAuthor && (
            <Link href="/studio/questions/new">
              <Button>
                <FilePlus2 className="size-4" aria-hidden /> New question
              </Button>
            </Link>
          )
        }
      />

      {/* Filters */}
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(5,minmax(0,1fr))]" role="search">
        <label className="relative">
          <span className="sr-only">Search questions</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search ID, wording or topic" className="h-10 pl-9 text-sm" />
        </label>
        <NativeSelect aria-label="Year" value={f.year} onChange={(e) => setParam({ year: e.target.value, topic: null })} className="h-10 text-sm">
          <option value="">All years</option>
          <option value="3">Year 3</option>
          <option value="4">Year 4</option>
          <option value="5">Year 5</option>
          <option value="11plus">11+</option>
        </NativeSelect>
        <NativeSelect aria-label="Topic" value={f.topic} onChange={(e) => setParam({ topic: e.target.value })} className="h-10 text-sm">
          <option value="">All topics</option>
          {topicChoices.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Type" value={f.type} onChange={(e) => setParam({ type: e.target.value })} className="h-10 text-sm">
          <option value="">All types</option>
          <option value="single">Single choice</option>
          <option value="multiple">Multiple choice</option>
          <option value="numeric">Number answer</option>
        </NativeSelect>
        <NativeSelect aria-label="Difficulty" value={f.difficulty} onChange={(e) => setParam({ difficulty: e.target.value })} className="h-10 text-sm">
          <option value="">Any difficulty</option>
          <option value="1">Easy</option>
          <option value="2">Medium</option>
          <option value="3">Hard</option>
        </NativeSelect>
        <NativeSelect aria-label="Status" value={f.status} onChange={(e) => setParam({ status: e.target.value })} className="h-10 text-sm">
          <option value="">Any status</option>
          <option value="draft">Draft</option>
          <option value="in_review">In review</option>
          <option value="published">Published</option>
          <option value="rejected">Changes needed</option>
        </NativeSelect>
      </div>

      <div className="mb-3 flex min-h-10 flex-wrap items-center gap-3 text-sm">
        <span className="text-slate" aria-live="polite">
          {filtered.length} result{filtered.length === 1 ? "" : "s"}
        </span>
        {activeFilters.length > 0 && (
          <button onClick={() => router.replace(pathname)} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
            <X className="size-3.5" aria-hidden /> Clear filters
          </button>
        )}
        {selectedIds.length > 0 && (
          <div className="ml-auto flex items-center gap-2 rounded-[var(--radius-staff)] bg-primary-soft px-3 py-1.5">
            <span className="font-semibold text-primary">{selectedIds.length} selected</span>
            {isAuthor && (
              <Button size="sm" onClick={bulkSubmit}>
                <Send className="size-3.5" aria-hidden /> Submit for review
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setSelection({})}>
              Clear
            </Button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No questions match" body="Try removing a filter or searching for something else." />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-[var(--radius-staff)] border border-line bg-white md:block">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-lavender/70">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => {
                      const sortable = h.column.id !== "select";
                      const active = f.sort === h.column.id;
                      return (
                        <th
                          key={h.id}
                          scope="col"
                          aria-sort={active ? (f.dir === "asc" ? "ascending" : "descending") : undefined}
                          className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate"
                        >
                          {sortable ? (
                            <button onClick={() => sortBy(h.column.id)} className={cn("inline-flex items-center gap-1 hover:text-ink", active && "text-ink")}>
                              {flexRender(h.column.columnDef.header, h.getContext())}
                              <ArrowDownUp className={cn("size-3", active ? "opacity-100" : "opacity-40")} aria-hidden />
                            </button>
                          ) : (
                            flexRender(h.column.columnDef.header, h.getContext())
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((r) => (
                  <tr key={r.id} className={cn("border-t border-line align-top hover:bg-lavender/40", r.getIsSelected() && "bg-primary-soft/50")}>
                    {r.getVisibleCells().map((c) => (
                      <td key={c.id} className={cn("px-3 py-2.5", c.column.id === "prompt" ? "min-w-[16rem] max-w-md" : "whitespace-nowrap")}>
                        {flexRender(c.column.columnDef.cell, c.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Mobile: stacked rows */}
          <ul className="divide-y divide-line border-y border-line md:hidden">
            {table.getRowModel().rows.map((r) => {
              const q = r.original;
              return (
                <li key={q.id} className="flex gap-3 py-3">
                  <input
                    type="checkbox"
                    className="mt-1 size-5 accent-[var(--primary)]"
                    aria-label={`Select ${q.id}`}
                    checked={r.getIsSelected()}
                    onChange={r.getToggleSelectedHandler()}
                  />
                  <Link href={`/studio/questions/${q.id}`} className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">{q.id}</span>
                      <StatusBadge status={q.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 font-medium text-ink">{q.prompt}</p>
                    <p className="mt-1 text-xs text-slate">
                      {yearLabel(q.yearGroup)} · {q.topicTitle} · {TYPE_LABEL[q.type]} · {DIFFICULTY_LABEL[q.difficulty]}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>

          <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
            <span className="text-slate">
              Page {Math.min(f.page, pageCount)} of {pageCount}
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={f.page <= 1} onClick={() => setParam({ page: f.page - 1 })}>
                <ChevronLeft className="size-4" aria-hidden /> Previous
              </Button>
              <Button size="sm" variant="outline" disabled={f.page >= pageCount} onClick={() => setParam({ page: f.page + 1 })}>
                Next <ChevronRight className="size-4" aria-hidden />
              </Button>
            </div>
          </nav>
        </>
      )}
    </>
  );
}

export default function QuestionBankPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={8} />}>
      <QuestionBank />
    </Suspense>
  );
}
