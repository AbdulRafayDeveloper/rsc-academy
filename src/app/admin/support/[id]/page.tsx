"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { useService } from "@/lib/hooks";
import { getTicket, replyTicket, setTicketStatus } from "@/lib/services/admin";
import { Button, ErrorState, Field, PageHeader, PageSkeleton, SectionTitle, Textarea } from "@/components/ui";
import { BackLink, DL, TicketStatusBadge } from "@/components/admin/common";
import { cn, formatDateTime } from "@/lib/utils";

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useService(() => getTicket(id), [id]);
  const [reply, setReply] = React.useState("");
  const [err, setErr] = React.useState<string>();
  const [busy, setBusy] = React.useState<"reply" | "close" | null>(null);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;
  const { ticket, parent } = data;

  const send = async (close: boolean) => {
    if (reply.trim().length < 2) {
      setErr("Write a reply first.");
      return;
    }
    setErr(undefined);
    setBusy(close ? "close" : "reply");
    try {
      await replyTicket(ticket.id, reply, close);
      setReply("");
      toast.success(close ? "Reply sent and ticket closed" : "Reply sent", { description: "The parent gets an email (see Email Outbox)." });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <BackLink href="/admin/support">Support Tickets</BackLink>
      <PageHeader
        eyebrow={<span className="font-mono">{ticket.number}</span>}
        title={ticket.subject}
        description={
          <span className="inline-flex items-center gap-2">
            <TicketStatusBadge status={ticket.status} /> {ticket.category}
          </span>
        }
        actions={
          ticket.status === "closed" ? (
            <Button variant="outline" onClick={() => setTicketStatus(ticket.id, "open").then(() => toast.success("Ticket reopened"))}>
              Reopen
            </Button>
          ) : (
            <Button variant="outline" onClick={() => setTicketStatus(ticket.id, "closed").then(() => toast.success("Ticket closed"))}>
              Close without reply
            </Button>
          )
        }
      />
      <div className="grid gap-12 lg:grid-cols-[1fr_20rem]">
        <section aria-labelledby="thread-h">
          <h2 id="thread-h" className="sr-only">
            Conversation
          </h2>
          <ol className="flex flex-col gap-6">
            {ticket.messages.map((m) => (
              <li key={m.id} className={cn("max-w-2xl", m.from === "staff" && "self-end")}>
                <div className={cn("mb-1 text-xs text-slate", m.from === "staff" && "text-right")}>
                  <span className="font-semibold text-ink">{m.authorName}</span> · {formatDateTime(m.at)}
                </div>
                <p className={cn("whitespace-pre-wrap rounded-2xl px-4 py-3 text-[15px] leading-relaxed", m.from === "staff" ? "bg-primary-soft text-ink" : "bg-white ring-1 ring-line")}>{m.text}</p>
              </li>
            ))}
          </ol>
          {ticket.status !== "closed" ? (
            <div className="mt-10 border-t border-line pt-6">
              <Field id="reply" label="Your reply" error={err} hint="Sent to the parent by email and shown in their Help & Support.">
                <Textarea rows={5} value={reply} onChange={(e) => setReply(e.target.value)} />
              </Field>
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <Button variant="outline" loading={busy === "close"} onClick={() => send(true)}>
                  Reply and close
                </Button>
                <Button loading={busy === "reply"} onClick={() => send(false)}>
                  Send reply
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-10 border-t border-line pt-6 text-sm text-slate">This ticket is closed. Reopen it to reply.</p>
          )}
        </section>
        <aside>
          <SectionTitle>Contact</SectionTitle>
          <DL
            items={[
              ["Name", ticket.contactName],
              ["Email", ticket.contactEmail],
              ["Account", parent ? <Link key="p" href={`/admin/parents/${parent.id}`} className="text-primary hover:underline">Open parent</Link> : "Website visitor"],
              ["Opened", formatDateTime(ticket.createdAt)],
            ]}
          />
        </aside>
      </div>
    </>
  );
}
