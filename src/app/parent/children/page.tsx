"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Copy, KeyRound, Lock, MoreHorizontal, Pencil, Plus, Smile, Trash2, Package } from "lucide-react";
import { Avatar } from "@/components/brand";
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { AssignDialog } from "@/components/parent/shared";
import { ChildFormDialog, PinDialog } from "@/components/parent/child-dialogs";
import { useService } from "@/lib/hooks";
import { useApiData } from "@/lib/use-api";
import { useSessionStore } from "@/lib/auth/session-store";
import { onChildAdded, onChildRemoved } from "@/lib/demo-db/identity-bridge";
import { listPurchases } from "@/lib/services/parent";
import { childrenService } from "@/services/parent/children/children.service";
import type { ChildDto } from "@/services/parent/children/children.types";
import { formatDateTime } from "@/lib/utils";

const OUTCOME: Record<string, string> = {
  success: "Logged in",
  wrong_pin: "Wrong PIN",
  locked: "Locked after 5 wrong PINs",
  unlocked: "Unlocked by you",
  pin_reset: "PIN changed by you",
};
const METHOD: Record<string, string> = { who_is_learning: "Who's learning?", family_code: "Family code (own device)", parent: "Parent", admin: "Admin" };

function ChildrenInner() {
  const router = useRouter();
  const params = useSearchParams();
  const kids = useApiData(childrenService.list);
  const purchases = useService(listPurchases);
  const loadFamily = useSessionStore((s) => s.loadFamily);
  const [addOpen, setAddOpen] = React.useState(params.get("add") === "1");
  const [edit, setEdit] = React.useState<ChildDto>();
  const [pinFor, setPinFor] = React.useState<ChildDto>();
  const [removeFor, setRemoveFor] = React.useState<ChildDto>();
  const [assignId, setAssignId] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);

  if (kids.loading || purchases.loading) return <PageSkeleton />;
  if (kids.error || !kids.data) return <ErrorState error={kids.error ?? "Could not load your children."} onRetry={kids.reload} />;
  const { children, familyCode, activity } = kids.data;
  const rows = (purchases.data?.rows ?? []).filter((r) => r.status === "active");
  const assignRow = rows.find((r) => r.entitlement.id === assignId);
  const liveChild = (c?: ChildDto) => (c ? children.find((x) => x.id === c.id) : undefined);

  /** After any change: reload this list and the signed-in family (menus, child view). */
  const refresh = () => {
    kids.reload();
    loadFamily(true).catch(() => undefined);
  };

  return (
    <div>
      <PageHeader
        title="My Children"
        description="Add each child with a nickname, set their PIN, and choose what they can use."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden /> Add a child
          </Button>
        }
      />

      {/* Family code: editorial strip */}
      <section aria-labelledby="fc" className="mb-10 flex flex-col gap-4 border-y border-line py-6 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h2 id="fc" className="text-xs font-semibold uppercase tracking-wide text-slate">
            Family login code
          </h2>
          <p className="mt-1 font-display text-4xl font-bold tracking-[0.12em] text-primary tabular">{familyCode}</p>
          <p className="mt-1 text-sm text-slate">
            On your child&apos;s own tablet, open <strong>Kids login</strong> and type this once. The device remembers it; then they tap their avatar and enter their PIN.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              navigator.clipboard?.writeText(familyCode).catch(() => {});
              toast.success("Family code copied");
            }}
          >
            <Copy className="size-4" aria-hidden /> Copy
          </Button>
          <Link href="/who-is-learning">
            <Button variant="secondary">
              <Smile className="size-4" aria-hidden /> Open child view
            </Button>
          </Link>
        </div>
      </section>

      {children.length === 0 ? (
        <EmptyState
          title="No children yet"
          body="Add a child with a nickname, year group and avatar. No email, surname or school needed."
          action={<Button onClick={() => setAddOpen(true)}>Add a child</Button>}
        />
      ) : (
        <ul className="divide-y divide-line" aria-label="Children">
          {children.map((c) => {
            const assigned = rows.filter((r) => r.entitlement.assignedChildIds.includes(c.id));
            return (
              <li key={c.id} className="grid gap-4 py-6 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:gap-6">
                <Avatar id={c.avatarId} size={64} ring />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <Link href={`/parent/children/${c.id}`} className="font-display text-2xl font-bold text-ink hover:text-primary">
                      {c.nickname}
                    </Link>
                    <span className="text-slate">Year {c.yearGroup}</span>
                    {c.locked ? (
                      <Badge tone="warning">
                        <Lock className="size-3" aria-hidden /> Locked
                      </Badge>
                    ) : (
                      <Badge tone="success">PIN set</Badge>
                    )}
                  </p>
                  <p className="mt-1 text-sm text-slate">
                    {assigned.length === 0 ? (
                      <span className="text-amber-text">Nothing assigned yet: {c.nickname} won&apos;t see any learning.</span>
                    ) : (
                      <>Can use: {assigned.map((r) => r.product?.title).join(", ")}</>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant={c.locked ? "primary" : "outline"} onClick={() => setPinFor(c)}>
                    <KeyRound className="size-4" aria-hidden /> {c.locked ? "Unlock / reset PIN" : "Reset PIN"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEdit(c)}>
                    <Pencil className="size-4" aria-hidden /> Edit
                  </Button>
                  <Link href={`/parent/children/${c.id}`}>
                    <Button size="sm" variant="ghost" aria-label={`More about ${c.nickname}`}>
                      <MoreHorizontal className="size-4" aria-hidden />
                    </Button>
                  </Link>
                  <Button size="sm" variant="ghost" className="text-danger hover:bg-danger-soft hover:text-danger" onClick={() => setRemoveFor(c)} aria-label={`Remove ${c.nickname}`}>
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Assign purchases */}
      <section aria-labelledby="assign-h" className="mt-12">
        <SectionTitle>
          <span id="assign-h">Assign purchases</span>
        </SectionTitle>
        {rows.length === 0 ? (
          <p className="py-4 text-slate">
            Nothing to assign yet.{" "}
            <Link href="/parent/shop" className="font-semibold text-primary underline">
              Visit the shop
            </Link>
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.entitlement.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                <Package className="hidden size-5 text-slate sm:block" aria-hidden />
                <div className="flex-1">
                  <p className="font-semibold text-ink">{r.product?.title}</p>
                  <p className="text-sm text-slate tabular">
                    {r.seats.used} of {r.seats.total} {r.seats.total === 1 ? "seat" : "seats"} used
                  </p>
                </div>
                <div className="flex -space-x-2">
                  {children
                    .filter((c) => r.entitlement.assignedChildIds.includes(c.id))
                    .map((c) => (
                      <Avatar key={c.id} id={c.avatarId} size={34} className="ring-2 ring-white" label={c.nickname} />
                    ))}
                </div>
                <Button size="sm" variant="outline" onClick={() => setAssignId(r.entitlement.id)}>
                  Assign
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Login activity */}
      <section aria-labelledby="act-h" className="mt-12">
        <SectionTitle>
          <span id="act-h">Child login activity</span>
        </SectionTitle>
        {activity.length === 0 ? (
          <p className="py-4 text-slate">No logins yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {activity.slice(0, 8).map((a) => {
              const c = children.find((x) => x.id === a.childId);
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  {c && <Avatar id={c.avatarId} size={28} />}
                  <span className="font-semibold text-ink">{c?.nickname ?? "Removed child"}</span>
                  <span className={a.outcome === "success" ? "text-mint-text" : a.outcome === "locked" || a.outcome === "wrong_pin" ? "text-amber-text" : "text-slate"}>
                    {OUTCOME[a.outcome]}
                  </span>
                  <span className="text-slate">· {METHOD[a.method]}</span>
                  <span className="ml-auto text-slate tabular">{formatDateTime(a.at)}</span>
                </li>
              );
            })}
          </ul>
        )}
        <Link href="/parent/settings#activity" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
          See full activity log
        </Link>
      </section>

      <ChildFormDialog
        open={addOpen}
        onOpenChange={(v) => {
          setAddOpen(v);
          if (!v && params.get("add")) router.replace("/parent/children");
        }}
        onSaved={(child) => {
          onChildAdded(child); // TEMP BRIDGE: free plan seat in the demo store
          refresh();
        }}
      />
      <ChildFormDialog open={!!edit} onOpenChange={(v) => !v && setEdit(undefined)} child={liveChild(edit)} onSaved={refresh} />
      <PinDialog open={!!pinFor} onOpenChange={(v) => !v && setPinFor(undefined)} child={liveChild(pinFor)} onSaved={refresh} />
      <ConfirmDialog
        open={!!removeFor}
        onOpenChange={(v) => !v && setRemoveFor(undefined)}
        title={`Remove ${removeFor?.nickname}?`}
        body="This deletes their profile, results and progress. Purchases stay on your account and can be assigned to another child."
        confirmLabel="Remove child"
        loading={busy}
        onConfirm={async () => {
          if (!removeFor) return;
          setBusy(true);
          try {
            await childrenService.remove(removeFor.id);
            onChildRemoved(removeFor.id); // TEMP BRIDGE: clear demo learning data
            toast.success(`${removeFor.nickname} removed`);
            setRemoveFor(undefined);
            refresh();
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
      {assignRow && (
        <AssignDialog
          open={!!assignId}
          onOpenChange={(v) => !v && setAssignId(undefined)}
          entitlementId={assignRow.entitlement.id}
          title={assignRow.product?.title ?? "Purchase"}
          seats={assignRow.entitlement.seats}
          assigned={assignRow.entitlement.assignedChildIds}
          childList={children}
        />
      )}
    </div>
  );
}

export default function ChildrenPage() {
  return (
    <React.Suspense fallback={<PageSkeleton />}>
      <ChildrenInner />
    </React.Suspense>
  );
}
