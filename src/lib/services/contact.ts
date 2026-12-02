"use client";
/** Public contact form. Phase 1 has no support tickets: the message is emailed to the team (see /demo/outbox). */
import { mutateDB } from "@/lib/demo-db/store";
import { nowMs } from "@/lib/demo-db/clock";
import { siteConfig } from "@/config/site";
import { latency } from "./_base";
import { sendEmail } from "./email";

export type ContactTopic = "general" | "billing" | "technical" | "content" | "refund";

export interface ContactInput {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
}

export async function submitContactRequest(input: ContactInput): Promise<{ number: string }> {
  await latency();
  const number = `C-${String(nowMs()).slice(-6)}`;
  mutateDB((d) => {
    sendEmail(d, {
      template: "account_message",
      to: siteConfig.supportEmail,
      trigger: "Website contact form",
      subject: `Website (${input.topic}) from ${input.name.trim()}: ref ${number}`,
      data: { name: "team", body: `${input.name.trim()} <${input.email.trim().toLowerCase()}> wrote: ${input.message.trim()}` },
    });
  });
  return { number };
}
