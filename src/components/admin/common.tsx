"use client";
/** Small shared admin pieces: side drawer, status badges, reason dialog, guard banner. */
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import Link from "next/link";
import { ChevronLeft, Lock, X } from "lucide-react";
import type { OrderStatus, SubscriptionStatus, Ticket, RefundRequest } from "@/types";
import { Badge, Button, Dialog, DialogClose, DialogContent, Field, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";

/* ---------------- Drawer ---------------- */
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/30" />
        <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(34rem,100vw)] flex-col bg-white shadow-[var(--shadow-float)] focus:outline-none">
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div className="min-w-0">
              <DialogPrimitive.Title className="font-display text-xl font-bold text-ink">{title}</DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-0.5 text-sm text-slate">{description}</DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">Details</DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close className="rounded-full p-2 text-slate hover:bg-lavender hover:text-ink" aria-label="Close">
              <X className="size-5" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* ---------------- Status badges (icon/text, never colour alone) ---------------- */
export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const map: Record<OrderStatus, [string, React.ComponentProps<typeof Badge>["tone"]]> = {
    paid: ["Paid", "success"],
    pending: ["Pending", "info"],
    failed: ["Failed", "danger"],
    refunded: ["Refunded", "neutral"],
  };
  return <Badge tone={map[status][1]}>{map[status][0]}</Badge>;
}

export const SUB_STATUS_LABEL: Record<SubscriptionStatus, string> = {
  active: "Active",
  past_due_grace: "Grace period",
  paused: "Paused",
  cancel_at_period_end: "Cancels at period end",
  cancelled: "Cancelled",
};
export function SubStatusBadge({ status }: { status: SubscriptionStatus }) {
  const tone: Record<SubscriptionStatus, React.ComponentProps<typeof Badge>["tone"]> = {
    active: "success",
    past_due_grace: "warning",
    paused: "danger",
    cancel_at_period_end: "info",
    cancelled: "neutral",
  };
  return <Badge tone={tone[status]}>{SUB_STATUS_LABEL[status]}</Badge>;
}

export function TicketStatusBadge({ status }: { status: Ticket["status"] }) {
  const map: Record<Ticket["status"], [string, React.ComponentProps<typeof Badge>["tone"]]> = {
    open: ["Open", "warning"],
    awaiting_parent: ["Awaiting parent", "info"],
    closed: ["Closed", "neutral"],
  };
  return <Badge tone={map[status][1]}>{map[status][0]}</Badge>;
}

export function RefundStatusBadge({ status }: { status: RefundRequest["status"] }) {
  const map: Record<RefundRequest["status"], [string, React.ComponentProps<typeof Badge>["tone"]]> = {
    pending: ["Pending", "warning"],
    approved: ["Approved", "success"],
    declined: ["Declined", "neutral"],
  };
  return <Badge tone={map[status][1]}>{map[status][0]}</Badge>;
}

/* ---------------- Mandatory-reason dialog ---------------- */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  tone = "primary",
  onConfirm,
  children,
  minLength = 5,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  tone?: "primary" | "danger";
  onConfirm: (reason: string) => Promise<void>;
  children?: React.ReactNode;
  minLength?: number;
}) {
  const [reason, setReason] = React.useState("");
  const [err, setErr] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  // Reset the form each time the dialog opens (adjust state during render, no effect).
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setReason("");
      setErr(undefined);
    }
  }
  const submit = async () => {
    if (reason.trim().length < minLength) {
      setErr(`A reason is required (at least ${minLength} characters). It is saved in the audit log.`);
      return;
    }
    setBusy(true);
    try {
      await onConfirm(reason.trim());
      onOpenChange(false);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={title} description={description}>
        <div className="flex flex-col gap-4">
          {children}
          <Field id="reason" label="Reason (required, logged)" error={err}>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: goodwill after a download problem" />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button variant={tone === "danger" ? "danger" : "primary"} loading={busy} onClick={submit}>
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Misc ---------------- */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate hover:text-primary">
      <ChevronLeft className="size-4" aria-hidden /> {children}
    </Link>
  );
}

export function RestrictedNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 text-sm text-slate", className)}>
      <Lock className="mt-0.5 size-4 shrink-0 text-amber-text" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** Definition list without boxes. */
export function DL({ items, className }: { items: [React.ReactNode, React.ReactNode][]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-6 gap-y-2 text-sm", className)}>
      {items.map(([k, v], i) => (
        <React.Fragment key={i}>
          <dt className="text-slate">{k}</dt>
          <dd className="min-w-0 text-ink">{v}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

export function useToastError() {
  return React.useCallback(async (fn: () => Promise<unknown>, success?: string) => {
    const { toast } = await import("sonner");
    try {
      await fn();
      if (success) toast.success(success);
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    }
  }, []);
}
