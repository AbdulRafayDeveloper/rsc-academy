"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, Clock, Download, FlaskConical, Mail, RotateCcw, Star, Trash2, WifiOff } from "lucide-react";
import { Logo, Mascot, Scribble } from "@/components/brand";
import { Badge, Button, DemoTag, Field, NativeSelect, Skeleton, Textarea } from "@/components/ui";
import { deleteFeedback, feedbackAsCsv, feedbackAsJson, listFeedback, submitFeedback } from "@/lib/services/feedback";
import { downloadText } from "@/lib/services/reports";
import { useService } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { cn, formatDateTime } from "@/lib/utils";

interface Scenario {
  id: string;
  tag: string;
  title: string;
  expected: string;
  /** Which development account to sign in as (see npm run db:seed). */
  whoLabel: string;
  start: string;
  steps: string[];
}

const CHECKLIST: Scenario[] = [
  { id: "c1", tag: "#1", title: "Parent buys one workbook", expected: "Gets only that workbook, not the full course.", whoLabel: "Nadia (new parent)", start: "/parent/shop", steps: ["Pick “Year 5 Fractions Workbook” in the Shop.", "Pay with test card 4242 4242 4242 4242.", "Add a child and assign the workbook.", "Open the child view: only that workbook appears; courses stay hidden."] },
  { id: "c2", tag: "#2", title: "Parent buys a monthly plan", expected: "Access starts on payment; renewal works; cancellation shown.", whoLabel: "Nadia (new parent)", start: "/parent/shop", steps: ["Choose the Monthly Plan and pay with 4242 4242 4242 4242.", "Open Subscription & Billing to see the renewal date.", "Demo toolbar → +1 month: a renewal payment and receipt appear.", "Cancel: access continues to the end of the period, then stops."] },
  { id: "c3", tag: "#3", title: "Parent has 2 children", expected: "Separate progress, access and paths.", whoLabel: "Sarah (2 children)", start: "/parent/progress", steps: ["Switch between Ayaan and Zara in Progress Reports.", "Each child has their own scores, topics and revision.", "Open each child's view: they only see their own learning."] },
  { id: "c4", tag: "#4", title: "Timed mock + internet drop", expected: "Answers kept, timer correct, score matches the answer key.", whoLabel: "Ayaan (child)", start: "/learn/quizzes", steps: ["Start “Demo Mock (3 minutes)”.", "Answer a few questions, then Demo toolbar → Drop connection.", "Keep answering (saved locally), refresh the page: the timer has kept running.", "Reconnect, then submit or let the time run out: results use the saved answers."] },
  { id: "c5", tag: "#5", title: "Low diagnostic score", expected: "Revision assigned; parent sees the topic breakdown.", whoLabel: "Zara (child)", start: "/learn/quizzes", steps: ["Take the Year 3 Starting Point Check and get some wrong on purpose.", "Results show the topics; weak ones (under 60%) add revision.", "Open “Revision for Me”.", "Log in as Sarah → Progress → Zara: the topic breakdown and revision are listed."] },
  { id: "c6", tag: "#6", title: "Admin fixes a wrong answer", expected: "Fix goes live at once; old attempts keep the answer they were marked with.", whoLabel: "Daniel (Admin)", start: "/admin/questions", steps: ["Open a published question, fix the answer and press Save changes.", "Children now see the fixed question in quizzes.", "Results already taken stay marked against the answer the child saw."] },
  { id: "c7", tag: "#7", title: "Access to someone else's data", expected: "Access denied.", whoLabel: "Ayaan (child)", start: "/parent", steps: ["As a child, open /parent: “Ask a grown-up”.", "As a parent, open /admin: you are sent to the admin sign-in.", "Admin → Audit Log shows who changed what."] },
  { id: "c8", tag: "#8", title: "Failed payment", expected: "No wrong access; grace period, then pause.", whoLabel: "James (failed payment)", start: "/parent/billing", steps: ["James is in the grace period: see the banner and update-card action.", "Demo toolbar → +7 days: access pauses and an email appears in the Outbox.", "Update the card with 4242 4242 4242 4242: access comes back."] },
  { id: "c9", tag: "#9", title: "Emails and data deletion", expected: "Both work end to end (demo).", whoLabel: "Sarah (parent)", start: "/parent/settings", steps: ["Open the Email Outbox: every email the system sent is there, rendered.", "Account Settings → request data deletion (confirmed with your password).", "Admin → Audit Log shows what happened."] },
];

