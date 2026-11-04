"use client";
/** Demo email service: every "sent" email lands in db.emails (shown in /demo/outbox). */
import type { DemoDB, EmailTemplateId } from "@/types";
import { uid } from "@/lib/utils";
import { nowISO } from "@/lib/demo-db/clock";

export const EMAIL_SUBJECTS: Record<EmailTemplateId, string> = {
  welcome: "Welcome to RSC Digital Academy",
  verify_email: "Please confirm your email address",
  password_reset: "Reset your password",
  payment_success: "Payment received",
  payment_failed: "Your payment didn't go through",
  renewal_reminder: "Your plan renews soon",
  cancellation: "Your plan has been cancelled",
  refund: "Your refund has been approved",
  weekly_summary: "Your child's week in maths",
  grace_reminder: "Reminder: please update your card",
  access_paused: "Access paused",
  ticket_reply: "We've replied to your support request",
};

export function sendEmail(
  db: DemoDB,
  args: { template: EmailTemplateId; to: string; trigger: string; data?: Record<string, string>; subject?: string; actionUrl?: string },
) {
  const msg = {
    id: uid("em"),
    template: args.template,
    to: args.to,
    subject: args.subject ?? EMAIL_SUBJECTS[args.template],
    trigger: args.trigger,
    sentAt: nowISO(),
    data: args.data ?? {},
    actionUrl: args.actionUrl,
  };
  db.emails.unshift(msg);
  return msg;
}
