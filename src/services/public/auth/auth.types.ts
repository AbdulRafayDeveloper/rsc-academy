import type { ParentDto } from "@/services/parent/account/account.types";
import type { AvatarId, ChildDto, YearGroup } from "@/services/parent/children/children.types";

/** Who is signed in on this browser's family session (parent or child), or nobody. */
export type FamilySessionDto =
  | { kind: "parent"; parent: ParentDto; children: ChildDto[] }
  | { kind: "child"; child: ChildDto; parentFirstName: string };

/** What a child's own device may see before signing in: no surnames, no parent details. */
export interface PublicChildDto {
  id: string;
  nickname: string;
  avatarId: AvatarId;
  yearGroup: YearGroup;
  locked: boolean;
}

export interface FamilyLookupResponse {
  familyCode: string;
  children: PublicChildDto[];
}

export type ChildLoginResult = { ok: true } | { ok: false; attemptsLeft: number; locked: boolean };
