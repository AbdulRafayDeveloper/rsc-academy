import { type NextRequest } from "next/server";
import { AUTH_COOKIES, clearAuthCookies } from "@/server/lib/cookies";
import { handle, noContent } from "@/server/lib/http";
import { revokeByRefreshToken } from "@/server/lib/sessions";

/** End the family session on this browser (parent or child). Works even if the access token has expired. */
export const POST = handle(async (req: NextRequest) => {
  await revokeByRefreshToken(req.cookies.get(AUTH_COOKIES.family.refresh)?.value);
  const res = noContent();
  clearAuthCookies(res, "family");
  return res;
});
