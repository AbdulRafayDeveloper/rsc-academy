import "server-only";
import type { NextResponse } from "next/server";
import { env } from "./env";
import type { Realm } from "./tokens";

/**
 * Cookie names and options in one place. Admin and family cookies have different names,
 * so an admin and a parent can be signed in on the same browser without clashing.
 */
export const AUTH_COOKIES = {
  admin: { access: "rsc_admin_at", refresh: "rsc_admin_rt", refreshPath: "/api/admin/auth" },
  family: { access: "rsc_family_at", refresh: "rsc_family_rt", refreshPath: "/api/public/auth" },
} as const;

/**
 * Sets both auth cookies. The access cookie lives as long as the session so the proxy can see
 * that someone is signed in; the JWT inside still expires after a few minutes and is refreshed.
 */
export function setAuthCookies(res: NextResponse, realm: Realm, accessToken: string, refreshToken: string, sessionExpiresAt: Date) {
  const names = AUTH_COOKIES[realm];
  const maxAge = Math.max(0, Math.floor((sessionExpiresAt.getTime() - Date.now()) / 1000));
  res.cookies.set(names.access, accessToken, { httpOnly: true, secure: env.isProduction, sameSite: "lax", path: "/", maxAge });
  res.cookies.set(names.refresh, refreshToken, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "strict",
    path: names.refreshPath,
    maxAge,
  });
}

export function clearAuthCookies(res: NextResponse, realm: Realm) {
  const names = AUTH_COOKIES[realm];
  res.cookies.set(names.access, "", { httpOnly: true, secure: env.isProduction, sameSite: "lax", path: "/", maxAge: 0 });
  res.cookies.set(names.refresh, "", {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "strict",
    path: names.refreshPath,
    maxAge: 0,
  });
}
