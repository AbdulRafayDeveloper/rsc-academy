"use client";
/** Demo feedback collection (12): saved in the demo store, exportable as JSON / CSV. No external service. */
import type { Feedback } from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO } from "@/lib/demo-db/clock";
import { uid } from "@/lib/utils";
import { latency, ServiceError } from "./_base";
import { toCsv } from "./reports";

function roleLabel() {
  const db = getDB();
  const s = db.session;
  if (s.kind === "parent") return "parent";
  if (s.kind === "child") return "child";
  if (s.kind === "staff") return db.staff.find((u) => u.id === s.staffId)?.roles.join("+") ?? "staff";
  return "visitor";
}

export async function submitFeedback(input: { page: string; rating: number; comment: string }) {
  await latency();
  if (!input.page.trim()) throw new ServiceError("Tell us which page or flow this is about.");
  if (input.rating < 1 || input.rating > 5) throw new ServiceError("Pick a rating from 1 to 5.");
  if (input.comment.trim().length < 3) throw new ServiceError("Add a short comment.");
  mutateDB((db) => {
    db.feedback.unshift({ id: uid("fb"), page: input.page.trim(), rating: input.rating, comment: input.comment.trim(), at: nowISO(), role: roleLabel() });
  });
}

export async function listFeedback(): Promise<Feedback[]> {
  await latency(60, 120);
  return getDB().feedback;
}

export async function deleteFeedback(id: string) {
  await latency(60, 120);
  mutateDB((db) => {
    db.feedback = db.feedback.filter((f) => f.id !== id);
  });
}

export function feedbackAsJson(items: Feedback[]) {
  return JSON.stringify(items, null, 2);
}
export function feedbackAsCsv(items: Feedback[]) {
  return toCsv(items.map((f) => ({ at: f.at, page: f.page, rating: f.rating, role: f.role, comment: f.comment })));
}
