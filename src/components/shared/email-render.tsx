"use client";
/**
 * Renders every transactional email (M11) as a branded HTML email.
 * Used by /demo/outbox and Admin › Email Templates. Demo only: nothing is really sent.
 */
import * as React from "react";
import Link from "next/link";
import type { DemoDB, EmailMessage, EmailTemplateId } from "@/types";
import { Avatar, LogoMark } from "@/components/brand";
import { siteConfig } from "@/config/site";
import { formatDate, formatDateTime } from "@/lib/utils";

export const TEMPLATE_META: Record<EmailTemplateId, { label: string; trigger: string; group: "Account" | "Payments" | "Progress" | "Support" }> = {
  welcome: { label: "Welcome", trigger: "Parent verifies their email", group: "Account" },
  verify_email: { label: "Verify email", trigger: "Parent signs up / asks to resend", group: "Account" },
  password_reset: { label: "Password reset", trigger: "Forgot password (link expires in 30 minutes)", group: "Account" },
  payment_success: { label: "Payment success + receipt", trigger: "Stripe checkout.session.completed / invoice.paid", group: "Payments" },
  payment_failed: { label: "Payment failed", trigger: "Stripe invoice.payment_failed", group: "Payments" },
  grace_reminder: { label: "Grace period reminder", trigger: "3 days before the grace period ends", group: "Payments" },
  access_paused: { label: "Access paused", trigger: "Grace period ended without payment", group: "Payments" },
  renewal_reminder: { label: "Renewal reminder", trigger: "3 days before a plan renews", group: "Payments" },
  cancellation: { label: "Cancellation", trigger: "Parent cancels / customer.subscription.deleted", group: "Payments" },
  refund: { label: "Refund", trigger: "Stripe charge.refunded", group: "Payments" },
  weekly_summary: { label: "Weekly progress summary", trigger: "Sunday 6pm, opted-in parents only", group: "Progress" },
  ticket_reply: { label: "Support reply", trigger: "Admin replies to a ticket", group: "Support" },
};

/** Sample data for template previews (Admin › Email Templates). */
export function sampleEmail(template: EmailTemplateId): EmailMessage {
  const base = { name: "Sarah", product: "Monthly Plan (2 children)", amount: "£29.98", date: "7 Nov 2026", graceDays: "7", expires: "30 minutes", ticket: "T-1001", subject: "Can Zara use the Year 4 course too?", reply: "Yes! Your Monthly Plan covers every course.", children: "Ayaan, Zara" };
  return {
    id: `sample_${template}`,
    template,
    to: "sarah@demo.rsc-academy.test",
    subject: template === "weekly_summary" ? "Ayaan and Zara's week in maths" : TEMPLATE_META[template].label,
    trigger: TEMPLATE_META[template].trigger,
    sentAt: new Date().toISOString(),
    data: base,
    actionUrl: template === "verify_email" ? "/verify-email?token=sample" : template === "password_reset" ? "/reset-password?token=sample" : undefined,
  };
}

function Btn({ href, children }: { href?: string; children: React.ReactNode }) {
  const cls = "inline-block rounded-xl bg-[#3D3BBE] px-6 py-3 text-[15px] font-bold text-white no-underline";
  if (!href) return <span className={cls}>{children}</span>;
  return href.startsWith("/") ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <a href={href} className={cls}>
      {children}
    </a>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="my-3 text-[15px] leading-relaxed text-[#16163F]">{children}</p>;
}

