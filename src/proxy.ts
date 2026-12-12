/**
 * Quick route guard. It only checks that the access cookie was signed by this server and
 * redirects obvious cases early; an expired token is fine here because the page refreshes it.
 * The real checks happen in every API route (guards) and in the page shells.
 */
import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIES } from "@/server/lib/cookies";
import { checkAccessSignature } from "@/server/lib/tokens";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const next = encodeURIComponent(pathname + search);
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (/^\/admin(\/|$)/.test(pathname)) {
    const admin = await checkAccessSignature("admin", request.cookies.get(AUTH_COOKIES.admin.access)?.value);
    if (!admin) return to(`/staff/login?next=${next}`);
    return NextResponse.next();
  }

  const family = await checkAccessSignature("family", request.cookies.get(AUTH_COOKIES.family.access)?.value);

  if (/^\/learn(\/|$)/.test(pathname)) {
    if (family?.typ === "parent") return to("/who-is-learning");
    if (family?.typ !== "child") return to("/kids");
    return NextResponse.next();
  }

  // Parent pages, checkout and "Who's learning?". A child's session reaches the shell,
  // which shows the "Ask a grown-up" gate.
  if (!family) return to(`/login?next=${next}`);
  return NextResponse.next();
}

export const config = {
  matcher: ["/parent/:path*", "/admin/:path*", "/learn/:path*", "/checkout/:path*", "/who-is-learning"],
};
