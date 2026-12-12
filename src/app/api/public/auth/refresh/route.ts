import { type NextRequest } from "next/server";
import { AUTH_COOKIES, clearAuthCookies } from "@/server/lib/cookies";
import { errorResponse, handle, ok, unauthorised } from "@/server/lib/http";
import { rotateSession } from "@/server/lib/sessions";

/** Swap the family refresh token for a new access and refresh token. */
export const POST = handle(async (req: NextRequest) => {
  const res = ok({ refreshed: true });
  const result = await rotateSession(res, req, req.cookies.get(AUTH_COOKIES.family.refresh)?.value, "family");
  if (result.status === "concurrent") return ok({ refreshed: false });
  if (result.status === "invalid") {
    const denied = errorResponse(unauthorised("Your session has ended. Please log in again."));
    clearAuthCookies(denied, "family");
    return denied;
  }
  return res;
});
