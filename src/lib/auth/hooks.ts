"use client";
import { useEffect } from "react";
import { useSessionStore } from "./session-store";

/** The family session (parent or child) on this browser. Loads it once, on first use. */
export function useFamilySession(enabled = true) {
  const { status, session } = useSessionStore((s) => s.family);
  const load = useSessionStore((s) => s.loadFamily);
  useEffect(() => {
    if (enabled && status === "idle") load().catch(() => undefined);
  }, [enabled, status, load]);
  return { status, session, loading: status === "idle" || status === "loading", reload: () => load(true).catch(() => undefined) };
}

/** The signed-in admin. Loads it once, on first use. */
export function useAdminSession(enabled = true) {
  const { status, admin } = useSessionStore((s) => s.admin);
  const load = useSessionStore((s) => s.loadAdmin);
  useEffect(() => {
    if (enabled && status === "idle") load().catch(() => undefined);
  }, [enabled, status, load]);
  return { status, admin, loading: status === "idle" || status === "loading", reload: () => load(true).catch(() => undefined) };
}
