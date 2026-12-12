import { http, unwrap } from "@/services/http";
import type { ChangePasswordRequest, DeletionRequestRequest, ProfileRequest } from "@/forms/parent/account.form";
import type { AccountResponse, DataRequestDto, ParentDto } from "./account.types";

const BASE = "/api/parent/account";

export const accountService = {
  get: () => unwrap(http.get<{ data: AccountResponse }>(BASE)),

  updateProfile: (body: ProfileRequest) => unwrap(http.patch<{ data: { parent: ParentDto } }>(BASE, body)),

  changePassword: (body: ChangePasswordRequest) => http.post(`${BASE}/password`, body).then(() => undefined),

  requestDeletion: (body: DeletionRequestRequest) =>
    unwrap(http.post<{ data: { request: DataRequestDto } }>(`${BASE}/deletion-request`, body)).then((r) => r.request),
};
