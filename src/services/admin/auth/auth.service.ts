import { ApiError, http, unwrap } from "@/services/http";
import type { AdminLoginRequest } from "@/forms/admin/admin-login.form";
import type { AdminDto } from "./auth.types";

const BASE = "/api/admin/auth";

export const adminAuthService = {
  /** The signed-in admin, or null when nobody is signed in. */
  async getSession(): Promise<AdminDto | null> {
    try {
      return await unwrap(http.get<{ data: AdminDto | null }>(`${BASE}/session`));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },

  login: (body: AdminLoginRequest) => unwrap(http.post<{ data: { admin: AdminDto } }>(`${BASE}/login`, body)).then((r) => r.admin),

  logout: () => http.post(`${BASE}/logout`).then(() => undefined),
};
