"use client";
/**
 * Staff data table: search, column filters, sort, pagination, bulk select, row click,
 * filters persisted in the URL query (?q=&status=&page=), stacked rows on mobile.
 */
import * as React from "react";
import { flexRender, type RowData, type RowSelectionState, type SortingState } from "@tanstack/react-table";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useLegacyTable,
  type LegacyColumnDef as ColumnDef,
} from "@tanstack/react-table/legacy";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Checkbox, Input, NativeSelect } from "@/components/ui";

export interface TableFilter<T> {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  value: (row: T) => string;
}

function readQuery(): URLSearchParams {
  if (typeof window === "undefined") return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}
function writeQuery(params: Record<string, string | undefined>) {
  const q = readQuery();
  Object.entries(params).forEach(([k, v]) => (v ? q.set(k, v) : q.delete(k)));
  const s = q.toString();
  const next = `${window.location.pathname}${s ? `?${s}` : ""}${window.location.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next !== current) window.history.replaceState(window.history.state, "", next);
}

export function DataTable<T extends RowData>({
  data,
  columns,
  filters = [],
  searchText,
  searchPlaceholder = "Search…",
  getRowId,
  onRowClick,
  bulkActions,
  mobileRow,
  pageSize = 10,
  emptyText = "Nothing matches these filters.",
  initialSort,
  toolbarExtra,
  label,
}: {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  filters?: TableFilter<T>[];
  searchText: (row: T) => string;
  searchPlaceholder?: string;
  getRowId: (row: T) => string;
  onRowClick?: (row: T) => void;
  bulkActions?: (rows: T[], clear: () => void) => React.ReactNode;
  mobileRow?: (row: T) => React.ReactNode;
  pageSize?: number;
  emptyText?: string;
  initialSort?: SortingState;
  toolbarExtra?: React.ReactNode;
  label: string;
}) {
  const [q, setQ] = React.useState(() => readQuery().get("q") ?? "");
  const [filterVals, setFilterVals] = React.useState<Record<string, string>>(() => {
    const p = readQuery();
    const fv: Record<string, string> = {};
    filters.forEach((f) => {
      const v = p.get(f.id);
      if (v) fv[f.id] = v;
    });
    return fv;
  });
  const [sorting, setSorting] = React.useState<SortingState>(initialSort ?? []);
  const [rawPage, setPageIndex] = React.useState(() => {
    const pg = Number(readQuery().get("page") ?? "1");
    return Number.isFinite(pg) && pg > 0 ? pg - 1 : 0;
  });
  const [selection, setSelection] = React.useState<RowSelectionState>({});

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return data.filter(
      (row) =>
        (!needle || searchText(row).toLowerCase().includes(needle)) &&
        filters.every((f) => !filterVals[f.id] || f.value(row) === filterVals[f.id]),
    );
  }, [data, q, filterVals, filters, searchText]);

  const pageIndex = Math.min(rawPage, Math.max(0, Math.ceil(filtered.length / pageSize) - 1));

  React.useEffect(() => {
    writeQuery({ q: q || undefined, page: pageIndex > 0 ? String(pageIndex + 1) : undefined, ...Object.fromEntries(filters.map((f) => [f.id, filterVals[f.id] || undefined])) });
  }, [q, filterVals, pageIndex, filters]);


  const selectCol: ColumnDef<T, unknown> = {
    id: "_select",
    enableSorting: false,
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all rows on this page"
        checked={table.getIsAllPageRowsSelected()}
        onChange={(e) => table.toggleAllPageRowsSelected(e.target.checked)}
        onClick={(e) => e.stopPropagation()}
      />
    ),
    cell: ({ row }) => (
      <Checkbox aria-label="Select row" checked={row.getIsSelected()} onChange={(e) => row.toggleSelected(e.target.checked)} onClick={(e) => e.stopPropagation()} />
    ),
  };

  const table = useLegacyTable<T>({
    data: filtered,
    columns: bulkActions ? [selectCol, ...columns] : columns,
    state: { sorting, rowSelection: selection, pagination: { pageIndex, pageSize } },
    onSortingChange: setSorting,
    onRowSelectionChange: setSelection,
    onPaginationChange: (u) => {
      const next = typeof u === "function" ? u({ pageIndex, pageSize }) : u;
      setPageIndex(next.pageIndex);
    },
    getRowId: (r) => getRowId(r),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: !!bulkActions,
  });

  const pageCount = Math.max(1, table.getPageCount());

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);
  const anyFilter = q || Object.values(filterVals).some(Boolean);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPageIndex(0);
            }}
            placeholder={searchPlaceholder}
            aria-label={`Search ${label}`}
            className="h-10 pl-9"
          />
        </div>
        {filters.map((f) => (
          <NativeSelect
            key={f.id}
            aria-label={f.label}
            value={filterVals[f.id] ?? ""}
            onChange={(e) => {
              setFilterVals((v) => ({ ...v, [f.id]: e.target.value }));
              setPageIndex(0);
            }}
            className="h-10 w-auto min-w-[9rem]"
          >
            <option value="">{f.label}: all</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        ))}
        {anyFilter && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              setFilterVals({});
              setPageIndex(0);
            }}
          >
            <X className="size-4" aria-hidden /> Clear
          </Button>
        )}
        {toolbarExtra && <div className="ml-auto flex gap-2">{toolbarExtra}</div>}
      </div>

      {bulkActions && selectedRows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-staff)] bg-primary-soft px-3 py-2 text-sm" role="region" aria-label="Bulk actions">
          <span className="font-semibold text-primary">{selectedRows.length} selected</span>
          {bulkActions(selectedRows, () => setSelection({}))}
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {filtered.length} {label} shown
      </p>

      {/* desktop table */}
      <div className={cn("overflow-x-auto rounded-[var(--radius-staff)] border border-line bg-white", mobileRow && "hidden md:block")}>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{label}</caption>
          <thead className="border-b border-line bg-[#fafafe] text-xs uppercase tracking-wide text-slate">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => {
                  const sortable = h.column.getCanSort() && h.column.id !== "_select";
                  const dir = h.column.getIsSorted();
                  return (
                    <th
                      key={h.id}
                      scope="col"
                      className={cn("whitespace-nowrap px-3 py-2.5 font-semibold", h.column.id === "_select" && "w-10")}
                      aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined}
                    >
                      {sortable ? (
                        <button className="inline-flex items-center gap-1 hover:text-ink" onClick={h.column.getToggleSortingHandler()}>
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          {dir === "asc" ? <ArrowUp className="size-3.5" aria-hidden /> : dir === "desc" ? <ArrowDown className="size-3.5" aria-hidden /> : <ArrowUpDown className="size-3.5 opacity-40" aria-hidden />}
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
          <tbody className="divide-y divide-line">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={cn("transition-colors", onRowClick && "cursor-pointer hover:bg-lavender", row.getIsSelected() && "bg-primary-soft/50")}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === "Enter") onRowClick(row.original);
                      }
                    : undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-3 py-2.5 align-middle text-ink">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
            {table.getRowModel().rows.length === 0 && (
              <tr>
                <td colSpan={table.getAllColumns().length} className="px-3 py-10 text-center text-slate">
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* mobile stacked rows */}
      {mobileRow && (
        <ul className="divide-y divide-line border-y border-line md:hidden">
          {table.getRowModel().rows.map((row) => (
            <li key={row.id}>
              <button className="flex w-full items-start gap-3 py-3 text-left" onClick={onRowClick ? () => onRowClick(row.original) : undefined}>
                {mobileRow(row.original)}
              </button>
            </li>
          ))}
          {table.getRowModel().rows.length === 0 && <li className="py-8 text-center text-slate">{emptyText}</li>}
        </ul>
      )}

      <div className="flex items-center justify-between text-sm text-slate">
        <span className="tabular">
          {filtered.length === 0 ? "0" : `${pageIndex * pageSize + 1}–${Math.min(filtered.length, (pageIndex + 1) * pageSize)}`} of {filtered.length}
        </span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="tabular">
            Page {pageIndex + 1} of {pageCount}
          </span>
          <Button variant="ghost" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page">
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
