"use client";
import * as React from "react";
import Link from "next/link";
import * as Accordion from "@radix-ui/react-accordion";
import { toast } from "sonner";
import { ChevronDown, MessageSquarePlus, Undo2 } from "lucide-react";
import type { Ticket } from "@/types";
import { Badge, Button, Dialog, DialogContent, ErrorState, Field, Input, NativeSelect, PageHeader, PageSkeleton, SectionTitle, Textarea } from "@/components/ui";
import { useService } from "@/lib/hooks";
import { createTicket, listMyTickets, requestRefund } from "@/lib/services/parent";
import { formatDate, formatGBP } from "@/lib/utils";

const FAQ = [
  { q: "How does my child log in?", a: "On your device, choose \"Who's learning?\" and your child taps their avatar and types their 4-digit PIN. On their own tablet, open Kids login and type your family code once; the tablet remembers it." },
  { q: "Can I buy just one workbook?", a: "Yes. Every workbook, mock pack and course can be bought on its own. Buying one workbook unlocks only that workbook." },
  { q: "What happens if I cancel my plan?", a: "Your children keep access until the end of the period you've paid for, then plan content is locked. Single items you bought stay unlocked." },
  { q: "My payment failed. Will access stop?", a: "Not straight away. You have a 7-day grace period with reminder emails. Update your card in Subscription & Billing to keep access." },
  { q: "Why is my child's profile locked?", a: "After 5 wrong PIN attempts we lock the profile to keep it safe. Go to My Children and choose \"Unlock / reset PIN\"." },
  { q: "Who sees my child's results?", a: "Only you. Results are never shared with marketing tools and there are no public profiles, chat or leaderboards." },
];

const STATUS: Record<Ticket["status"], { tone: "warning" | "info" | "neutral"; label: string }> = {
  open: { tone: "warning", label: "Open" },
  awaiting_parent: { tone: "info", label: "Replied" },
  closed: { tone: "neutral", label: "Closed" },
};

export default function SupportPage() {
  const { data, error, loading, reload } = useService(listMyTickets);
  const [newOpen, setNewOpen] = React.useState(false);
  const [refundOpen, setRefundOpen] = React.useState(false);
  const [subject, setSubject] = React.useState("");
  const [category, setCategory] = React.useState<Ticket["category"]>("general");
  const [message, setMessage] = React.useState("");
  const [orderId, setOrderId] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [err, setErr] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Error"} onRetry={reload} />;

  return (
    <div>
      <PageHeader
        title="Help & Support"
        description="Answers to common questions, or send us a message. We usually reply within one working day."
        actions={
          <>
            <Button onClick={() => { setErr(undefined); setNewOpen(true); }}>
              <MessageSquarePlus className="size-4" aria-hidden /> New request
            </Button>
            <Button variant="outline" onClick={() => { setErr(undefined); setOrderId(data.refundableOrders[0]?.id ?? ""); setRefundOpen(true); }}>
              <Undo2 className="size-4" aria-hidden /> Request a refund
            </Button>
          </>
        }
      />

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section aria-labelledby="faq-h">
          <h2 id="faq-h" className="font-display text-2xl font-bold text-ink">
            Common questions
          </h2>
          <Accordion.Root type="single" collapsible className="mt-3 divide-y divide-line border-y border-line">
            {FAQ.map((f, i) => (
              <Accordion.Item key={i} value={`f${i}`}>
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 py-4 text-left font-semibold text-ink hover:text-primary">
                    {f.q}
                    <ChevronDown className="size-5 shrink-0 text-slate transition-transform group-data-[state=open]:rotate-180" aria-hidden />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="pb-4 text-slate">{f.a}</Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </section>

        <section aria-labelledby="t-h">
          <h2 id="t-h" className="font-display text-2xl font-bold text-ink">
            My requests
          </h2>
          {data.tickets.length === 0 ? (
            <p className="mt-3 text-slate">You haven&apos;t sent any requests.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {data.tickets.map((t) => (
                <li key={t.id}>
                  <Link href={`/parent/support/${t.id}`} className="flex flex-wrap items-center gap-3 py-4 hover:text-primary">
                    <span className="font-mono text-xs text-slate">{t.number}</span>
                    <span className="flex-1 font-semibold text-ink">{t.subject}</span>
                    <Badge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Badge>
                    <span className="w-full text-xs text-slate">
                      {formatDate(t.createdAt)} · {t.messages.length} {t.messages.length === 1 ? "message" : "messages"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {data.refunds.length > 0 && (
            <>
              <SectionTitle className="mt-10">Refund requests</SectionTitle>
              <ul className="divide-y divide-line text-sm">
                {data.refunds.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="flex-1 text-ink">
                      {r.product?.title} ({r.order?.number})
                    </span>
                    <span className="tabular">{r.order ? formatGBP(r.order.amountPence) : ""}</span>
                    <Badge tone={r.status === "approved" ? "success" : r.status === "declined" ? "danger" : "warning"}>{r.status}</Badge>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent title="New support request" description="A real person from our team will reply here and by email.">
          <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setErr(undefined);
              try {
                await createTicket({ subject, category, message });
                toast.success("Request sent. We'll reply soon.");
                setNewOpen(false);
                setSubject("");
                setMessage("");
              } catch (er) {
                setErr((er as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field id="subj" label="Subject">
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
            </Field>
            <Field id="cat" label="Topic">
              <NativeSelect value={category} onChange={(e) => setCategory(e.target.value as Ticket["category"])}>
                <option value="general">General question</option>
                <option value="billing">Billing</option>
                <option value="technical">Technical problem</option>
                <option value="content">Lessons and content</option>
              </NativeSelect>
            </Field>
            <Field id="msg" label="Message" error={err}>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setNewOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={busy}>
                Send
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={refundOpen} onOpenChange={setRefundOpen}>
        <DialogContent title="Request a refund" description="If approved, access to the item is removed straight away.">
          {data.refundableOrders.length === 0 ? (
            <p className="text-slate">You have no paid orders to refund.</p>
          ) : (
            <form
              className="flex flex-col gap-4"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setErr(undefined);
                try {
                  await requestRefund(orderId, reason);
                  toast.success("Refund request sent");
                  setRefundOpen(false);
                  setReason("");
                } catch (er) {
                  setErr((er as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Field id="ord" label="Order">
                <NativeSelect value={orderId} onChange={(e) => setOrderId(e.target.value)}>
                  {data.refundableOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.number}: {o.product?.title} ({formatGBP(o.amountPence)}, {formatDate(o.paidAt)})
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field id="reason" label="Why would you like a refund?" error={err}>
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} />
              </Field>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setRefundOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={busy}>
                  Send request
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
