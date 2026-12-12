import { type NextRequest } from "next/server";
import { POLICY_VERSIONS } from "@/config/accounts";
import { signupSchema } from "@/forms/public/signup.form";
import { Parent } from "@/server/models/parent.model";
import { AUTH_COOKIES } from "@/server/lib/cookies";
import { generateFamilyCode } from "@/server/lib/family-code";
import { AppError, clientIp, handle, isDuplicateKey, ok, readBody } from "@/server/lib/http";
import { toParentDto } from "@/server/lib/mappers";
import { hashSecret } from "@/server/lib/password";
import { rateLimit } from "@/server/lib/rate-limit";
import { revokeByRefreshToken, startSession } from "@/server/lib/sessions";

/** Create a parent account and sign the parent in. */
export const POST = handle(async (req: NextRequest) => {
  await rateLimit(`signup:${clientIp(req)}`, 10, 3600);
  const input = await readBody(req, signupSchema);

  if (await Parent.exists({ email: input.email })) {
    throw new AppError(409, "email_taken", "An account with this email already exists. Try logging in.");
  }

  let parent;
  try {
    parent = await Parent.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashSecret(input.password),
      familyCode: await generateFamilyCode(),
      consent: {
        termsVersion: POLICY_VERSIONS.terms,
        privacyVersion: POLICY_VERSIONS.privacy,
        acceptedAt: new Date(),
        marketingOptIn: !!input.marketing,
      },
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError(409, "email_taken", "An account with this email already exists. Try logging in.");
    throw error;
  }

  // Replace any family session already on this browser (e.g. a child's).
  await revokeByRefreshToken(req.cookies.get(AUTH_COOKIES.family.refresh)?.value);
  const res = ok({ parent: toParentDto(parent) }, 201);
  await startSession(res, req, { type: "parent", id: parent.id });
  return res;
});
