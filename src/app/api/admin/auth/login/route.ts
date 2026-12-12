import { type NextRequest } from "next/server";
import { adminLoginSchema } from "@/forms/admin/admin-login.form";
import { Admin } from "@/server/models/admin.model";
import { AUTH_COOKIES } from "@/server/lib/cookies";
import { clientIp, handle, invalidCredentials, ok, readBody } from "@/server/lib/http";
import { toAdminDto } from "@/server/lib/mappers";
import { verifySecret } from "@/server/lib/password";
import { rateLimit } from "@/server/lib/rate-limit";
import { revokeByRefreshToken, startSession } from "@/server/lib/sessions";

/** Admin sign-in with email and password. There is no admin sign-up: admins are created by the seed. */
export const POST = handle(async (req: NextRequest) => {
  const input = await readBody(req, adminLoginSchema);
  await rateLimit(`admin-login:ip:${clientIp(req)}`, 10, 900);
  await rateLimit(`admin-login:account:${input.email}`, 5, 900);

  const admin = await Admin.findOne({ email: input.email, status: "active" }).select("+passwordHash");
  if (!(await verifySecret(input.password, admin?.passwordHash)) || !admin) {
    throw invalidCredentials("Email or password is incorrect.");
  }

  admin.lastLoginAt = new Date();
  await admin.save();
  await revokeByRefreshToken(req.cookies.get(AUTH_COOKIES.admin.refresh)?.value);
  const res = ok({ admin: toAdminDto(admin) });
  await startSession(res, req, { type: "admin", id: admin.id });
  return res;
});
