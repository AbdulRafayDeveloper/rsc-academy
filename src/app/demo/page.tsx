"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Clock, Download, FlaskConical, Mail, RotateCcw, Star, Trash2, WifiOff } from "lucide-react";
import { Logo, Mascot, Scribble } from "@/components/brand";
import { Badge, Button, DemoTag, Field, NativeSelect, Skeleton, Textarea } from "@/components/ui";
import { DEMO_ACCOUNTS } from "@/components/shared/demo-toolbar";
import { demoSignIn, logout, type DemoTarget } from "@/lib/services/auth";
import { deleteFeedback, feedbackAsCsv, feedbackAsJson, listFeedback, submitFeedback } from "@/lib/services/feedback";
import { downloadText } from "@/lib/services/reports";
import { useHydrated, useService } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { cn, formatDateTime } from "@/lib/utils";
import { STAFF_MFA_CODE } from "@/lib/demo-db/seed";

type Who = DemoTarget | { kind: "signed_out" };

interface Scenario {
  id: string;
  tag: string;
  title: string;
  expected: string;
  who: Who;
  whoLabel: string;
  start: string;
  steps: string[];
}

const P = (email: string): Who => ({ kind: "parent", email: `${email}@demo.rsc-academy.test` });
const S = (email: string): Who => ({ kind: "staff", email: `${email}@demo.rsc-academy.test` });
const C = (childId: string): Who => ({ kind: "child", childId });

const CHECKLIST: Scenario[] = [
  { id: "c1", tag: "#1", title: "Parent buys one workbook", expected: "Gets only that workbook, not the full course.", who: P("new"), whoLabel: "Nadia (new parent)", start: "/parent/shop", steps: ["Pick “Year 5 Fractions Workbook” in the Shop.", "Pay with test card 4242 4242 4242 4242.", "Add a child and assign the workbook.", "Open the child view: only that workbook appears; courses stay hidden."] },
  { id: "c2", tag: "#2", title: "Parent buys a monthly plan", expected: "Access starts on payment; renewal works; cancellation shown.", who: P("new"), whoLabel: "Nadia (new parent)", start: "/parent/shop", steps: ["Choose the Monthly Plan and pay with 4242 4242 4242 4242.", "Open Subscription & Billing to see the renewal date.", "Demo toolbar → +1 month: a renewal payment and receipt appear.", "Cancel: access continues to the end of the period, then stops."] },
  { id: "c3", tag: "#3", title: "Parent has 2 children", expected: "Separate progress, access and paths.", who: P("sarah"), whoLabel: "Sarah (2 children)", start: "/parent/progress", steps: ["Switch between Ayaan and Zara in Progress Reports.", "Each child has their own scores, topics and revision.", "Open each child's view: they only see their own learning."] },
  { id: "c4", tag: "#4", title: "Timed mock + internet drop", expected: "Answers kept, timer correct, score matches the answer key.", who: C("ch-ayaan"), whoLabel: "Ayaan (child)", start: "/learn/quizzes", steps: ["Start “Demo Mock (3 minutes)”.", "Answer a few questions, then Demo toolbar → Drop connection.", "Keep answering (saved locally), refresh the page: the timer has kept running.", "Reconnect, then submit or let the time run out: results use the saved answers."] },
  { id: "c5", tag: "#5", title: "Low diagnostic score", expected: "Revision assigned; parent sees the topic breakdown.", who: C("ch-zara"), whoLabel: "Zara (child)", start: "/learn/quizzes", steps: ["Take the Year 3 Starting Point Check and get some wrong on purpose.", "Results show the topics; weak ones (under 60%) add revision.", "Open “Revision for Me”.", "Log in as Sarah → Progress → Zara: the topic breakdown and revision are listed."] },
  { id: "c6", tag: "#6", title: "Teacher fixes a wrong answer", expected: "Needs approval; old attempts show the old version.", who: S("teacher"), whoLabel: "Tom (teacher)", start: "/studio/questions", steps: ["Edit a published question and submit the fix: it becomes v2 “In review”.", "Switch to Shola (approver) → Review Queue → compare v1 and v2 side by side, approve.", "Version History shows who changed what; old attempts keep their v1 answer key."] },
  { id: "c7", tag: "#7", title: "Access to someone else's data", expected: "Access denied.", who: S("ops"), whoLabel: "Priya (Ops Admin)", start: "/admin/settings#security", steps: ["As Ops Admin, open Settings → Security: “You do not have access” (logged).", "Reports → CSV export buttons are disabled with an explanation.", "Try /studio/review: denied. As a child, try /parent: “Ask a grown-up”.", "Super Admin → Audit Log shows the denied attempts."] },
  { id: "c8", tag: "#8", title: "Failed payment / webhook sent twice", expected: "No duplicate order, no wrong access.", who: S("super"), whoLabel: "Daniel (Super Admin)", start: "/admin/settings#webhooks", steps: ["Webhook simulator → “Payment completed” → Send the same event twice.", "The second delivery is ignored: one order only (check Orders).", "Send “Payment failed” for James: the plan enters a grace period with an email.", "Advance the clock 7+ days: access pauses."] },
  { id: "c9", tag: "#9", title: "Emails, backup restore, data deletion", expected: "All work end to end (demo).", who: S("super"), whoLabel: "Daniel (Super Admin)", start: "/admin/settings#backups", steps: ["Settings → Backups → Test restore: every table is checked.", "Open the Email Outbox: every email the system sent is there, rendered.", "As Sarah → Account Settings → request data export or deletion."] },
];

