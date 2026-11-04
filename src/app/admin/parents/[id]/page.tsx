"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { KeyRound, Plus, ShieldOff } from "lucide-react";
import { useService } from "@/lib/hooks";
import { getParentDetail, grantAccess, revokeAccess } from "@/lib/services/admin";
import { Badge, Button, Checkbox, ErrorState, Field, Input, NativeSelect, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { Avatar } from "@/components/brand";
import { BackLink, DL, OrderStatusBadge, ReasonDialog, SubStatusBadge, TicketStatusBadge } from "@/components/admin/common";
import { formatDate, formatDateTime, formatGBP } from "@/lib/utils";

export default function ParentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useService(() => getParentDetail(id), [id]);
  const [grantOpen, setGrantOpen] = React.useState(false);
  const [revokeId, setRevokeId] = React.useState<string | null>(null);
  const [grant, setGrant] = React.useState<{ productId: string; childIds: string[]; days: string }>({ productId: "", childIds: [], days: "" });

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton rows={8} />;
  const { parent, children, orders, subscriptions, entitlements, tickets, loginActivity, products } = data;

  return (
    <>
      <BackLink href="/admin/parents">Parents</BackLink>
      <PageHeader
        title={parent.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {parent.email} {parent.verified ? <Badge tone="success">✓ Verified</Badge> : <Badge tone="warning">Unverified</Badge>}
          </span>
        }
        actions={
          <Button
            onClick={() => {
              setGrant({ productId: products[0]?.id ?? "", childIds: [], days: "" });
              setGrantOpen(true);
            }}
          >
            <Plus className="size-4" aria-hidden /> Grant access
          </Button>
        }
      />

      <div className="grid gap-12 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-12">
          <section aria-labelledby="ch-h">
            <SectionTitle>
              <span id="ch-h">Children</span>
            </SectionTitle>
            {children.length === 0 ? (
              <p className="text-sm text-slate">No children added yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {children.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Avatar id={c.avatarId} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{c.nickname}</div>
                      <div className="text-sm text-slate">
                        Year {c.yearGroup}
                        {c.goal ? ` · ${c.goal}` : ""}
                      </div>
                    </div>
                    {c.lockedAt ? (
                      <Badge tone="warning">
                        <KeyRound className="size-3" aria-hidden /> PIN locked
                      </Badge>
                    ) : (
                      <Badge tone="success">PIN ok</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="ent-h">
            <SectionTitle>
              <span id="ent-h">Access (entitlements)</span>
            </SectionTitle>
            <ul className="divide-y divide-line">
              {entitlements.map((e) => (
                <li key={e.id} className="grid gap-2 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{e.productTitle}</span>
                      {e.active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">{e.revokedAt ? "Removed" : "Not active"}</Badge>}
                      <Badge tone={e.source === "manual_grant" ? "coral" : "primary"}>{e.source === "manual_grant" ? "Manual grant" : e.source === "subscription" ? "Subscription" : "Purchase"}</Badge>
                    </div>
                    <div className="mt-0.5 text-xs text-slate">
                      From {formatDate(e.startsAt)}
                      {e.endsAt ? ` to ${formatDate(e.endsAt)}` : e.subscriptionId ? " while subscribed" : " (lifetime)"} · assigned to{" "}
                      {e.assignedChildIds.map((cid) => children.find((c) => c.id === cid)?.nickname ?? cid).join(", ") || "nobody yet"} ({e.assignedChildIds.length}/{e.seats} seats)
                    </div>
                    {e.reason && <div className="text-xs text-slate">Grant reason: {e.reason}</div>}
                    {e.revokedReason && <div className="text-xs text-slate">Removed: {e.revokedReason}</div>}
                  </div>
                  {!e.revokedAt && (
                    <Button size="sm" variant="outline" onClick={() => setRevokeId(e.id)}>
                      <ShieldOff className="size-4" aria-hidden /> Remove access
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="ord-h">
            <SectionTitle>
              <span id="ord-h">Orders</span>
            </SectionTitle>
            <ul className="divide-y divide-line">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-3 py-2.5 text-sm hover:text-primary">
                    <span className="font-mono text-xs text-slate">{o.number}</span>
                    <span>{formatDate(o.createdAt)}</span>
                    <span className="ml-auto tabular">{formatGBP(o.amountPence)}</span>
                    <OrderStatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
              {orders.length === 0 && <li className="py-3 text-sm text-slate">No orders yet.</li>}
            </ul>
          </section>
        </div>

        <aside className="flex flex-col gap-10">
          <section>
            <SectionTitle>Account</SectionTitle>
            <DL
              items={[
                ["Joined", formatDate(parent.createdAt)],
                ["Family code", <span key="fc" className="font-mono">{parent.familyCode}</span>],
                ["Weekly summary", parent.weeklySummaryOptIn ? "Opted in" : "Opted out"],
                ["Consent", `Terms ${parent.consent.termsVersion}, Privacy ${parent.consent.privacyVersion}`],
                ["Consent time", formatDateTime(parent.consent.acceptedAt)],
                ["Card", parent.card ? `${parent.card.brand} •••• ${parent.card.last4}` : "None"],
              ]}
            />
          </section>
          <section>
            <SectionTitle>Subscription</SectionTitle>
            {subscriptions.length === 0 ? (
              <p className="text-sm text-slate">No plan.</p>
            ) : (
              subscriptions.map((s) => (
                <DL
                  key={s.id}
                  items={[
                    ["Status", <SubStatusBadge key="s" status={s.status} />],
                    ["Seats", String(s.seats)],
                    ["Period ends", formatDate(s.currentPeriodEnd)],
                    ...(s.graceEndsAt ? ([["Grace ends", formatDate(s.graceEndsAt)]] as [string, string][]) : []),
                  ]}
                />
              ))
            )}
          </section>
          <section>
            <SectionTitle>Support tickets</SectionTitle>
            <ul className="space-y-2 text-sm">
              {tickets.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2">
                  <Link href={`/admin/support/${t.id}`} className="truncate text-primary hover:underline">
                    {t.number} · {t.subject}
                  </Link>
                  <TicketStatusBadge status={t.status} />
                </li>
              ))}
              {tickets.length === 0 && <li className="text-slate">None.</li>}
            </ul>
          </section>
          <section>
            <SectionTitle>Child login activity</SectionTitle>
            <ul className="space-y-1.5 text-sm">
              {loginActivity.map((l) => (
                <li key={l.id} className="flex justify-between gap-2">
                  <span>
                    {children.find((c) => c.id === l.childId)?.nickname}: {l.outcome.replace("_", " ")}
                  </span>
                  <span className="text-xs text-slate tabular">{formatDateTime(l.at)}</span>
                </li>
              ))}
              {loginActivity.length === 0 && <li className="text-slate">No logins yet.</li>}
            </ul>
          </section>
        </aside>
      </div>

      <ReasonDialog
        open={grantOpen}
        onOpenChange={setGrantOpen}
        title="Grant access manually"
        description="Use this for goodwill or problem fixes. The reason is mandatory and saved in the audit log."
        confirmLabel="Grant access"
        onConfirm={async (reason) => {
          await grantAccess({ parentId: parent.id, productId: grant.productId, childIds: grant.childIds, reason, days: grant.days ? Number(grant.days) : undefined });
          toast.success("Access granted and logged");
        }}
      >
        <Field id="grant-product" label="Product">
          <NativeSelect value={grant.productId} onChange={(e) => setGrant((g) => ({ ...g, productId: e.target.value }))}>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Assign to</legend>
          {children.length === 0 && <p className="text-sm text-slate">No children yet; the parent can assign it later.</p>}
          <div className="flex flex-wrap gap-4">
            {children.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={grant.childIds.includes(c.id)}
                  onChange={() => setGrant((g) => ({ ...g, childIds: g.childIds.includes(c.id) ? g.childIds.filter((x) => x !== c.id) : [...g.childIds, c.id] }))}
                />
                {c.nickname}
              </label>
            ))}
          </div>
        </fieldset>
        <Field id="grant-days" label="Limit to a number of days (optional)" hint="Leave empty for lifetime access.">
          <Input inputMode="numeric" value={grant.days} onChange={(e) => setGrant((g) => ({ ...g, days: e.target.value.replace(/\D/g, "") }))} />
        </Field>
      </ReasonDialog>

      <ReasonDialog
        open={!!revokeId}
        onOpenChange={(v) => !v && setRevokeId(null)}
        title="Remove this access?"
        description="The children assigned to it lose access immediately. The reason is saved in the audit log."
        confirmLabel="Remove access"
        tone="danger"
        onConfirm={async (reason) => {
          if (!revokeId) return;
          await revokeAccess(revokeId, reason);
          toast.success("Access removed and logged");
        }}
      />
    </>
  );
}
