import { type NextRequest } from "next/server";
import { AUTH_COOKIES, clearAuthCookies } from "@/server/lib/cookies";
import { handle, noContent } from "@/server/lib/http";
import { revokeByRefreshToken } from "@/server/lib/sessions";

export const POST = handle(async (req: NextRequest) => {
  await revokeByRefreshToken(req.cookies.get(AUTH_COOKIES.admin.refresh)?.value);
  const res = noContent();
  clearAuthCookies(res, "admin");
  return res;
});
