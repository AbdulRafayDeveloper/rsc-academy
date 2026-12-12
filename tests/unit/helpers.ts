import { mutateDB } from "@/lib/demo-db/store";
import { useSessionStore } from "@/lib/auth/session-store";
import { ACCOUNT_IDS } from "@/lib/demo-db/seed/account-ids";
import type { ChildDto } from "@/services/parent/children/children.types";

const C = ACCOUNT_IDS.children;
const P = ACCOUNT_IDS.parents;

const CHILDREN: Record<"ayaan" | "zara", ChildDto> = {
  ayaan: { id: C.ayaan, parentId: P.sarah, nickname: "Ayaan", yearGroup: 5, avatarId: "fox", locked: false, createdAt: "2026-09-01T00:00:00.000Z" },
  zara: { id: C.zara, parentId: P.sarah, nickname: "Zara", yearGroup: 3, avatarId: "panda", locked: false, createdAt: "2026-10-01T00:00:00.000Z" },
};

/** Puts a child's session in the session store, as the API would after a PIN login. */
export function signInChild(name: keyof typeof CHILDREN) {
  const child = CHILDREN[name];
  useSessionStore.setState({
    family: { status: "ready", session: { kind: "child", child, parentFirstName: "Sarah" } },
    admin: { status: "ready", admin: null },
  });
  mutateDB((db) => {
    db.children = [...db.children.filter((c) => c.id !== child.id), { ...child }];
  });
}
