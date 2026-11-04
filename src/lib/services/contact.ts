"use client";
/** Public contact form → demo support ticket (admin sees it in Support Tickets). */
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO } from "@/lib/demo-db/clock";
import { uid } from "@/lib/utils";
import type { Ticket } from "@/types";
import { latency } from "./_base";

export interface ContactInput {
  name: string;
  email: string;
  topic: Ticket["category"];
  message: string;
}

export async function submitContactRequest(input: ContactInput): Promise<{ number: string }> {
  await latency();
  const db = getDB();
  const next = 1001 + db.tickets.length;
  const number = `T-${next}`;
  const email = input.email.trim().toLowerCase();
  const parent = db.parents.find((p) => p.email === email);
  const subject = input.message.trim().split(/\s+/).slice(0, 8).join(" ") + (input.message.trim().split(/\s+/).length > 8 ? "…" : "");
  mutateDB((d) => {
    d.tickets.unshift({
      id: uid("tk"),
      number,
      parentId: parent?.id,
      contactName: input.name.trim(),
      contactEmail: email,
      subject: `Website: ${subject}`,
      category: input.topic,
      status: "open",
      createdAt: nowISO(),
      messages: [{ id: uid("m"), from: "parent", authorName: input.name.trim(), at: nowISO(), text: input.message.trim() }],
    });
  });
  return { number };
}
