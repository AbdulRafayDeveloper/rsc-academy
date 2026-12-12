import { http, unwrap } from "@/services/http";
import type { CreateChildRequest, UpdateChildRequest } from "@/forms/parent/child.form";
import type { ChildDetailResponse, ChildDto, ChildrenListResponse } from "./children.types";

const BASE = "/api/parent/children";

export const childrenService = {
  list: () => unwrap(http.get<{ data: ChildrenListResponse }>(BASE)),

  get: (id: string) => unwrap(http.get<{ data: ChildDetailResponse }>(`${BASE}/${id}`)),

  create: (body: CreateChildRequest) => unwrap(http.post<{ data: { child: ChildDto } }>(BASE, body)).then((r) => r.child),

  update: (id: string, body: UpdateChildRequest) =>
    unwrap(http.patch<{ data: { child: ChildDto } }>(`${BASE}/${id}`, body)).then((r) => r.child),

  remove: (id: string) => http.delete(`${BASE}/${id}`).then(() => undefined),

  /** Set a new PIN; also unlocks a locked profile. */
  setPin: (id: string, pin: string) =>
    unwrap(http.post<{ data: { child: ChildDto } }>(`${BASE}/${id}/pin`, { pin })).then((r) => r.child),
};
