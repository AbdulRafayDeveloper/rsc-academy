"use client";
/** Demo clock: now = real now + offset. Advance from the demo toolbar. */
import { getDB, mutateDB } from "./store";

export const nowMs = () => Date.now() + (getDB().clockOffsetMs ?? 0);
export const nowISO = () => new Date(nowMs()).toISOString();
export const DAY_MS = 86_400_000;

export function advanceClock(ms: number) {
  mutateDB((db) => {
    db.clockOffsetMs += ms;
  });
}
