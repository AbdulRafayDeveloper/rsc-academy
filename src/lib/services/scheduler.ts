"use client";
/**
 * Demo "cron": runs after the demo clock is advanced. Evaluates renewals, grace periods,
 * cancellations at period end, fixed-duration access expiry and reminder emails.
 * (Implemented by the commerce module; keep the signature stable.)
 */
export async function runScheduledJobs(): Promise<string[]> {
  return [];
}
