/**
 * Seeds the database.
 *
 *   npm run db:seed                 → creates the admin account (from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)
 *   npm run db:seed -- --families   → also creates the development families (password: SEED_FAMILY_PASSWORD)
 *
 * Safe to run again: existing records are kept and passwords are never overwritten.
 * Never run with --families against production.
 */
import mongoose from "mongoose";
import { connectDB } from "@/server/db";
import { Admin } from "@/server/models/admin.model";
import { Child } from "@/server/models/child.model";
import { DataRequest } from "@/server/models/data-request.model";
import { LoginActivity } from "@/server/models/login-activity.model";
import { Parent } from "@/server/models/parent.model";
import { RateLimit } from "@/server/models/rate-limit.model";
import { Session } from "@/server/models/session.model";
import { hashSecret } from "@/server/lib/password";
import { POLICY_VERSIONS, type AVATAR_IDS, type YEAR_GROUPS } from "@/config/accounts";
import { ACCOUNT_IDS } from "@/lib/demo-db/seed/account-ids";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in .env.local before seeding.`);
  return value;
}

const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);

async function seedAdmin() {
  const email = requireEnv("SEED_ADMIN_EMAIL").trim().toLowerCase();
  const password = requireEnv("SEED_ADMIN_PASSWORD");
  if (password.length < 12) throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters.");

  const existing = await Admin.findById(ACCOUNT_IDS.admin);
  if (existing) {
    console.log(`Admin already exists: ${existing.email}`);
    return;
  }
  await Admin.create({ _id: ACCOUNT_IDS.admin, name: "Daniel Okoro", email, passwordHash: await hashSecret(password) });
  console.log(`Admin created: ${email}`);
}

interface FamilySeed {
  id: string;
  name: string;
  email: string;
  familyCode: string;
  joinedDaysAgo: number;
  children: {
    id: string;
    nickname: string;
    yearGroup: (typeof YEAR_GROUPS)[number];
    avatarId: (typeof AVATAR_IDS)[number];
    pin: string;
    goal?: string;
    locked?: boolean;
  }[];
}

const FAMILIES: FamilySeed[] = [
  {
    id: ACCOUNT_IDS.parents.sarah,
    name: "Sarah Khan",
    email: "sarah@rsc-academy.test",
    familyCode: "FAM-7K2Q",
    joinedDaysAgo: 62,
    children: [
      { id: ACCOUNT_IDS.children.ayaan, nickname: "Ayaan", yearGroup: 5, avatarId: "fox", pin: "1234", goal: "Preparing for the 11+" },
      { id: ACCOUNT_IDS.children.zara, nickname: "Zara", yearGroup: 3, avatarId: "panda", pin: "5678" },
    ],
  },
  { id: ACCOUNT_IDS.parents.nadia, name: "Nadia Roberts", email: "nadia@rsc-academy.test", familyCode: "FAM-3MPX", joinedDaysAgo: 1, children: [] },
  {
    id: ACCOUNT_IDS.parents.james,
    name: "James Wright",
    email: "james@rsc-academy.test",
    familyCode: "FAM-4TRL",
    joinedDaysAgo: 75,
    children: [{ id: ACCOUNT_IDS.children.leo, nickname: "Leo", yearGroup: 4, avatarId: "lion", pin: "1111" }],
  },
  {
    id: ACCOUNT_IDS.parents.emma,
    name: "Emma Davies",
    email: "emma@rsc-academy.test",
    familyCode: "FAM-8BNC",
    joinedDaysAgo: 40,
    children: [{ id: ACCOUNT_IDS.children.mia, nickname: "Mia", yearGroup: 5, avatarId: "owl", pin: "2222", locked: true }],
  },
];

async function seedFamilies() {
  const password = requireEnv("SEED_FAMILY_PASSWORD");
  const passwordHash = await hashSecret(password);

  for (const family of FAMILIES) {
    if (await Parent.exists({ _id: family.id })) {
      console.log(`Family already exists: ${family.email}`);
      continue;
    }
    const joined = daysAgo(family.joinedDaysAgo);
    await Parent.create({
      _id: family.id,
      name: family.name,
      email: family.email,
      passwordHash,
      familyCode: family.familyCode,
      consent: { termsVersion: POLICY_VERSIONS.terms, privacyVersion: POLICY_VERSIONS.privacy, acceptedAt: joined, marketingOptIn: false },
      createdAt: joined,
    });
    for (const child of family.children) {
      await Child.create({
        _id: child.id,
        parentId: family.id,
        nickname: child.nickname,
        yearGroup: child.yearGroup,
        avatarId: child.avatarId,
        pinHash: await hashSecret(child.pin),
        goal: child.goal,
        failedPinAttempts: child.locked ? 5 : 0,
        lockedAt: child.locked ? daysAgo(1) : null,
        createdAt: joined,
      });
    }
    console.log(`Family created: ${family.email} (${family.familyCode}, ${family.children.length} children)`);
  }
}

async function main() {
  await connectDB();
  // Create the indexes the app relies on (unique emails, TTL expiry, ...).
  for (const model of [Admin, Parent, Child, Session, LoginActivity, RateLimit, DataRequest]) await model.syncIndexes();

  await seedAdmin();
  if (process.argv.includes("--families")) await seedFamilies();
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
