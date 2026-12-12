"use client";
/**
 * TEMP BRIDGE (auth phase). Remove when every module reads accounts from the API.
 *
 * Accounts now live in MongoDB. Modules that still run on the demo store (shop, purchases,
 * progress, admin orders...) look parents and children up in the demo store, so the signed-in
 * family, or for admins every family, is copied there from the API. No secrets are copied.
 */
import type { AdminDirectoryResponse } from "@/services/admin/accounts/accounts.types";
import type { ParentDto } from "@/services/parent/account/account.types";
import type { ChildDto } from "@/services/parent/children/children.types";
import type { FamilySessionDto } from "@/services/public/auth/auth.types";
import type { Child, DemoDB, Parent } from "@/types";
import { mutateDB } from "./store";

function toParent(dto: ParentDto, existing?: Parent): Parent {
  return { ...existing, id: dto.id, name: dto.name, email: dto.email, familyCode: dto.familyCode, createdAt: dto.createdAt };
}

function toChild(dto: ChildDto): Child {
  return {
    id: dto.id,
    parentId: dto.parentId,
    nickname: dto.nickname,
    yearGroup: dto.yearGroup,
    avatarId: dto.avatarId,
    locked: dto.locked,
    createdAt: dto.createdAt,
    ...(dto.goal ? { goal: dto.goal } : {}),
  };
}

function upsertParent(db: DemoDB, dto: ParentDto) {
  const i = db.parents.findIndex((p) => p.id === dto.id);
  if (i === -1) db.parents.push(toParent(dto));
  else db.parents[i] = toParent(dto, db.parents[i]);
}

function replaceChildrenOf(db: DemoDB, parentId: string, children: ChildDto[]) {
  db.children = [...db.children.filter((c) => c.parentId !== parentId), ...children.map(toChild)];
}

export function mirrorFamilySession(session: FamilySessionDto) {
  mutateDB((db) => {
    if (session.kind === "parent") {
      upsertParent(db, session.parent);
      replaceChildrenOf(db, session.parent.id, session.children);
    } else {
      db.children = [...db.children.filter((c) => c.id !== session.child.id), toChild(session.child)];
    }
  });
}

export function mirrorParent(parent: ParentDto) {
  mutateDB((db) => upsertParent(db, parent));
}

export function mirrorChildren(parentId: string, children: ChildDto[]) {
  mutateDB((db) => replaceChildrenOf(db, parentId, children));
}

export function mirrorDirectory(directory: AdminDirectoryResponse) {
  mutateDB((db) => {
    directory.parents.forEach((p) => upsertParent(db, p));
    db.children = directory.learners.map(toChild);
  });
}

/** A new child gets a free seat on the family's subscription plan, if one is left. */
export function onChildAdded(child: ChildDto) {
  mutateDB((db) => {
    db.children = [...db.children.filter((c) => c.id !== child.id), toChild(child)];
    db.entitlements
      .filter((e) => e.parentId === child.parentId && e.subscriptionId && !e.revokedAt && e.assignedChildIds.length < e.seats)
      .forEach((e) => e.assignedChildIds.push(child.id));
  });
}

/** Remove a deleted child's demo learning data and access assignments. */
export function onChildRemoved(childId: string) {
  mutateDB((db) => {
    db.children = db.children.filter((c) => c.id !== childId);
    db.entitlements.forEach((e) => (e.assignedChildIds = e.assignedChildIds.filter((x) => x !== childId)));
    db.attempts = db.attempts.filter((a) => a.childId !== childId);
    db.lessonProgress = db.lessonProgress.filter((a) => a.childId !== childId);
    db.recommendations = db.recommendations.filter((a) => a.childId !== childId);
  });
}

export function clearMirrors() {
  mutateDB((db) => {
    db.parents = [];
    db.children = [];
  });
}
