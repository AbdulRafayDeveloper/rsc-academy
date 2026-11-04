"use client";
/** Small shared pieces for the parent portal and checkout. */
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { MailWarning } from "lucide-react";
import type { Child, Product, ProductType, SubscriptionStatus } from "@/types";
import { Avatar } from "@/components/brand";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  Checkbox,
} from "@/components/ui";
import { resendVerification } from "@/lib/services/auth";
import { setAssignment } from "@/lib/services/parent";
import { cn } from "@/lib/utils";

export const PRODUCT_TYPE_LABEL: Record<ProductType, string> = {
  plan: "Plan",
  course: "Course",
  mock_pack: "Mock pack",
  workbook: "Workbook",
  bundle: "Bundle",
};

export function accessLabel(
  p: Pick<Product, "accessType" | "fixedDays" | "interval">,
) {
  if (p.accessType === "subscription")
    return p.interval === "year" ? "Renews yearly" : "Renews monthly";
  if (p.accessType === "fixed_days") return `${p.fixedDays} days access`;
  return "Lifetime access";
}

export function SubStatusBadge({ status }: { status: SubscriptionStatus }) {
  const map: Record<
    SubscriptionStatus,
    {
      tone: "success" | "warning" | "danger" | "info" | "neutral";
      label: string;
    }
  > = {
    active: { tone: "success", label: "Active" },
    past_due_grace: { tone: "danger", label: "Payment failed · grace period" },
    paused: { tone: "danger", label: "Paused" },
    cancel_at_period_end: { tone: "warning", label: "Cancels at period end" },
    cancelled: { tone: "neutral", label: "Cancelled" },
  };
  const m = map[status];
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

/** Unverified parents cannot buy (M2.1). */
export function VerifyGate({
  email,
  compact,
}: {
  email: string;
  compact?: boolean;
}) {
  const [busy, setBusy] = React.useState(false);
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 border-l-4 border-amber bg-amber-soft/70 px-5 py-4 sm:flex-row sm:items-center",
        compact && "py-3",
      )}
    >
      <MailWarning className="size-6 shrink-0 text-amber-text" aria-hidden />
      <div className="flex-1">
        <p className="font-semibold text-ink">Verify your email to buy</p>
        <p className="text-sm text-slate">
          We sent a link to <strong className="text-ink">{email}</strong>. For
          your security, you can&apos;t buy until it&apos;s verified.
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const url = await resendVerification();
              toast.success("New verification link sent (demo)", {
                action: {
                  label: "Verify now",
                  onClick: () => (window.location.href = url),
                },
                duration: 10000,
              });
            } finally {
              setBusy(false);
            }
          }}
        >
          Resend link
        </Button>
        <Link href="/demo/outbox">
          <Button size="sm" variant="outline">
            Outbox
          </Button>
        </Link>
      </div>
    </div>
  );
}

/** Assign a purchase to children, respecting the number of seats (M4.3). */
export function AssignDialog({
  open,
  onOpenChange,
  entitlementId,
  title,
  seats,
  assigned,
  childList,
  onDone,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  entitlementId: string;
  title: string;
  seats: number;
  assigned: string[];
  childList: Pick<Child, "id" | "nickname" | "avatarId" | "yearGroup">[];
  onDone?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={`Assign "${title}"`}
        description={`Covers ${seats} ${seats === 1 ? "child" : "children"}. Each child only sees what is assigned to them.`}
      >
        <AssignForm
          entitlementId={entitlementId}
          seats={seats}
          assigned={assigned}
          childList={childList}
          onDone={onDone}
          onOpenChange={onOpenChange}
        />
      </DialogContent>
    </Dialog>
  );
}

function AssignForm({
  entitlementId,
  seats,
  assigned,
  childList,
  onDone,
  onOpenChange,
}: {
  entitlementId: string;
  seats: number;
  assigned: string[];
  childList: Pick<Child, "id" | "nickname" | "avatarId" | "yearGroup">[];
  onDone?: () => void;
  onOpenChange: (v: boolean) => void;
}) {
  const [sel, setSel] = React.useState<string[]>(assigned);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string>();
  const full = sel.length >= seats;
  return (
    <>
      <p
        className="mb-3 text-sm font-semibold text-ink tabular"
        aria-live="polite"
      >
        {sel.length} of {seats} {seats === 1 ? "seat" : "seats"} used
      </p>
      {childList.length === 0 ? (
        <p className="text-slate">
          You haven&apos;t added a child yet.{" "}
          <Link
            href="/parent/children?add=1"
            className="font-semibold text-primary underline"
          >
            Add a child
          </Link>
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {childList.map((c) => {
            const checked = sel.includes(c.id);
            const disabled = !checked && full;
            return (
              <li key={c.id}>
                <label
                  className={cn(
                    "flex min-h-14 items-center gap-3 py-2",
                    disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    disabled={disabled}
                    onChange={(e) =>
                      setSel((s) =>
                        e.target.checked
                          ? [...s, c.id]
                          : s.filter((x) => x !== c.id),
                      )
                    }
                  />
                  <Avatar id={c.avatarId} size={40} />
                  <span className="flex-1">
                    <span className="block font-semibold text-ink">
                      {c.nickname}
                    </span>
                    <span className="text-sm text-slate">
                      Year {c.yearGroup}
                    </span>
                  </span>
                  {disabled && (
                    <span className="text-xs text-slate">No seats left</span>
                  )}
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {full && seats < childList.length && (
        <p className="mt-3 text-sm text-slate">
          All seats are used. Plans can add a child from{" "}
          <Link
            href="/parent/billing"
            className="font-semibold text-primary underline"
          >
            Subscription &amp; Billing
          </Link>
          ; single items can be bought again for another child.
        </p>
      )}
      {err && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {err}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          loading={busy}
          onClick={async () => {
            setBusy(true);
            setErr(undefined);
            try {
              await setAssignment(entitlementId, sel);
              toast.success("Assignment saved");
              onOpenChange(false);
              onDone?.();
            } catch (e) {
              setErr((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Save
        </Button>
      </div>
    </>
  );
}

/** Tiny inline sparkline (SVG, no chart lib) for child rows. */
export function Sparkline({
  values,
  className,
  label,
}: {
  values: number[];
  className?: string;
  label?: string;
}) {
  if (values.length < 2)
    return (
      <span className={cn("text-xs text-slate", className)} aria-label={label}>
        Not enough tests yet
      </span>
    );
  const w = 120,
    h = 36,
    pad = 4;
  const pts = values.map(
    (v, i) =>
      [
        pad + (i * (w - pad * 2)) / (values.length - 1),
        h - pad - (v / 100) * (h - pad * 2),
      ] as const,
  );
  const d = pts
    .map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={cn("h-9 w-[120px]", className)}
      role="img"
      aria-label={label ?? `Trend: ${values.join("%, ")}%`}
    >
      <path
        d={d}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill="var(--coral)" />
    </svg>
  );
}

export function useDownload() {
  return React.useCallback(
    (filename: string, content: string, type = "application/json") => {
      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    [],
  );
}
