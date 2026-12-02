"use client";
/**
 * Demo Stripe Customer Portal actions (Phase 1, simple monthly/yearly plans): cancel, resume, update card.
 */
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO } from "@/lib/demo-db/clock";
import { formatDate, uid } from "@/lib/utils";
import { latency, requireParent, ServiceError } from "./_base";
import { sendEmail } from "./email";
import { cardBrand } from "./checkout";
import { newEventId, processWebhookEvent } from "./webhooks";

function ownSub(subscriptionId: string) {
  const parent = requireParent();
  const sub = getDB().subscriptions.find((s) => s.id === subscriptionId && s.parentId === parent.id);
  if (!sub) throw new ServiceError("Subscription not found.", "not_found");
  return { parent, sub };
}

export async function cancelSubscription(subscriptionId: string) {
  await latency();
  const { parent, sub } = ownSub(subscriptionId);
  if (sub.status === "cancelled") throw new ServiceError("This plan is already cancelled.", "invalid");
  mutateDB((d) => {
    const s = d.subscriptions.find((x) => x.id === sub.id)!;
    s.status = "cancel_at_period_end";
    s.cancelledAt = nowISO();
    sendEmail(d, {
      template: "cancellation",
      to: parent.email,
      trigger: "Parent cancelled (Customer Portal)",
      data: { name: parent.name.split(" ")[0], date: formatDate(s.currentPeriodEnd) },
    });
    d.notifications.unshift({ id: uid("n"), parentId: parent.id, kind: "payment", title: "Plan cancelled", body: `Access continues until ${formatDate(s.currentPeriodEnd)}, then stops. No further payments.`, at: nowISO(), read: false, href: "/parent/billing" });
  });
  return `Cancelled. Access continues until ${formatDate(sub.currentPeriodEnd)}.`;
}

export async function resumeSubscription(subscriptionId: string) {
  await latency();
  const { sub } = ownSub(subscriptionId);
  if (sub.status !== "cancel_at_period_end") throw new ServiceError("Only a plan set to cancel can be resumed.", "invalid");
  mutateDB((d) => {
    const s = d.subscriptions.find((x) => x.id === sub.id)!;
    s.status = "active";
    s.cancelledAt = undefined;
  });
}

/** Switch Monthly ↔ Annual. Takes effect now in the demo; new period starts today. */
export async function updateCard(cardNumber: string, expiry: string) {
  await latency(500, 800);
  const parent = requireParent();
  const num = cardNumber.replace(/\D/g, "");
  if (num.length < 15) throw new ServiceError("Enter a full card number.", "invalid");
  const m = expiry.match(/^(\d{2})\s?\/\s?(\d{2})$/);
  if (!m) throw new ServiceError("Enter expiry as MM / YY.", "invalid");
  const db = getDB();
  const graceSub = db.subscriptions.find((s) => s.parentId === parent.id && (s.status === "past_due_grace" || s.status === "paused"));
  mutateDB((d) => {
    const p = d.parents.find((x) => x.id === parent.id)!;
    p.card = { brand: cardBrand(num), last4: num.slice(-4), expMonth: Number(m[1]), expYear: 2000 + Number(m[2]) };
    // A working card settles the outstanding invoice straight away.
    if (graceSub && num !== "4000000000000002") {
      processWebhookEvent(d, { id: newEventId(), type: "invoice.paid", payload: { subscriptionId: graceSub.id } });
    }
  });
  return graceSub && num !== "4000000000000002" ? "Card updated and outstanding payment taken. Access restored." : "Card updated.";
}
