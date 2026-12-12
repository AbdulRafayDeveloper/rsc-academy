import "server-only";
import type { Types } from "mongoose";
import type { AdminDto } from "@/services/admin/auth/auth.types";
import type { ConsentDto, DataRequestDto, ParentDto } from "@/services/parent/account/account.types";
import type { ChildDto, LoginActivityDto } from "@/services/parent/children/children.types";
import type { PublicChildDto } from "@/services/public/auth/auth.types";
import type { AdminRecord } from "@/server/models/admin.model";
import type { ChildRecord } from "@/server/models/child.model";
import type { DataRequestRecord } from "@/server/models/data-request.model";
import type { LoginActivityRecord } from "@/server/models/login-activity.model";
import type { ParentRecord } from "@/server/models/parent.model";

/** Map database records to API responses. Only the fields the client needs; never hashes. */
type WithId<T> = T & { _id: Types.ObjectId };

export function toAdminDto(a: WithId<AdminRecord>): AdminDto {
  return { id: a._id.toString(), name: a.name, email: a.email, lastLoginAt: a.lastLoginAt?.toISOString() };
}

export function toParentDto(p: WithId<ParentRecord>): ParentDto {
  return { id: p._id.toString(), name: p.name, email: p.email, familyCode: p.familyCode, createdAt: p.createdAt.toISOString() };
}

export function toConsentDto(p: ParentRecord): ConsentDto {
  return {
    termsVersion: p.consent.termsVersion,
    privacyVersion: p.consent.privacyVersion,
    acceptedAt: p.consent.acceptedAt.toISOString(),
    marketingOptIn: !!p.consent.marketingOptIn,
  };
}

export function toChildDto(c: WithId<ChildRecord>): ChildDto {
  return {
    id: c._id.toString(),
    parentId: c.parentId.toString(),
    nickname: c.nickname,
    yearGroup: c.yearGroup as ChildDto["yearGroup"],
    avatarId: c.avatarId as ChildDto["avatarId"],
    locked: !!c.lockedAt,
    ...(c.goal ? { goal: c.goal } : {}),
    createdAt: c.createdAt.toISOString(),
  };
}

export function toPublicChildDto(c: WithId<ChildRecord>): PublicChildDto {
  return {
    id: c._id.toString(),
    nickname: c.nickname,
    avatarId: c.avatarId as PublicChildDto["avatarId"],
    yearGroup: c.yearGroup as PublicChildDto["yearGroup"],
    locked: !!c.lockedAt,
  };
}

export function toDataRequestDto(r: WithId<DataRequestRecord>): DataRequestDto {
  return { id: r._id.toString(), kind: r.kind, status: r.status, createdAt: r.createdAt.toISOString() };
}

export function toActivityDto(a: WithId<LoginActivityRecord>): LoginActivityDto {
  return {
    id: a._id.toString(),
    childId: a.childId.toString(),
    outcome: a.outcome,
    method: a.method,
    at: a.createdAt.toISOString(),
  };
}
