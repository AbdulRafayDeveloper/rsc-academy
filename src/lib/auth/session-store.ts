"use client";
/**
 * Who is signed in, as reported by the API. Nothing here is persisted: the session cookie is the
 * source of truth and is read again on every page load.
 */
import { create } from "zustand";
import { adminAccountsService } from "@/services/admin/accounts/accounts.service";
import { adminAuthService } from "@/services/admin/auth/auth.service";
import type { AdminDto } from "@/services/admin/auth/auth.types";
import { publicAuthService } from "@/services/public/auth/auth.service";
import type { FamilySessionDto } from "@/services/public/auth/auth.types";
import { mirrorDirectory, mirrorFamilySession } from "@/lib/demo-db/identity-bridge";

export type LoadStatus = "idle" | "loading" | "ready" | "error";

interface SessionState {
  family: { status: LoadStatus; session: FamilySessionDto | null };
  admin: { status: LoadStatus; admin: AdminDto | null };
  loadFamily: (force?: boolean) => Promise<FamilySessionDto | null>;
  loadAdmin: (force?: boolean) => Promise<AdminDto | null>;
  clearFamily: () => void;
  clearAdmin: () => void;
}

let familyRequest: Promise<FamilySessionDto | null> | null = null;
let adminRequest: Promise<AdminDto | null> | null = null;

export const useSessionStore = create<SessionState>()((set, get) => ({
  family: { status: "idle", session: null },
  admin: { status: "idle", admin: null },

  loadFamily: (force = false) => {
    const current = get().family;
    if (!force && current.status === "ready") return Promise.resolve(current.session);
    familyRequest ??= (async () => {
      // A background refresh keeps showing the current session; only the first load shows "loading".
      if (current.status !== "ready") set((s) => ({ family: { ...s.family, status: "loading" } }));
      try {
        const session = await publicAuthService.getSession();
        if (session) mirrorFamilySession(session); // TEMP BRIDGE
        set({ family: { status: "ready", session } });
        return session;
      } catch (error) {
        // A failed background refresh keeps the session already shown.
        if (current.status !== "ready") set((s) => ({ family: { ...s.family, status: "error" } }));
        throw error;
      } finally {
        familyRequest = null;
      }
    })();
    return familyRequest;
  },

  loadAdmin: (force = false) => {
    const current = get().admin;
    if (!force && current.status === "ready") return Promise.resolve(current.admin);
    adminRequest ??= (async () => {
      if (current.status !== "ready") set((s) => ({ admin: { ...s.admin, status: "loading" } }));
      try {
        const admin = await adminAuthService.getSession();
        if (admin) mirrorDirectory(await adminAccountsService.directory()); // TEMP BRIDGE
        set({ admin: { status: "ready", admin } });
        return admin;
      } catch (error) {
        if (current.status !== "ready") set((s) => ({ admin: { ...s.admin, status: "error" } }));
        throw error;
      } finally {
        adminRequest = null;
      }
    })();
    return adminRequest;
  },

  clearFamily: () => set({ family: { status: "ready", session: null } }),
  clearAdmin: () => set({ admin: { status: "ready", admin: null } }),
}));

/** Snapshots for non-React code (demo services during the auth phase). */
export const getFamilySession = () => useSessionStore.getState().family.session;
export const getAdmin = () => useSessionStore.getState().admin.admin;
