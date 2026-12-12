import type { ConsentDto, ParentDto } from "@/services/parent/account/account.types";
import type { ChildDto, LoginActivityDto } from "@/services/parent/children/children.types";

export interface AdminParentDto extends ParentDto {
  childCount: number;
}

export interface AdminLearnerDto extends ChildDto {
  parentName: string;
  lastLoginAt?: string;
}

export interface AdminParentDetailResponse {
  parent: ParentDto;
  consent: ConsentDto;
  children: ChildDto[];
  activity: LoginActivityDto[];
}

/** Every parent and learner, used by the admin account pages. */
export interface AdminDirectoryResponse {
  parents: AdminParentDto[];
  learners: AdminLearnerDto[];
}
