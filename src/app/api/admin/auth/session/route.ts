import { type NextRequest } from "next/server";
import type { AdminDto } from "@/services/admin/auth/auth.types";
import { Admin } from "@/server/models/admin.model";
import { AUTH_COOKIES } from "@/server/lib/cookies";
import { requireAdmin } from "@/server/lib/guards";
import { AppError, handle, ok, unauthorised } from "@/server/lib/http";
import { toAdminDto } from "@/server/lib/mappers";

/** The signed-in admin, null when nobody is signed in, or 401 when the session needs a refresh. */
export const GET = handle(async (req: NextRequest) => {
  try {
    const { adminId } = await requireAdmin();
    const admin = await Admin.findById(adminId).lean();
    if (!admin) throw unauthorised();
    return ok<AdminDto | null>(toAdminDto(admin));
  } catch (error) {
    const hasRefresh = !!req.cookies.get(AUTH_COOKIES.admin.refresh)?.value;
    if (error instanceof AppError && error.status === 401 && !hasRefresh) return ok<AdminDto | null>(null);
    throw error;
  }
});
