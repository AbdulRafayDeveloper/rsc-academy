import { type NextRequest } from "next/server";
import { familyCodeSchema } from "@/forms/public/family-code.form";
import type { FamilyLookupResponse } from "@/services/public/auth/auth.types";
import { Child } from "@/server/models/child.model";
import { Parent } from "@/server/models/parent.model";
import { clientIp, handle, notFound, ok, readBody } from "@/server/lib/http";
import { toPublicChildDto } from "@/server/lib/mappers";
import { rateLimit } from "@/server/lib/rate-limit";

/** Kids login on a child's own device: family code → the family's profile pictures. */
export const POST = handle(async (req: NextRequest) => {
  await rateLimit(`family-lookup:${clientIp(req)}`, 20, 900);
  const { familyCode } = await readBody(req, familyCodeSchema);

  const parent = await Parent.findOne({ familyCode }).select("_id").lean();
  if (!parent) throw notFound("We could not find that family code. Ask your grown-up to check it.");

  const children = await Child.find({ parentId: parent._id }).sort({ createdAt: 1 }).lean();
  return ok<FamilyLookupResponse>({ familyCode, children: children.map(toPublicChildDto) });
});
