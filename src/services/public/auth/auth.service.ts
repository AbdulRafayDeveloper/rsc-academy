import { ApiError, http, unwrap } from "@/services/http";
import type { ChildLoginRequest } from "@/forms/public/child-login.form";
import type { LoginRequest } from "@/forms/public/login.form";
import type { ParentUnlockRequest } from "@/forms/public/parent-unlock.form";
import type { SignupRequest } from "@/forms/public/signup.form";
import type { ParentDto } from "@/services/parent/account/account.types";
import type { ChildLoginResult, FamilyLookupResponse, FamilySessionDto } from "./auth.types";

const BASE = "/api/public/auth";

export const publicAuthService = {
  /** The family session on this browser, or null when nobody is signed in. */
  async getSession(): Promise<FamilySessionDto | null> {
    try {
      return await unwrap(http.get<{ data: FamilySessionDto | null }>(`${BASE}/session`));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },

  signup: (body: SignupRequest) => unwrap(http.post<{ data: { parent: ParentDto } }>(`${BASE}/signup`, body)),

  login: (body: LoginRequest) => unwrap(http.post<{ data: { parent: ParentDto } }>(`${BASE}/login`, body)),

  logout: () => http.post(`${BASE}/logout`).then(() => undefined),

  lookupFamily: (familyCode: string) => unwrap(http.post<{ data: FamilyLookupResponse }>(`${BASE}/family-lookup`, { familyCode })),

  /** Wrong PIN and locked profiles are normal outcomes here, not errors. */
  async childLogin(body: ChildLoginRequest): Promise<ChildLoginResult> {
    try {
      return await unwrap(http.post<{ data: ChildLoginResult }>(`${BASE}/child-login`, body));
    } catch (error) {
      if (error instanceof ApiError && (error.code === "invalid_credentials" || error.code === "pin_locked")) {
        return { ok: false, attemptsLeft: Number(error.details?.attemptsLeft ?? 0), locked: Boolean(error.details?.locked) };
      }
      throw error;
    }
  },

  /** "Ask a grown-up": switch this device from the child's session to the parent's. */
  parentUnlock: (body: ParentUnlockRequest) => unwrap(http.post<{ data: { parent: ParentDto } }>(`${BASE}/parent-unlock`, body)),
};
