"use client";
/**
 * Demo "cron": runs after the demo clock is advanced. Evaluates renewals, grace periods,
 * cancellations at period end, fixed-duration access expiry and reminder emails (flow F, M5.5).
 */
import type { DemoDB } from "@/types";
import { mutateDB } from "@/lib/demo-db/store";
import { nowISO, nowMs, DAY_MS } from "@/lib/demo-db/clock";
import { formatDate, formatGBP, uid } from "@/lib/utils";
import { sendEmail } from "./email";
import { newEventId, orderAmount, processWebhookEvent } from "./webhooks";

const first = (n: string) => n.split(" ")[0];

export function runJobs(db: DemoDB, now: number): string[] {
  const notes: string[] = [];
  for (const sub of db.subscriptions) {
    const parent = db.parents.find((p) => p.id === sub.parentId);
    const product = db.products.find((p) => p.id === sub.productId);
    if (!parent || !product) continue;
    const amount = orderAmount(product, Math.max(0, sub.seats - product.childSeats));

    // Renewal reminder 3 days before (once per period)
    if (sub.status === "active") {
      const end = new Date(sub.currentPeriodEnd).getTime();
      const already = db.emails.some((e) => e.template === "renewal_reminder" && e.to === parent.email && e.data.period === sub.currentPeriodEnd);
      if (end > now && end - now <= 3 * DAY_MS && !already) {
        sendEmail(db, { template: "renewal_reminder", to: parent.email, trigger: "3 days before renewal", data: { name: first(parent.name), date: formatDate(sub.currentPeriodEnd), amount: formatGBP(amount), period: sub.currentPeriodEnd } });
        notes.push(`Renewal reminder sent to ${parent.name}`);
      }
    }

    // Renewals (may be several periods if the clock jumped far)
    let guard = 0;
    while (sub.status === "active" && new Date(sub.currentPeriodEnd).getTime() <= now && guard++ < 24) {
      const failing = parent.card?.last4 === "0002" || !parent.card;
      const r = processWebhookEvent(db, { id: newEventId(), type: failing ? "invoice.payment_failed" : "invoice.paid", payload: { subscriptionId: sub.id } });
      notes.push(`${parent.name}: ${r}`);
      if (failing) break;
    }

    // Grace period: reminder half-way, then pause
    if (sub.status === "past_due_grace" && sub.graceEndsAt) {
      const ge = new Date(sub.graceEndsAt).getTime();
      if (ge <= now) {
        sub.status = "paused";
        sendEmail(db, { template: "access_paused", to: parent.email, trigger: "Grace period ended", data: { name: first(parent.name) }, actionUrl: "/parent/billing" });
        db.notifications.unshift({ id: uid("n"), parentId: parent.id, kind: "payment", title: "Access paused", body: "We could not take payment, so learning access is paused. Update your card to restore it.", at: nowISO(), read: false, href: "/parent/billing" });
        notes.push(`${parent.name}: grace period ended, access paused`);
      } else if (ge - now <= 3 * DAY_MS && !db.emails.some((e) => e.template === "grace_reminder" && e.to === parent.email && e.data.until === sub.graceEndsAt)) {
        sendEmail(db, { template: "grace_reminder", to: parent.email, trigger: "Grace period reminder", data: { name: first(parent.name), date: formatDate(sub.graceEndsAt), until: sub.graceEndsAt }, actionUrl: "/parent/billing" });
        notes.push(`${parent.name}: grace reminder sent`);
      }
    }

    // Cancel at period end
    if (sub.status === "cancel_at_period_end" && new Date(sub.currentPeriodEnd).getTime() <= now) {
      sub.status = "cancelled";
      notes.push(`${parent.name}: plan ended after cancellation, access stopped`);
    }
  }

  // Fixed-duration entitlements
  for (const e of db.entitlements) {
    if (e.endsAt && !e.revokedAt && new Date(e.endsAt).getTime() <= now) {
      const flagged = db.notifications.some((n) => n.body.includes(e.id));
      if (!flagged) {
        const p = db.products.find((x) => x.id === e.productId);
        db.notifications.unshift({ id: uid("n"), parentId: e.parentId, kind: "account", title: `Access ended: ${p?.title ?? "item"}`, body: `Your fixed-period access has ended (ref ${e.id}).`, at: nowISO(), read: false, href: "/parent/purchases" });
        notes.push(`Access period ended for ${p?.title}`);
      }
    }
  }

  // Weekly summary for opted-in parents (sent to the parent only, never to children)
  for (const parent of db.parents) {
    if (!parent.weeklySummaryOptIn || !parent.verified) continue;
    if (!db.children.some((c) => c.parentId === parent.id)) continue;
    const last = db.emails.find((e) => e.template === "weekly_summary" && e.to === parent.email);
    if (!last || now - new Date(last.sentAt).getTime() >= 7 * DAY_MS) {
      const kids = db.children.filter((c) => c.parentId === parent.id).map((c) => c.nickname);
      sendEmail(db, { template: "weekly_summary", to: parent.email, trigger: "Weekly summary (Sunday 6pm)", subject: `${kids.join(" and ")}'s week in maths`, data: { name: first(parent.name), children: kids.join(", ") }, actionUrl: "/parent/progress" });
      db.notifications.unshift({ id: uid("n"), parentId: parent.id, kind: "summary", title: "Weekly summary sent", body: `Your weekly progress email for ${kids.join(" and ")} is in your inbox.`, at: nowISO(), read: false, href: "/parent/progress" });
      notes.push(`Weekly summary sent to ${parent.name}`);
    }
  }
  return notes;
}

export async function runScheduledJobs(): Promise<string[]> {
  let notes: string[] = [];
  mutateDB((db) => {
    notes = runJobs(db, nowMs());
  });
  return notes;
}
