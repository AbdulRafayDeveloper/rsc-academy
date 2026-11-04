"use client";
import * as React from "react";
import Link from "next/link";
import type { LegacyColumnDef as ColumnDef } from "@tanstack/react-table/legacy";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { useService } from "@/lib/hooks";
import { listLearners, unlockLearner } from "@/lib/services/admin";
import { Badge, Button, ErrorState, PageHeader, PageSkeleton } from "@/components/ui";
import { Avatar } from "@/components/brand";
import { DataTable } from "@/components/admin/data-table";
import { DL, Drawer, ReasonDialog } from "@/components/admin/common";
import { formatDate, formatDateTime } from "@/lib/utils";

type Row = Awaited<ReturnType<typeof listLearners>>[number];

export default function LearnersPage() {
  const { data, error, loading, reload } = useService(listLearners);
  const [sel, setSel] = React.useState<Row | null>(null);
  const [unlock, setUnlock] = React.useState<Row | null>(null);

  const columns = React.useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        accessorKey: "nickname",
        header: "Learner",
        cell: ({ row }) => (
          <span className="flex items-center gap-2.5">
            <Avatar id={row.original.avatarId} size={32} />
            <span className="font-semibold">{row.original.nickname}</span>
          </span>
        ),
      },
      { accessorKey: "yearGroup", header: "Year", cell: ({ row }) => `Year ${row.original.yearGroup}` },
      { accessorKey: "parentName", header: "Parent" },
      {
        id: "pin",
        header: "PIN",
        accessorFn: (r) => (r.lockedAt ? "locked" : "ok"),
        cell: ({ row }) =>
          row.original.lockedAt ? (
            <Badge tone="warning">
              <KeyRound className="size-3" aria-hidden /> Locked
            </Badge>
          ) : (
            <Badge tone="success">OK ({row.original.failedPinAttempts} wrong)</Badge>
          ),
      },
      {
        id: "assigned",
        header: "Assigned items",
        accessorFn: (r) => r.assigned.length,
        cell: ({ row }) => <span className="text-xs text-slate">{row.original.assigned.join(", ") || "Nothing assigned"}</span>,
      },
      { accessorKey: "attempts", header: "Attempts", cell: ({ row }) => <span className="tabular">{row.original.attempts}</span> },
      { accessorKey: "lessonsDone", header: "Lessons done", cell: ({ row }) => <span className="tabular">{row.original.lessonsDone}</span> },
    ],
    [],
  );

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;

  return (
    <>
      <PageHeader title="Learners" description="Children only have a nickname, year group and avatar. No surnames, schools, photos or emails are stored." />
      <DataTable<Row>
        label="learners"
        data={data}
        columns={columns}
        getRowId={(r) => r.id}
        searchText={(r) => `${r.nickname} ${r.parentName}`}
        searchPlaceholder="Search by nickname or parent…"
        onRowClick={setSel}
        filters={[
          { id: "year", label: "Year", options: [3, 4, 5, 6].map((y) => ({ value: String(y), label: `Year ${y}` })), value: (r) => String(r.yearGroup) },
          { id: "pin", label: "PIN", options: [{ value: "locked", label: "Locked" }, { value: "ok", label: "OK" }], value: (r) => (r.lockedAt ? "locked" : "ok") },
        ]}
        mobileRow={(r) => (
          <div className="flex w-full items-center gap-3">
            <Avatar id={r.avatarId} size={36} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{r.nickname}</div>
              <div className="text-sm text-slate">
                Year {r.yearGroup} · {r.parentName}
              </div>
            </div>
            {r.lockedAt && <Badge tone="warning">Locked</Badge>}
          </div>
        )}
      />
      <Drawer
        open={!!sel}
        onOpenChange={(v) => !v && setSel(null)}
        title={sel?.nickname}
        description={sel ? `Year ${sel.yearGroup} · ${sel.parentName}` : undefined}
        footer={
          sel && (
            <>
              <Link href={`/admin/parents/${sel.parentId}`}>
                <Button variant="ghost">Open parent</Button>
              </Link>
              {sel.lockedAt && (
                <Button onClick={() => setUnlock(sel)}>
                  <KeyRound className="size-4" aria-hidden /> Unlock PIN
                </Button>
              )}
            </>
          )
        }
      >
        {sel && (
          <>
            <div className="mb-5 flex items-center gap-3">
              <Avatar id={sel.avatarId} size={64} />
              <div>
                <div className="font-display text-xl font-bold">{sel.nickname}</div>
                {sel.goal && <div className="text-sm text-slate">{sel.goal}</div>}
              </div>
            </div>
            <DL
              items={[
                ["PIN status", sel.lockedAt ? `Locked since ${formatDateTime(sel.lockedAt)}` : `OK (${sel.failedPinAttempts} recent wrong attempts)`],
                ["Last login", formatDateTime(sel.lastLoginAt)],
                ["Profile created", formatDate(sel.createdAt)],
                ["Quiz/mock attempts", String(sel.attempts)],
                ["Lessons completed", String(sel.lessonsDone)],
                ["Assigned items", sel.assigned.join(", ") || "Nothing assigned"],
              ]}
            />
            <p className="mt-6 text-sm text-slate">Usually the parent resets a locked PIN from My Children. Staff can unlock with a reason when a family asks support for help.</p>
          </>
        )}
      </Drawer>
      <ReasonDialog
        open={!!unlock}
        onOpenChange={(v) => !v && setUnlock(null)}
        title={`Unlock ${unlock?.nickname}'s profile?`}
        description="Wrong-PIN count resets to zero. The PIN itself is not changed or shown."
        confirmLabel="Unlock profile"
        onConfirm={async (reason) => {
          if (!unlock) return;
          await unlockLearner(unlock.id, reason);
          toast.success("Profile unlocked and logged");
          setSel(null);
        }}
      />
    </>
  );
}
