import { http, unwrap } from "@/services/http";
import type { UnlockLearnerRequest } from "@/forms/admin/unlock-learner.form";
import type { ChildDto } from "@/services/parent/children/children.types";
import type { AdminDirectoryResponse, AdminParentDetailResponse } from "./accounts.types";

export const adminAccountsService = {
  /** Every parent and learner. */
  directory: () => unwrap(http.get<{ data: AdminDirectoryResponse }>("/api/admin/accounts")),

  parent: (id: string) => unwrap(http.get<{ data: AdminParentDetailResponse }>(`/api/admin/parents/${id}`)),

  unlockLearner: (id: string, body: UnlockLearnerRequest) =>
    unwrap(http.post<{ data: { child: ChildDto } }>(`/api/admin/learners/${id}/unlock`, body)).then((r) => r.child),
};