const FLOWS: Scenario[] = [
  { id: "fa", tag: "Flow A", title: "Parent: sign up and buy", expected: "Sign up → verify → checkout → access → add child → welcome email.", who: { kind: "signed_out" }, whoLabel: "New visitor", start: "/signup", steps: ["Create an account (any email).", "Open the verification link from the Email Outbox.", "Buy something; try card 4000 0000 0000 0002 to see a decline.", "Add a child and assign the purchase."] },
  { id: "fb", tag: "Flow B", title: "Child: learn and test", expected: "Only assigned items; auto-marked; revision suggested.", who: C("ch-ayaan"), whoLabel: "Ayaan (child)", start: "/learn", steps: ["Continue where you left off.", "Watch a lesson with captions and mark it done.", "Take a topic quiz: marked instantly, topic scores saved."] },
  { id: "fc", tag: "Flow C", title: "Timed 11+ mock", expected: "Deadline timer, autosave, resume, auto-submit.", who: C("ch-ayaan"), whoLabel: "Ayaan (child)", start: "/learn/quizzes", steps: ["Start the 3-minute Demo Mock.", "Close the tab and come back: the timer kept running.", "Let it run out: it submits automatically with saved answers."] },
  { id: "fd", tag: "Flow D", title: "Parent: track progress", expected: "Scores by topic, completion, next steps, weekly email.", who: P("sarah"), whoLabel: "Sarah (parent)", start: "/parent/progress", steps: ["Pick a child and read the topic breakdown.", "See the mock trend chart.", "Toggle the weekly summary in Account Settings; preview it in the Outbox."] },
  { id: "fe", tag: "Flow E", title: "Content: teacher → live", expected: "Draft → review → publish (v1); rejected → back with comments.", who: S("teacher"), whoLabel: "Tom (teacher)", start: "/studio/drafts", steps: ["Open a draft, add an answer key, submit for review.", "See the rejected item and Shola's comments.", "Switch to Shola → Review Queue → approve and publish. Her own draft cannot be approved by her."] },
  { id: "ff", tag: "Flow F", title: "Subscription lifecycle", expected: "Active → renews → fails → grace → paused; cancel; refund.", who: P("late"), whoLabel: "James (failed payment)", start: "/parent/billing", steps: ["James is in the grace period: see the banner and update-card action.", "Advance the clock 7 days: access pauses (email in Outbox).", "As Super Admin, refund an order: access is removed immediately."] },
];

