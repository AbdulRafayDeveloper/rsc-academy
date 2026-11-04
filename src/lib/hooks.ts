"use client";
/**
 * React hooks for reading demo data. Components call services; services read the store.
 * `useService` re-runs the loader whenever the demo db changes (so every panel stays in sync).
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useDemoStore } from "@/lib/demo-db/store";
import { nowMs } from "@/lib/demo-db/clock";
import type { Session } from "@/types";

/** True once localStorage has been read. Render skeletons until then (avoids hydration mismatch). */
export function useHydrated(): boolean {
  const hydrated = useDemoStore((s) => s.hydrated);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  return hydrated && mounted;
}

export function useSession(): Session {
  return useDemoStore((s) => s.db.session);
}

/** Demo-clock "now" that ticks every `intervalMs` and jumps when the clock is advanced. */
export function useNow(intervalMs = 1000): number {
  const offset = useDemoStore((s) => s.db.clockOffsetMs);
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    setNow(Date.now() + offset);
    const t = setInterval(() => setNow(Date.now() + offset), intervalMs);
    return () => clearInterval(t);
  }, [offset, intervalMs]);
  return now;
}

export interface ServiceState<T> {
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
  reload: () => void;
}

/**
 * Call an async service and re-run whenever the db changes.
 * First load shows `loading` (skeletons); later refreshes are silent.
 */
export function useService<T>(loader: () => Promise<T>, deps: unknown[] = []): ServiceState<T> {
  const hydrated = useHydrated();
  const db = useDemoStore((s) => s.db);
  const [state, setState] = useState<{ data?: T; error?: Error; loading: boolean }>({ loading: true });
  const [tick, setTick] = useState(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const first = useRef(true);

  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    if (first.current) setState((s) => ({ ...s, loading: true }));
    loaderRef
      .current()
      .then((data) => alive && setState({ data, loading: false }))
      .catch((error: Error) => alive && setState({ error, loading: false }))
      .finally(() => {
        first.current = false;
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, db, tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data: state.data, error: state.error, loading: state.loading || !hydrated, reload };
}

/** Run a mutation with pending state. */
export function useAction<A extends unknown[], R>(fn: (...args: A) => Promise<R>) {
  const [pending, setPending] = useState(false);
  const run = useCallback(
    async (...args: A): Promise<R> => {
      setPending(true);
      try {
        return await fn(...args);
      } finally {
        setPending(false);
      }
    },
    [fn],
  );
  return { run, pending };
}

export { nowMs };
