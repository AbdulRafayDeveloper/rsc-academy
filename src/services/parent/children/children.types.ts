import type { AVATAR_IDS, YEAR_GROUPS } from "@/config/accounts";

export type AvatarId = (typeof AVATAR_IDS)[number];
export type YearGroup = (typeof YEAR_GROUPS)[number];

export interface ChildDto {
  id: string;
  parentId: string;
  nickname: string;
  yearGroup: YearGroup;
  avatarId: AvatarId;
  locked: boolean;
  goal?: string;
  createdAt: string;
}

export type LoginOutcome = "success" | "wrong_pin" | "locked" | "unlocked" | "pin_reset";
export type LoginMethod = "who_is_learning" | "family_code" | "parent" | "admin";

export interface LoginActivityDto {
  id: string;
  childId: string;
  outcome: LoginOutcome;
  method: LoginMethod;
  at: string;
}

export interface ChildrenListResponse {
  familyCode: string;
  children: ChildDto[];
  activity: LoginActivityDto[];
}

export interface ChildDetailResponse {
  child: ChildDto;
  activity: LoginActivityDto[];
}