const FLOWS: Scenario[] = [
  { id: "fa", tag: "Flow A", title: "Parent: sign up and buy", expected: "Sign up → add child → checkout → access.", whoLabel: "New visitor", start: "/signup", steps: ["Create an account (any email).", "Add a child with a nickname, picture and PIN.", "Buy something; try card 4000 0000 0000 0002 to see a decline.", "Assign the purchase to the child."] },
  { id: "fb", tag: "Flow B", title: "Child: learn and test", expected: "Only assigned items; auto-marked; revision suggested.", whoLabel: "Ayaan (child)", start: "/learn", steps: ["Continue where you left off.", "Watch a lesson with captions and mark it done.", "Take a topic quiz: marked instantly, topic scores saved."] },
  { id: "fc", tag: "Flow C", title: "Timed 11+ mock", expected: "Deadline timer, autosave, resume, auto-submit.", whoLabel: "Ayaan (child)", start: "/learn/quizzes", steps: ["Start the 3-minute Demo Mock.", "Close the tab and come back: the timer kept running.", "Let it run out: it submits automatically with saved answers."] },
  { id: "fd", tag: "Flow D", title: "Parent: track progress", expected: "Scores by topic, completion, next steps.", whoLabel: "Sarah (parent)", start: "/parent/progress", steps: ["Pick a child and read the topic breakdown.", "See the mock trend chart."] },
  { id: "fe", tag: "Flow E", title: "Content: admin → live", expected: "Draft → publish in one click. No review step.", whoLabel: "Daniel (Admin)", start: "/admin/questions?status=draft", steps: ["Open a draft question and press Save & publish.", "Or select several drafts in the Question Bank and press Publish.", "Add a lesson under Courses & Lessons and publish it the same way."] },
  { id: "ff", tag: "Flow F", title: "Subscription lifecycle", expected: "Active → renews → fails → grace → paused; cancel.", whoLabel: "James (failed payment)", start: "/parent/billing", steps: ["James is in the grace period: see the banner and update-card action.", "Advance the clock 7 days: access pauses (email in Outbox).", "As Admin, refund an order: access is removed immediately."] },
];

export default function DemoGuidePage() {
  const reset = useDemoStore((s) => s.reset);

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
              Accounts and sign-in are real and stored in the database. Purchases, learning and progress still use demo data in this browser:{" "}
              <strong className="text-ink">no real payments are taken, no real emails are sent and nothing is uploaded</strong>.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-slate">
              <DemoTag>Demo</DemoTag> Test card <span className="font-mono text-ink">4242 4242 4242 4242</span> succeeds,{" "}
              <span className="font-mono text-ink">4000 0000 0000 0002</span> is declined. Development accounts are created with <span className="font-mono text-ink">npm run db:seed</span>.
            </div>
          </div>
          <div className="relative hidden lg:block" aria-hidden>
            <div className="absolute -right-24 top-0 size-80 rounded-full bg-sun/50 blur-0" />
            <div className="absolute right-10 top-28 size-48 rounded-[40%_60%_55%_45%] bg-coral/70" />
            <Mascot mood="wave" className="relative ml-auto mt-8 w-56 rotate-3" />
          </div>
        </section>

        {/* Checklist */}
        <ScenarioSection id="checklist" title="Launch test checklist" intro="Each of the nine launch tests from the MVP document, with the account and page to start from." items={CHECKLIST} />
        <ScenarioSection id="flows" title="User flows A to F" intro="The six end-to-end journeys." items={FLOWS} dark />

        {/* Controls */}
        <section className="py-16" aria-labelledby="ctl-h">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 id="ctl-h" className="font-display text-3xl font-bold">
              Demo controls
            </h2>
            <dl className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {[
                { icon: Clock, t: "Demo clock", d: "Move time forward 1 day, 7 days or 1 month to see renewals, grace periods, access expiry, reminder emails and expired reset links." },
                { icon: Mail, t: "Email Outbox", d: "Every email the system “sent” (verification, receipts, failed payments, support messages), rendered as the real branded email.", href: "/demo/outbox" },
                { icon: WifiOff, t: "Connection drop", d: "During a mock, simulate losing Wi-Fi: an offline banner appears, answers queue up and save when you reconnect." },
                { icon: RotateCcw, t: "Reset demo data", d: "Restores orders, progress and content to the starting demo state. Accounts are not affected." },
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
                if (!confirm("Reset all demo data? Purchases, progress and content return to the original demo. Accounts are not affected.")) return;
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
  dark,
}: {
  id: string;
  title: string;
  intro: string;
  items: Scenario[];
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
                  Expected: {s.expected} · Sign in as <strong className={dark ? "text-white" : "text-ink"}>{s.whoLabel}</strong>
                </p>
                <ol className={cn("mt-3 list-decimal space-y-1 pl-5 text-[15px]", dark ? "text-white/90" : "text-ink")}>
                  {s.steps.map((st) => (
                    <li key={st}>{st}</li>
                  ))}
                </ol>
              </div>
              <div className="md:pt-1">
                <Link href={s.start}>
                  <Button variant={dark ? "coral" : "primary"}>
                    Open the start page <ArrowRight className="size-4" aria-hidden />
                  </Button>
                </Link>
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
                {["Homepage", "Pricing & catalogue", "Sign up & checkout", "Parent dashboard", "Progress reports", "Child login", "Learner portal", "Quizzes & mocks", "Admin: content", "Admin: accounts", "Emails", "Other"].map((p) => (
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
