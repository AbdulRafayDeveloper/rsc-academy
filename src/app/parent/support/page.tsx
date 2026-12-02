"use client";
import * as React from "react";
import * as Accordion from "@radix-ui/react-accordion";
import { toast } from "sonner";
import { ChevronDown, Mail, Send } from "lucide-react";
import { Button, ErrorState, Field, NativeSelect, PageHeader, PageSkeleton, Textarea } from "@/components/ui";
import { useService } from "@/lib/hooks";
import { getParentAccount } from "@/lib/services/parent";
import { submitContactRequest, type ContactTopic } from "@/lib/services/contact";
import { siteConfig } from "@/config/site";

const FAQ = [
  { q: "How does my child log in?", a: "On your device, choose \"Who's learning?\" and your child taps their avatar and types their 4-digit PIN. On their own tablet, open Kids login and type your family code once; the tablet remembers it." },
  { q: "What happens if I cancel my plan?", a: "Your children keep access until the end of the period you've paid for, then the content is locked. You can resume before then." },
  { q: "My payment failed. Will access stop?", a: "Not straight away. You have a 7-day grace period with reminder emails. Update your card in Subscription & Billing to keep access." },
  { q: "Why is my child's profile locked?", a: "After 5 wrong PIN attempts we lock the profile to keep it safe. Go to My Children and choose \"Unlock / reset PIN\"." },
  { q: "Who sees my child's results?", a: "Only you. Results are never shared with marketing tools and there are no public profiles, chat or leaderboards." },
];

/** Phase 1 customer support: FAQ, our email address, and a message form that emails the team. */
export default function CustomerSupportPage() {
  const { data, error, loading, reload } = useService(getParentAccount);
  const [topic, setTopic] = React.useState<ContactTopic>("general");
  const [message, setMessage] = React.useState("");
  const [err, setErr] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Error"} onRetry={reload} />;
  const { parent } = data;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 10) {
      setErr("Tell us a little more (at least 10 characters).");
      return;
    }
    setErr(undefined);
    setBusy(true);
    try {
      const r = await submitContactRequest({ name: parent.name, email: parent.email, topic, message });
      toast.success("Message sent", { description: `We'll reply to ${parent.email}. Reference ${r.number}.` });
      setMessage("");
    } catch (er) {
      setErr((er as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Customer Support" description="Answers to common questions, or send us a message. We usually reply within one working day." />

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section aria-labelledby="msg-h">
          <h2 id="msg-h" className="font-display text-2xl font-bold text-ink">
            Send us a message
          </h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate">
            <Mail className="size-4" aria-hidden /> Or email <span className="font-semibold text-ink">{siteConfig.supportEmail}</span>
          </p>
          <form onSubmit={send} noValidate className="mt-5 flex flex-col gap-4">
            <Field id="cs-topic" label="What is it about?">
              <NativeSelect value={topic} onChange={(e) => setTopic(e.target.value as ContactTopic)}>
                <option value="general">General question</option>
                <option value="billing">Plan or payment</option>
                <option value="technical">Something isn&apos;t working</option>
                <option value="content">Lessons and content</option>
              </NativeSelect>
            </Field>
            <Field id="cs-message" label="Message" error={err} hint={`We'll reply to ${parent.email}.`}>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={6} />
            </Field>
            <Button type="submit" className="w-fit" loading={busy}>
              <Send className="size-4" aria-hidden /> Send message
            </Button>
          </form>
        </section>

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
      </div>
    </div>
  );
}
