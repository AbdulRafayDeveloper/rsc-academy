import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { connectDB } from "@/server/db";

/** An error with a status code and a message that is safe to show the user. */
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/** 401 "unauthorised" means the session is missing or expired: the client may refresh and retry. */
export const unauthorised = (message = "Please sign in.") => new AppError(401, "unauthorised", message);
/** 401 "invalid_credentials" means a wrong password or PIN: the client must not refresh. */
export const invalidCredentials = (message: string, details?: Record<string, unknown>) =>
  new AppError(401, "invalid_credentials", message, details);
export const notFound = (message = "Not found.") => new AppError(404, "not_found", message);

/** MongoDB duplicate key error (a unique index was violated). */
export function isDuplicateKey(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

export function errorResponse(error: AppError) {
  const retryAfter = error.details?.retryAfter;
  return NextResponse.json(
    { error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) } },
    { status: error.status, headers: typeof retryAfter === "number" ? { "Retry-After": String(retryAfter) } : undefined },
  );
}

/** Parse and validate a JSON body. Invalid JSON and invalid fields both become a 400. */
export async function readBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new AppError(400, "invalid_json", "The request body must be JSON.");
  }
  return schema.parse(raw);
}

/**
 * The caller's IP for rate limiting. Uses the LAST X-Forwarded-For entry: it is added by our own
 * proxy (Vercel, Nginx), while earlier entries can be written by the client to dodge limits.
 */
export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",").map((ip) => ip.trim()).filter(Boolean);
  return forwarded?.at(-1) || req.headers.get("x-real-ip") || "unknown";
}

export function userAgent(req: NextRequest): string {
  return (req.headers.get("user-agent") ?? "").slice(0, 300);
}

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Requests that change data must come from this site (CSRF protection on top of SameSite cookies). */
function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

function zodToResponse(error: ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    fields[key] ??= issue.message;
  }
  return NextResponse.json(
    { error: { code: "validation_error", message: "Please check the highlighted fields.", fields } },
    { status: 400 },
  );
}

/**
 * Wraps every route handler: origin check, database connection and one place for error handling.
 * Unknown errors are logged and return a generic message.
 */
export function handle<C>(fn: (req: NextRequest, ctx: C) => Promise<Response>) {
  return async (req: NextRequest, ctx: C): Promise<Response> => {
    try {
      if (MUTATING.has(req.method) && !isSameOrigin(req)) throw new AppError(403, "bad_origin", "This request is not allowed.");
      await connectDB();
      return await fn(req, ctx);
    } catch (error) {
      if (error instanceof AppError) return errorResponse(error);
      if (error instanceof ZodError) return zodToResponse(error);
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, error);
      return errorResponse(new AppError(500, "server_error", "Something went wrong. Please try again."));
    }
  };
}
