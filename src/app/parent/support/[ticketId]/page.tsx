"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Badge, Button, ErrorState, PageSkeleton, Textarea } from "@/components/ui";
import { useService } from "@/lib/hooks";
import { closeMyTicket, getMyTicket, replyToTicket } from "@/lib/services/parent";
import { cn, formatDateTime } from "@/lib/utils";

export default function TicketPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const { data: t, error, loading, reload } = useService(() => getMyTicket(ticketId), [ticketId]);
  const [text, setText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  if (loading) return <PageSkeleton />;
  if (error || !t) return <ErrorState error={error ?? "Not found"} onRetry={reload} />;

  return (
    <div className="max-w-3xl">
      <Link href="/parent/support" className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> Help & Support
      </Link>
      <p className="font-mono text-sm text-slate">{t.number}</p>
      <h1 className="mt-1 font-display text-3xl font-bold text-ink">{t.subject}</h1>
      <p className="mt-2 flex items-center gap-2 text-sm text-slate">
        <Badge tone={t.status === "closed" ? "neutral" : t.status === "open" ? "warning" : "info"}>
          {t.status === "closed" ? "Closed" : t.status === "open" ? "Waiting for support" : "Support replied"}
        </Badge>
        Opened {formatDateTime(t.createdAt)}
      </p>

      <ol className="mt-8 space-y-6 border-l-2 border-line pl-6">
        {t.messages.map((m) => (
          <li key={m.id} className="relative">
            <span className={cn("absolute -left-[31px] top-1.5 size-3 rounded-full ring-4 ring-lavender", m.from === "staff" ? "bg-primary" : "bg-coral")} aria-hidden />
            <p className="text-sm">
              <span className="font-semibold text-ink">{m.from === "staff" ? m.authorName : "You"}</span>
              <span className="text-slate"> · {formatDateTime(m.at)}</span>
            </p>
            <p className="mt-1 whitespace-pre-wrap text-ink">{m.text}</p>
          </li>
        ))}
      </ol>

      {t.status !== "closed" ? (
        <form
          className="mt-10 border-t border-line pt-6"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim()) return;
            setBusy(true);
            await replyToTicket(t.id, text);
            setBusy(false);
            setText("");
            toast.success("Reply sent");
          }}
        >
          <label htmlFor="reply" className="text-sm font-semibold text-ink">
            Your reply
          </label>
          <Textarea id="reply" className="mt-1.5" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="mt-3 flex flex-wrap justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={async () => {
                await closeMyTicket(t.id);
                toast.success("Request closed");
              }}
            >
              Close request
            </Button>
            <Button type="submit" loading={busy} disabled={!text.trim()}>
              Send reply
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-10 border-t border-line pt-6 text-slate">
          This request is closed.{" "}
          <Link href="/parent/support" className="font-semibold text-primary underline">
            Start a new one
          </Link>{" "}
          if you need more help.
        </p>
      )}
    </div>
  );
}
