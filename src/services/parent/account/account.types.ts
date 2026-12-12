import type { LoginActivityDto } from "@/services/parent/children/children.types";

export interface ParentDto {
  id: string;
  name: string;
  email: string;
  familyCode: string;
  createdAt: string;
}

export interface ConsentDto {
  termsVersion: string;
  privacyVersion: string;
  acceptedAt: string;
  marketingOptIn: boolean;
}

export interface DataRequestDto {
  id: string;
  kind: "deletion";
  status: "received" | "completed";
  createdAt: string;
}

export interface AccountResponse {
  parent: ParentDto;
  consent: ConsentDto;
  activity: LoginActivityDto[];
  dataRequests: DataRequestDto[];
}