function Body({ email, db }: { email: EmailMessage; db?: DemoDB }) {
  const d = email.data;
  const name = d.name || "there";
  switch (email.template) {
    case "welcome":
      return (
        <>
          <P>Hi {name},</P>
          <P>Welcome to {siteConfig.name}! Your email is confirmed and your family account is ready.</P>
          <P>Three quick steps: choose a plan or a single item, add your child (we only ask for a nickname, year group and avatar), then let them log in with their 4-digit PIN.</P>
          <Btn href={email.actionUrl ?? "/parent"}>Go to my dashboard</Btn>
        </>
      );
    case "verify_email":
      return (
        <>
          <P>Hi {name},</P>
          <P>Please confirm your email address so you can buy plans and items. This link expires in 24 hours.</P>
          <Btn href={email.actionUrl}>Confirm my email</Btn>
          <P>
            <span className="text-[13px] text-[#5B5F7A]">If you didn&apos;t create an account, you can ignore this email.</span>
          </P>
        </>
      );
    case "password_reset":
      return (
        <>
          <P>Hi {name},</P>
          <P>We received a request to reset your password. The link below works once and expires in {d.expires || "30 minutes"}.</P>
          <Btn href={email.actionUrl}>Choose a new password</Btn>
          <P>
            <span className="text-[13px] text-[#5B5F7A]">Didn&apos;t ask for this? Your password has not changed.</span>
          </P>
        </>
      );
    case "payment_success":
      return (
        <>
          <P>Hi {name},</P>
          <P>Thank you, your payment was successful. Access is unlocked now.</P>
          <table className="my-4 w-full border-y border-[#E4E3F0] text-[14px]">
            <tbody>
              <tr>
                <td className="py-2 text-[#5B5F7A]">Item</td>
                <td className="py-2 text-right font-semibold">{d.product || "Your purchase"}</td>
              </tr>
              <tr>
                <td className="py-2 text-[#5B5F7A]">Amount (incl. VAT)</td>
                <td className="py-2 text-right font-semibold tabular">{d.amount || "—"}</td>
              </tr>
            </tbody>
          </table>
          <P>Next, assign it to a child from My Purchases. Your receipt is saved in Subscription &amp; Billing.</P>
          <Btn href={email.actionUrl ?? "/parent/purchases"}>Assign to a child</Btn>
        </>
      );
    case "payment_failed":
      return (
        <>
          <P>Hi {name},</P>
          <P>We couldn&apos;t take your payment of {d.amount || "your plan"}. Don&apos;t worry: your children keep learning for the next {d.graceDays || "7"} days while you update your card.</P>
          <Btn href={email.actionUrl ?? "/parent/billing"}>Update my card</Btn>
        </>
      );
    case "grace_reminder":
      return (
        <>
          <P>Hi {name},</P>
          <P>A gentle reminder: we still couldn&apos;t take payment. Access will pause on {d.date || "the end of your grace period"} unless your card is updated.</P>
          <Btn href={email.actionUrl ?? "/parent/billing"}>Update my card</Btn>
        </>
      );
    case "access_paused":
      return (
        <>
          <P>Hi {name},</P>
          <P>Your grace period has ended, so learning access is paused. Your children&apos;s results and progress are kept safe. Update your card and access returns straight away.</P>
          <Btn href={email.actionUrl ?? "/parent/billing"}>Restore access</Btn>
        </>
      );
    case "renewal_reminder":
      return (
        <>
          <P>Hi {name},</P>
          <P>Your plan renews on {d.date && d.date.includes("T") ? formatDate(d.date) : d.date || "soon"} for {d.amount || "the usual amount"} (incl. VAT). Nothing to do if you&apos;d like to carry on.</P>
          <P>Want to change or cancel? You can do it any time; access continues to the end of the period you paid for.</P>
          <Btn href={email.actionUrl ?? "/parent/billing"}>Manage my plan</Btn>
        </>
      );
    case "cancellation":
      return (
        <>
          <P>Hi {name},</P>
          <P>Your plan has been cancelled. Your children keep access until {d.date && d.date.includes("T") ? formatDate(d.date) : d.date || "the end of the paid period"}, then it stops. You won&apos;t be charged again.</P>
          <Btn href={email.actionUrl ?? "/parent/billing"}>Changed your mind? Resume</Btn>
        </>
      );
    case "refund":
      return (
        <>
          <P>Hi {name},</P>
          <P>Your refund of {d.amount || "your payment"} for {d.product || "your purchase"} has been approved. It usually appears on your statement within 5 to 10 working days. Access to this item has been removed.</P>
        </>
      );
    case "ticket_reply":
      return (
        <>
          <P>Hi {name},</P>
          <P>We&apos;ve replied to your request {d.ticket} &ldquo;{d.subject}&rdquo;:</P>
          <blockquote className="my-3 border-l-4 border-[#FF7A59] pl-4 text-[15px] italic text-[#16163F]">{d.reply}</blockquote>
          {email.actionUrl && <Btn href={email.actionUrl}>View the conversation</Btn>}
        </>
      );
    case "weekly_summary":
      return <WeeklySummary email={email} db={db} />;
  }
}

