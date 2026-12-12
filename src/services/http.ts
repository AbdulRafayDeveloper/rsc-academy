import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";

/** Error body returned by every API route: `{ error: { code, message, fields?, details? } }`. */
interface ApiErrorBody {
  error?: { code?: string; message?: string; fields?: Record<string, string>; details?: Record<string, unknown> };
}

/** A failed API call, with a message that is safe to show the user. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** The one axios instance for the app. Cookies carry the session; the frontend never sees tokens. */
export const http = axios.create({
  withCredentials: true,
  headers: { "X-Requested-With": "XMLHttpRequest" },
});

type Realm = "admin" | "family";
const REFRESH_URL: Record<Realm, string> = { admin: "/api/admin/auth/refresh", family: "/api/public/auth/refresh" };

/** Calls where a 401 means "wrong credentials" or "already signing in", never "refresh and retry". */
const NO_REFRESH = /\/auth\/(login|signup|logout|refresh|child-login|parent-unlock|family-lookup)$/;

const realmOf = (url = ""): Realm => (url.startsWith("/api/admin") ? "admin" : "family");

// One refresh at a time per realm: requests that fail together wait for the same refresh.
const inflight: Record<Realm, Promise<boolean> | null> = { admin: null, family: null };

function refresh(realm: Realm): Promise<boolean> {
  inflight[realm] ??= axios
    .post(REFRESH_URL[realm], null, { withCredentials: true, headers: { "X-Requested-With": "XMLHttpRequest" } })
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      inflight[realm] = null;
    });
  return inflight[realm];
}

function toApiError(error: AxiosError<ApiErrorBody>): ApiError {
  const body = error.response?.data?.error;
  if (!error.response) return new ApiError(0, "network_error", "We could not reach the server. Check your connection and try again.");
  return new ApiError(
    error.response.status,
    body?.code ?? "error",
    body?.message ?? "Something went wrong. Please try again.",
    body?.fields,
    body?.details,
  );
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const expired = error.response?.status === 401 && error.response.data?.error?.code === "unauthorised";
    if (expired && config && !config._retried && !NO_REFRESH.test(config.url ?? "")) {
      config._retried = true;
      if (await refresh(realmOf(config.url))) return http(config);
    }
    throw toApiError(error);
  },
);

/** Unwraps the `{ data }` envelope. */
export function unwrap<T>(request: Promise<AxiosResponse<{ data: T }>>): Promise<T> {
  return request.then((response) => response.data.data);
}
