"use client";
/**
 * Demo database: one Zustand store persisted to localStorage (versioned key, safe fallback).
 * Pages NEVER touch this directly — they call async services in src/lib/services.
 */
import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import type { DemoDB } from "@/types";
import { buildSeed, SCHEMA_VERSION } from "./seed";

const STORAGE_KEY = `rsc-demo-db-v${SCHEMA_VERSION}`;

const memory = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (k) => {
    try { return localStorage.getItem(k); } catch { return memory.get(k) ?? null; }
  },
  setItem: (k, v) => {
    try { localStorage.setItem(k, v); } catch { memory.set(k, v); }
  },
  removeItem: (k) => {
    try { localStorage.removeItem(k); } catch { memory.delete(k); }
  },
};

interface StoreState {
  db: DemoDB;
  hydrated: boolean;
  /** demo-only UI flags (not persisted business data) */
  connectionDropped: boolean;
  mutate: (fn: (db: DemoDB) => void) => void;
  reset: () => void;
  setConnectionDropped: (v: boolean) => void;
}

export const useDemoStore = create<StoreState>()(
  persist(
    (set) => ({
      db: buildSeed(),
      hydrated: false,
      connectionDropped: false,
      mutate: (fn) =>
        set((s) => {
          const next = structuredClone(s.db);
          fn(next);
          return { db: next };
        }),
      reset: () => set({ db: buildSeed(), connectionDropped: false }),
      setConnectionDropped: (v) => set({ connectionDropped: v }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      // Account mirrors are refetched from the API on every load and never written to localStorage.
      partialize: (s) => ({ db: { ...s.db, parents: [], children: [] } }),
      version: SCHEMA_VERSION,
      migrate: () => ({ db: buildSeed() }) as unknown as StoreState,
      // Rehydration runs synchronously inside create(), before useDemoStore exists: defer the flag.
      onRehydrateStorage: () => () => {
        setTimeout(() => useDemoStore.setState({ hydrated: true }), 0);
      },
    },
  ),
);

/** Read-only snapshot for services. */
export const getDB = () => useDemoStore.getState().db;
export const mutateDB = (fn: (db: DemoDB) => void) => useDemoStore.getState().mutate(fn);