function WeeklySummary({ email, db }: { email: EmailMessage; db?: DemoDB }) {
  const parent = db?.parents.find((p) => p.email === email.to);
  const children = parent && db ? db.children.filter((c) => c.parentId === parent.id) : [];
  const weekAgo = new Date(email.sentAt).getTime() - 7 * 86_400_000;
  return (
    <>
      <P>Hi {email.data.name || parent?.name.split(" ")[0] || "there"},</P>
      <P>Here&apos;s a calm look at this week. This summary is sent to you only, never to your children.</P>
      {children.length === 0 && <P>Add a child and assign a plan to start seeing weekly progress here.</P>}
      {db &&
        children.map((c) => {
          const attempts = db.attempts.filter((a) => a.childId === c.id && a.submittedAt);
          const recent = attempts.filter((a) => new Date(a.submittedAt!).getTime() >= weekAgo);
          const lessons = db.lessonProgress.filter((l) => l.childId === c.id && l.completedAt && new Date(l.completedAt).getTime() >= weekAgo).length;
          const agg: Record<string, { a: number; m: number }> = {};
          attempts.slice(-6).forEach((a) =>
            a.topicBreakdown?.forEach((t) => {
              agg[t.topicId] ??= { a: 0, m: 0 };
              agg[t.topicId].a += t.awarded;
              agg[t.topicId].m += t.max;
            }),
          );
          const topics = Object.entries(agg)
            .map(([id, v]) => ({ title: db.topics.find((t) => t.id === id)?.title ?? id, pct: v.m ? Math.round((v.a / v.m) * 100) : 0 }))
            .sort((a, b) => a.pct - b.pct);
          const weak = topics.filter((t) => t.pct < 60);
          const strong = topics.filter((t) => t.pct >= 80).slice(-2);
          return (
            <div key={c.id} className="my-5 border-t border-[#E4E3F0] pt-4">
              <div className="flex items-center gap-3">
                <Avatar id={c.avatarId} size={40} />
                <div>
                  <div className="text-[16px] font-bold text-[#16163F]">{c.nickname}</div>
                  <div className="text-[13px] text-[#5B5F7A]">
                    Year {c.yearGroup} · {lessons} lesson{lessons === 1 ? "" : "s"} completed · {recent.length} quiz{recent.length === 1 ? "" : "zes"} or mock{recent.length === 1 ? "" : "s"} this week
                  </div>
                </div>
              </div>
              {strong.length > 0 && <P>Going well: {strong.map((t) => `${t.title} (${t.pct}%)`).join(", ")}.</P>}
              {weak.length > 0 ? (
                <P>
                  Needs practice: <strong>{weak.map((t) => `${t.title} (${t.pct}%)`).join(", ")}</strong>. We&apos;ve added a revision lesson and quiz to {c.nickname}&apos;s &ldquo;Revision for Me&rdquo;.
                </P>
              ) : (
                <P>No weak topics this week. Lovely work!</P>
              )}
            </div>
          );
        })}
      <Btn href={email.actionUrl ?? "/parent/progress"}>See full progress</Btn>
      <P>
        <span className="text-[13px] text-[#5B5F7A]">You can turn weekly summaries off in Account Settings.</span>
      </P>
    </>
  );
}

/** Full rendered email with header/footer. */
export function EmailRender({ email, db }: { email: EmailMessage; db?: DemoDB }) {
  return (
    <div className="bg-[#F6F5FF] px-3 py-6 sm:px-6">
      <article className="mx-auto max-w-[560px] overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(22_22_63/0.06)]" aria-label={`Email: ${email.subject}`}>
        <header className="flex items-center gap-2 bg-[#FFF8EF] px-7 py-5">
          <LogoMark className="size-8" />
          <span className="font-display text-[17px] font-extrabold text-[#16163F]">{siteConfig.name}</span>
        </header>
        <div className="h-1.5 bg-[linear-gradient(90deg,#FF7A59,#FFC83D,#22C08A,#4CC3FF)]" aria-hidden />
        <div className="px-7 py-6">
          <h2 className="mb-2 font-display text-[22px] font-bold leading-tight text-[#16163F]">{email.subject}</h2>
          <Body email={email} db={db} />
        </div>
        <footer className="border-t border-[#E4E3F0] px-7 py-5 text-[12px] leading-relaxed text-[#5B5F7A]">
          <p>
            {siteConfig.name} by {siteConfig.parentBrand}. Questions? Reply to this email or contact {siteConfig.supportEmail}.
          </p>
          <p className="mt-2 font-semibold text-[#8A5200]">Demo email: not actually sent. Shown in the demo Email Outbox only.</p>
        </footer>
      </article>
    </div>
  );
}

/** Small meta block (to / trigger / time). */
export function EmailMeta({ email }: { email: EmailMessage }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt className="text-slate">To</dt>
      <dd className="font-medium text-ink">{email.to}</dd>
      <dt className="text-slate">Trigger</dt>
      <dd className="text-ink">{email.trigger}</dd>
      <dt className="text-slate">Sent</dt>
      <dd className="text-ink tabular">{formatDateTime(email.sentAt)}</dd>
      <dt className="text-slate">Template</dt>
      <dd className="text-ink">{TEMPLATE_META[email.template].label}</dd>
    </dl>
  );
}