export default function DemoGuidePage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const reset = useDemoStore((s) => s.reset);
  const session = useDemoStore((s) => s.db.session);
  const [starting, setStarting] = React.useState<string | null>(null);

  const go = async (who: Who, href: string, key: string, label: string) => {
    setStarting(key);
    try {
      if (who.kind === "signed_out") await logout();
      else await demoSignIn(who);
      toast.success(who.kind === "signed_out" ? "Signed out. Starting as a new visitor." : `Signed in as ${label}`);
      window.location.assign(href);
    } finally {
      setStarting(null);
    }
  };

  return (
    <div className="min-h-dvh bg-cream">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Homepage">
          <Logo />
        </Link>
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <Link href="/demo/outbox" className="rounded-lg px-3 py-2 hover:bg-white">
            Email Outbox
          </Link>
          <Link href="/" className="rounded-lg px-3 py-2 hover:bg-white">
            Public site
          </Link>
        </nav>
      </header>

      <main id="main">
        {/* Intro */}
        <section className="relative mx-auto grid max-w-6xl gap-10 overflow-hidden px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <FlaskConical className="size-4" aria-hidden /> Client walkthrough
            </p>
            <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Click through the whole academy,{" "}
              <span className="relative inline-block">
                safely
                <Scribble className="absolute -bottom-2 left-0" />
              </span>
              .
            </h1>
            <p className="mt-6 max-w-xl text-lg text-slate">
              This is a clickable MVP prototype with realistic demo data. Business rules really run (access, marking, timers, approvals, versions, webhooks), but{" "}
              <strong className="text-ink">no real payments are taken, no real emails are sent and nothing is uploaded</strong>. Everything lives in this browser.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-slate">
              <DemoTag>Demo</DemoTag> Test card <span className="font-mono text-ink">4242 4242 4242 4242</span> succeeds,{" "}
              <span className="font-mono text-ink">4000 0000 0000 0002</span> is declined. Staff MFA code{" "}
              <span className="font-mono text-ink">{STAFF_MFA_CODE}</span>. Every demo password is <span className="font-mono text-ink">Demo@1234</span>.
            </div>
          </div>
          <div className="relative hidden lg:block" aria-hidden>
            <div className="absolute -right-24 top-0 size-80 rounded-full bg-sun/50 blur-0" />
            <div className="absolute right-10 top-28 size-48 rounded-[40%_60%_55%_45%] bg-coral/70" />
            <Mascot mood="wave" className="relative ml-auto mt-8 w-56 rotate-3" />
          </div>
        </section>

        {/* Accounts */}
        <section className="bg-white py-14" aria-labelledby="acc-h">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 id="acc-h" className="font-display text-3xl font-bold">
              One-click demo accounts
            </h2>
            <p className="mt-1 text-slate">
              Currently: <strong className="text-ink">{hydrated ? (session.kind === "none" ? "signed out" : session.kind) : "…"}</strong>. You can also switch any time from the Demo button in the corner.
            </p>
            <ul className="mt-6 grid gap-x-10 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((a) => (
                <li key={a.label} className="flex items-center justify-between gap-4 border-b border-line py-3.5">
                  <div className="min-w-0">
                    <div className="font-semibold text-ink">{a.label}</div>
                    <div className="text-sm text-slate">
                      {a.hint}
                      {a.target.kind !== "child" && <span className="font-mono"> · {"email" in a.target ? a.target.email : ""}</span>}
                    </div>
                  </div>
                  <Button size="sm" variant="secondary" loading={starting === a.label} onClick={() => go(a.target, a.home, a.label, a.label)}>
                    Sign in
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Checklist */}
        <ScenarioSection id="checklist" title="Launch test checklist" intro="Each of the nine launch tests from the MVP document, with the account and page to start from." items={CHECKLIST} starting={starting} onStart={go} />
        <ScenarioSection id="flows" title="User flows A to F" intro="The six end-to-end journeys." items={FLOWS} starting={starting} onStart={go} dark />

        {/* Controls */}
        <section className="py-16" aria-labelledby="ctl-h">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 id="ctl-h" className="font-display text-3xl font-bold">
              Demo controls
            </h2>
            <dl className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {[
                { icon: Clock, t: "Demo clock", d: "Move time forward 1 day, 7 days or 1 month to see renewals, grace periods, access expiry, reminder emails and expired reset links." },
                { icon: Mail, t: "Email Outbox", d: "Every email the system “sent” (verification, receipts, failed payments, weekly summaries), rendered as the real branded email.", href: "/demo/outbox" },
                { icon: WifiOff, t: "Connection drop", d: "During a mock, simulate losing Wi-Fi: an offline banner appears, answers queue up and save when you reconnect." },
                { icon: RotateCcw, t: "Reset demo data", d: "Restores every account, order and result to the starting demo state and signs everyone out." },
              ].map(({ icon: Icon, t, d, href }) => (
                <div key={t} className="flex gap-4">
                  <Icon className="mt-1 size-6 shrink-0 text-coral" aria-hidden />
                  <div>
                    <dt className="font-semibold text-ink">{href ? <Link href={href} className="hover:text-primary hover:underline">{t}</Link> : t}</dt>
                    <dd className="mt-1 text-slate">{d}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <Button
              variant="outline"
              className="mt-10"
              onClick={() => {
                if (!confirm("Reset all demo data? This signs everyone out and restores the original demo.")) return;
                reset();
                toast.success("Demo data reset");
              }}
            >
              <RotateCcw className="size-4" aria-hidden /> Reset demo data now
            </Button>
          </div>
        </section>

        <FeedbackSection />
      </main>
    </div>
  );
}

function ScenarioSection({
  id,
  title,
  intro,
  items,
  starting,
  onStart,
  dark,
}: {
  id: string;
  title: string;
  intro: string;
  items: Scenario[];
  starting: string | null;
  onStart: (who: Who, href: string, key: string, label: string) => void;
  dark?: boolean;
}) {
  return (
    <section id={id} className={cn("py-16", dark ? "bg-ink text-white" : "")} aria-labelledby={`${id}-h`}>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 id={`${id}-h`} className="font-display text-3xl font-bold">
          {title}
        </h2>
        <p className={cn("mt-1", dark ? "text-white/70" : "text-slate")}>{intro}</p>
        <ol className={cn("mt-8 divide-y", dark ? "divide-white/15" : "divide-line")}>
          {items.map((s) => (
            <li key={s.id} className="grid gap-4 py-7 md:grid-cols-[6rem_1fr_auto] md:gap-8">
              <span className={cn("font-display text-4xl font-extrabold tabular", dark ? "text-sun" : "text-coral")}>{s.tag}</span>
              <div className="min-w-0">
                <h3 className="font-display text-xl font-bold">{s.title}</h3>
                <p className={cn("mt-0.5 text-sm", dark ? "text-white/70" : "text-slate")}>
                  Expected: {s.expected} · Start as <strong className={dark ? "text-white" : "text-ink"}>{s.whoLabel}</strong>
                </p>
                <ol className={cn("mt-3 list-decimal space-y-1 pl-5 text-[15px]", dark ? "text-white/90" : "text-ink")}>
                  {s.steps.map((st) => (
                    <li key={st}>{st}</li>
                  ))}
                </ol>
              </div>
              <div className="md:pt-1">
                <Button variant={dark ? "coral" : "primary"} loading={starting === s.id} onClick={() => onStart(s.who, s.start, s.id, s.whoLabel)}>
                  Start this scenario <ArrowRight className="size-4" aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function FeedbackSection() {
  const { data, loading } = useService(listFeedback);
  const [page, setPage] = React.useState("Homepage");
  const [rating, setRating] = React.useState(0);
  const [comment, setComment] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!rating) errs.rating = "Pick a rating from 1 to 5.";
    if (comment.trim().length < 3) errs.comment = "Add a short comment.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await submitFeedback({ page, rating, comment });
      toast.success("Thanks! Feedback saved in this browser.");
      setComment("");
      setRating(0);
    } catch (er) {
      toast.error((er as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const items = data ?? [];
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <section className="bg-white py-16" aria-labelledby="fb-h">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-2">
        <div>
          <h2 id="fb-h" className="font-display text-3xl font-bold">
            Give feedback
          </h2>
          <p className="mt-1 text-slate">Saved in this browser only. Export it as JSON or CSV and send the file to the team. No external service is used.</p>
          <form onSubmit={submit} className="mt-6 flex flex-col gap-4" noValidate>
            <Field id="fb-page" label="Page or flow">
              <NativeSelect value={page} onChange={(e) => setPage(e.target.value)}>
                {["Homepage", "Pricing & catalogue", "Sign up & checkout", "Parent dashboard", "Progress reports", "Child login", "Learner portal", "Quizzes & mocks", "Content Studio", "Admin Console", "Emails", "Other"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </NativeSelect>
            </Field>
            <fieldset aria-describedby={errors.rating ? "fb-rating-err" : undefined}>
              <legend className="mb-1.5 text-sm font-semibold">Rating</legend>
              <div className="flex gap-1" role="radiogroup" aria-label="Rating out of 5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} star${n === 1 ? "" : "s"}`}
                    onClick={() => setRating(n)}
                    className="rounded-lg p-1.5 hover:bg-sun-soft"
                  >
                    <Star className={cn("size-7", n <= rating ? "fill-sun text-amber" : "text-[#c9c8da]")} aria-hidden />
                  </button>
                ))}
              </div>
              {errors.rating && (
                <p id="fb-rating-err" className="mt-1 text-[13px] font-medium text-danger" role="alert">
                  {errors.rating}
                </p>
              )}
            </fieldset>
            <Field id="fb-comment" label="Comment" error={errors.comment}>
              <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What worked, what was confusing, what's missing?" />
            </Field>
            <div>
              <Button type="submit" loading={busy}>
                Save feedback
              </Button>
            </div>
          </form>
        </div>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold">
              Collected feedback <Badge tone="primary">{items.length}</Badge>
            </h3>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={!items.length} onClick={() => downloadText(`rsc-feedback-${stamp}.json`, feedbackAsJson(items), "application/json")}>
                <Download className="size-4" aria-hidden /> JSON
              </Button>
              <Button size="sm" variant="outline" disabled={!items.length} onClick={() => downloadText(`rsc-feedback-${stamp}.csv`, feedbackAsCsv(items))}>
                <Download className="size-4" aria-hidden /> CSV
              </Button>
            </div>
          </div>
          {loading ? (
            <Skeleton className="mt-4 h-32" />
          ) : items.length === 0 ? (
            <p className="mt-6 text-slate">No feedback yet. The first note you save will appear here.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {items.map((f) => (
                <li key={f.id} className="flex gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold">{f.page}</span>
                      <span className="text-amber-text" aria-label={`${f.rating} out of 5`}>
                        {"★".repeat(f.rating)}
                        <span className="text-[#c9c8da]">{"★".repeat(5 - f.rating)}</span>
                      </span>
                      <span className="text-xs text-slate">
                        {formatDateTime(f.at)} · {f.role}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[15px] text-ink">{f.comment}</p>
                  </div>
                  <Button size="icon" variant="ghost" aria-label="Delete feedback" onClick={() => deleteFeedback(f.id)}>
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
