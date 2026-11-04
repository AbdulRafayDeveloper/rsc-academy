/**
 * Lightweight route guard (demo). Reads the `rsc_session` cookie that mirrors the demo
 * session kind and redirects obvious cases. Real permission checks still happen in the
 * client shells and in every service function.
 */
import { NextResponse, type NextRequest } from "next/server";

type Kind = "none" | "parent" | "child" | "staff" | "staff_pending";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const kind = (request.cookies.get("rsc_session")?.value ?? "none") as Kind;
  const next = encodeURIComponent(pathname + search);
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (pathname === "/parent" || pathname.startsWith("/parent/")) {
    // A child session reaches the shell, which shows the "Ask a grown-up" gate.
    if (kind !== "parent" && kind !== "child") return to(`/login?next=${next}`);
  }

  if (/^\/(studio|admin)(\/|$)/.test(pathname)) {
    if (kind === "staff_pending") return to(`/staff/mfa?next=${next}`);
    if (kind !== "staff") return to(`/staff/login?next=${next}`);
  }

  if (pathname === "/learn" || pathname.startsWith("/learn/")) {
    if (kind === "parent") return to("/who-is-learning");
    if (kind !== "child") return to("/kids");
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/parent/:path*", "/studio/:path*", "/admin/:path*", "/learn/:path*"],
};
