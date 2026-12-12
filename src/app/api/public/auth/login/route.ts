import { type NextRequest } from "next/server";
import { loginSchema } from "@/forms/public/login.form";
import { Parent } from "@/server/models/parent.model";
import { AUTH_COOKIES } from "@/server/lib/cookies";
import { clientIp, handle, invalidCredentials, ok, readBody } from "@/server/lib/http";
import { toParentDto } from "@/server/lib/mappers";
import { verifySecret } from "@/server/lib/password";
import { rateLimit } from "@/server/lib/rate-limit";
import { revokeByRefreshToken, startSession } from "@/server/lib/sessions";

/** Parent login with email and password. */
export const POST = handle(async (req: NextRequest) => {
  const input = await readBody(req, loginSchema);
  const ip = clientIp(req);
  await rateLimit(`login:ip:${ip}`, 30, 900);
  await rateLimit(`login:account:${input.email}`, 10, 900);

  const parent = await Parent.findOne({ email: input.email }).select("+passwordHash");
  // Same message whether the email or the password is wrong (no account enumeration).
  if (!(await verifySecret(input.password, parent?.passwordHash)) || !parent) {
    throw invalidCredentials("Email or password is incorrect.");
  }

  await revokeByRefreshToken(req.cookies.get(AUTH_COOKIES.family.refresh)?.value);
  const res = ok({ parent: toParentDto(parent) });
  await startSession(res, req, { type: "parent", id: parent.id });
  return res;
});
