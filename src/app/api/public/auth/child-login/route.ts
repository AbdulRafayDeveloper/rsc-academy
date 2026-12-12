import { type NextRequest } from "next/server";
import { PIN_LOCKOUT_ATTEMPTS } from "@/config/accounts";
import { childLoginSchema } from "@/forms/public/child-login.form";
import type { ChildLoginResult } from "@/services/public/auth/auth.types";
import { Child } from "@/server/models/child.model";
import { LoginActivity } from "@/server/models/login-activity.model";
import { Parent } from "@/server/models/parent.model";
import { AUTH_COOKIES } from "@/server/lib/cookies";
import { getFamilyAuth } from "@/server/lib/guards";
import { AppError, clientIp, handle, invalidCredentials, notFound, ok, readBody, unauthorised } from "@/server/lib/http";
import { verifySecret } from "@/server/lib/password";
import { rateLimit } from "@/server/lib/rate-limit";
import { revokeByRefreshToken, startSession } from "@/server/lib/sessions";

/**
 * A child signs in with their 4-digit PIN.
 * - With a family code: on the child's own device.
 * - Without one: on a device where the family is already signed in ("Who's learning?").
 * Five wrong PINs lock the profile until the parent sets a new PIN.
 */
export const POST = handle(async (req: NextRequest) => {
  await rateLimit(`child-login:${clientIp(req)}`, 30, 900);
  const input = await readBody(req, childLoginSchema);

  let parentId: string;
  let method: "family_code" | "who_is_learning";
  if (input.familyCode) {
    const parent = await Parent.findOne({ familyCode: input.familyCode }).select("_id").lean();
    if (!parent) throw notFound("We could not find that family code. Ask your grown-up to check it.");
    parentId = parent._id.toString();
    method = "family_code";
  } else {
    const auth = await getFamilyAuth();
    if (!auth) throw unauthorised("Please ask your grown-up to log in first.");
    parentId = auth.parentId;
    method = "who_is_learning";
  }

  const child = await Child.findOne({ _id: input.childId, parentId }).select("+pinHash");
  if (!child) throw notFound("Profile not found.");
  if (child.lockedAt) {
    throw new AppError(423, "pin_locked", "This profile is locked. Ask your grown-up to unlock it.", { attemptsLeft: 0, locked: true });
  }

  if (await verifySecret(input.pin, child.pinHash)) {
    await Child.updateOne({ _id: child._id }, { $set: { failedPinAttempts: 0 } });
    await LoginActivity.create({ childId: child._id, parentId, outcome: "success", method });
    // The child's session replaces whatever family session was on this device.
    await revokeByRefreshToken(req.cookies.get(AUTH_COOKIES.family.refresh)?.value);
    const res = ok<ChildLoginResult>({ ok: true });
    await startSession(res, req, { type: "child", id: child.id, parentId });
    return res;
  }

  // Count the failure atomically so parallel guesses cannot skip the lockout.
  const updated = await Child.findOneAndUpdate(
    { _id: child._id, lockedAt: null },
    { $inc: { failedPinAttempts: 1 } },
    { returnDocument: "after" },
  ).lean();
  const attempts = updated?.failedPinAttempts ?? PIN_LOCKOUT_ATTEMPTS;
  const locked = attempts >= PIN_LOCKOUT_ATTEMPTS;
  if (locked) await Child.updateOne({ _id: child._id, lockedAt: null }, { $set: { lockedAt: new Date() } });
  await LoginActivity.create({ childId: child._id, parentId, outcome: locked ? "locked" : "wrong_pin", method });

  throw invalidCredentials("That PIN is not right.", { attemptsLeft: Math.max(0, PIN_LOCKOUT_ATTEMPTS - attempts), locked });
});
