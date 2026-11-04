/**
 * Builds the full demo database. Everything here is DEMO DATA.
 * Dates are relative to the moment the seed is built so the demo always looks fresh.
 */
import type {
  Attempt,
  AuditLogEntry,
  Child,
  ContentReview,
  DemoDB,
  EmailMessage,
  Entitlement,
  LessonProgress,
  LoginActivity,
  Notification,
  Order,
  Parent,
  Payment,
  Product,
  Question,
  Receipt,
  Recommendation,
  RefundRequest,
  StaffUser,
  Subscription,
  Ticket,
  VersionEntry,
} from "@/types";
import { hashSecret } from "../hash";
import { mulberry32 } from "@/lib/utils";
import { markAttempt } from "@/lib/services/marking";
import { buildContent, SEED_EPOCH } from "./content";

export const SCHEMA_VERSION = 3;
export const DEMO_PASSWORD = "Demo@1234";
export const STAFF_MFA_CODE = "123456";

const DAY = 86_400_000;

export function buildSeed(nowMs = Date.now()): DemoDB {
  const iso = (offsetDays: number, hour = 0) => new Date(nowMs + offsetDays * DAY + hour * 3_600_000).toISOString();
  const pw = hashSecret(DEMO_PASSWORD);
  const content = buildContent();
  const { courses, lessons, assessments, workbooks, topics } = content;
  const questions: Question[] = content.questions;
  const rand = mulberry32(42);

  /* ---------------- Staff ---------------- */
  const staff: StaffUser[] = [
    { id: "staff-teacher", name: "Tom Hughes", email: "teacher@demo.rsc-academy.test", passwordHash: pw, roles: ["teacher"], mfaEnabled: true, status: "active", lastLoginAt: iso(-1) },
    { id: "staff-shola", name: "Shola A.", email: "shola@demo.rsc-academy.test", passwordHash: pw, roles: ["approver", "teacher"], mfaEnabled: true, status: "active", lastLoginAt: iso(0, -2) },
    { id: "staff-ops", name: "Priya Patel", email: "ops@demo.rsc-academy.test", passwordHash: pw, roles: ["ops_admin"], mfaEnabled: true, status: "active", lastLoginAt: iso(-2) },
    { id: "staff-super", name: "Daniel Okoro", email: "super@demo.rsc-academy.test", passwordHash: pw, roles: ["super_admin"], mfaEnabled: true, status: "active", lastLoginAt: iso(-3) },
    { id: "staff-invited", name: "Grace Lin", email: "grace@demo.rsc-academy.test", passwordHash: pw, roles: ["teacher"], mfaEnabled: false, status: "invited" },
  ];

  /* ---------------- Products (demo prices) ---------------- */
  const allCourseIds = courses.map((c) => c.id);
  const allAssessIds = assessments.map((a) => a.id);
  const allWbIds = workbooks.map((w) => w.id);
  const elevenAssess = assessments.filter((a) => a.courseId === "c-11plus").map((a) => a.id);
  const products: Product[] = [
    { id: "prod-monthly", slug: "monthly-plan", type: "plan", title: "Monthly Plan", subtitle: "Everything, month by month", description: "Every course, quiz, mock and workbook for Years 3 to 5 and the 11+. Cancel any time; access continues to the end of the month you paid for.", pricePence: 1999, vatIncluded: true, accessType: "subscription", interval: "month", extraChildPricePence: 999, childSeats: 1, unlocks: { courseIds: allCourseIds, assessmentIds: allAssessIds, workbookIds: allWbIds }, yearGroups: [3, 4, 5, 6], highlights: ["All four courses", "All quizzes and 3 timed 11+ mocks", "Every PDF workbook", "Weekly progress email"], status: "live", mostPopular: true, demoPrice: true },
    { id: "prod-annual", slug: "annual-plan", type: "plan", title: "Annual Plan", subtitle: "A full school year, best value", description: "Everything in the Monthly Plan for twelve months, paid once a year.", pricePence: 17900, vatIncluded: true, accessType: "subscription", interval: "year", extraChildPricePence: 8900, childSeats: 1, unlocks: { courseIds: allCourseIds, assessmentIds: allAssessIds, workbookIds: allWbIds }, yearGroups: [3, 4, 5, 6], highlights: ["Everything in Monthly", "Two months free compared with monthly", "One payment a year"], status: "live", demoPrice: true },
    { id: "prod-course-11plus", slug: "11-plus-maths-made-easy", type: "course", title: "11+ Maths Made Easy", subtitle: "The complete 11+ maths course", description: "Seven strands of 11+ maths with short video lessons, topic quizzes and three timed mocks. Lifetime access.", pricePence: 3900, vatIncluded: true, accessType: "lifetime", childSeats: 1, unlocks: { courseIds: ["c-11plus"], assessmentIds: elevenAssess, workbookIds: [] }, yearGroups: [5, 6], highlights: ["22 short video lessons", "Topic quizzes with explanations", "3 timed mocks included", "Lifetime access"], status: "live", demoPrice: true },
    { id: "prod-mock-pack", slug: "11-plus-mock-test-pack", type: "mock_pack", title: "11+ Mock Test Pack", subtitle: "3 timed mock exams", description: "Three timed 11+ maths mocks with autosave, resume after Wi-Fi drops, and a topic-by-topic breakdown.", pricePence: 1499, vatIncluded: true, accessType: "lifetime", childSeats: 1, unlocks: { courseIds: [], assessmentIds: ["a-mock-45", "a-mock-20", "a-mock-demo"], workbookIds: [] }, yearGroups: [5, 6], highlights: ["3 timed mocks", "Auto-marked in seconds", "Topic breakdown for parents"], status: "live", demoPrice: true },
    ...workbooks.map<Product>((w) => ({
      id: `prod-${w.id}`,
      slug: w.id.replace(/^wb-/, "workbook-"),
      type: "workbook",
      title: w.title,
      subtitle: "Printable PDF workbook",
      description: `A printable practice workbook with worked examples and an answer page. Download it as many times as you need.`,
      pricePence: 699,
      vatIncluded: true,
      accessType: "lifetime",
      childSeats: 1,
      unlocks: { courseIds: [], assessmentIds: [], workbookIds: [w.id] },
      yearGroups: w.yearGroup === "11plus" ? [5, 6] : [w.yearGroup],
      highlights: [`${w.pages}-page printable PDF`, "Answer page included", "Secure download link"],
      status: "live",
      demoPrice: true,
    })),
    { id: "prod-bundle", slug: "11-plus-complete-bundle", type: "bundle", title: "11+ Complete Bundle", subtitle: "Course + 3 mocks + workbook", description: "11+ Maths Made Easy, the Mock Test Pack and the 11+ Mixed Reasoning Workbook, together for less.", pricePence: 4900, vatIncluded: true, accessType: "lifetime", childSeats: 1, unlocks: { courseIds: ["c-11plus"], assessmentIds: elevenAssess, workbookIds: ["wb-11plus-reasoning"] }, yearGroups: [5, 6], highlights: ["Full 11+ course", "3 timed mocks", "11+ workbook", "Save £11.98 versus buying separately"], status: "live", demoPrice: true },
    { id: "prod-y6-sats", slug: "year-6-sats-pack", type: "workbook", title: "Year 6 SATs Pack", subtitle: "Coming soon", description: "Draft product, not yet live.", pricePence: 999, vatIncluded: true, accessType: "fixed_days", fixedDays: 365, childSeats: 1, unlocks: { courseIds: [], assessmentIds: [], workbookIds: [] }, yearGroups: [6], highlights: [], status: "draft", demoPrice: true },
  ];

  /* ---------------- Parents ---------------- */
  const consent = (d: number) => ({ termsVersion: "2026-11-draft", privacyVersion: "2026-11-draft", acceptedAt: iso(d), marketingOptIn: false });
  const card = { brand: "Visa", last4: "4242", expMonth: 8, expYear: 2029 };
  const parents: Parent[] = [
    { id: "p-sarah", name: "Sarah Khan", email: "sarah@demo.rsc-academy.test", passwordHash: pw, verified: true, createdAt: iso(-62), consent: consent(-62), familyCode: "FAM-7K2Q", weeklySummaryOptIn: true, stripeCustomerId: "cus_demo_sarah", card },
    { id: "p-new", name: "Nadia Roberts", email: "new@demo.rsc-academy.test", passwordHash: pw, verified: true, createdAt: iso(-1), consent: consent(-1), familyCode: "FAM-3MPX", weeklySummaryOptIn: true, stripeCustomerId: "cus_demo_new" },
    { id: "p-unverified", name: "Owen Price", email: "unverified@demo.rsc-academy.test", passwordHash: pw, verified: false, createdAt: iso(0, -3), consent: consent(0), familyCode: "FAM-9HVD", weeklySummaryOptIn: true, stripeCustomerId: "cus_demo_unverified" },
    { id: "p-late", name: "James Wright", email: "late@demo.rsc-academy.test", passwordHash: pw, verified: true, createdAt: iso(-75), consent: consent(-75), familyCode: "FAM-4TRL", weeklySummaryOptIn: false, stripeCustomerId: "cus_demo_late", card: { brand: "Mastercard", last4: "0002", expMonth: 1, expYear: 2027 } },
    { id: "p-emma", name: "Emma Davies", email: "emma@demo.rsc-academy.test", passwordHash: pw, verified: true, createdAt: iso(-40), consent: consent(-40), familyCode: "FAM-8BNC", weeklySummaryOptIn: true, stripeCustomerId: "cus_demo_emma", card: { brand: "Visa", last4: "1881", expMonth: 3, expYear: 2028 } },
  ];

  /* ---------------- Children ---------------- */
  const children: Child[] = [
    { id: "ch-ayaan", parentId: "p-sarah", nickname: "Ayaan", yearGroup: 5, avatarId: "fox", pinHash: hashSecret("1234"), failedPinAttempts: 0, createdAt: iso(-60), goal: "Preparing for the 11+" },
    { id: "ch-zara", parentId: "p-sarah", nickname: "Zara", yearGroup: 3, avatarId: "panda", pinHash: hashSecret("5678"), failedPinAttempts: 0, createdAt: iso(-20) },
    { id: "ch-leo", parentId: "p-late", nickname: "Leo", yearGroup: 4, avatarId: "lion", pinHash: hashSecret("1111"), failedPinAttempts: 0, createdAt: iso(-70) },
    { id: "ch-mia", parentId: "p-emma", nickname: "Mia", yearGroup: 5, avatarId: "owl", pinHash: hashSecret("2222"), failedPinAttempts: 5, lockedAt: iso(-1), createdAt: iso(-39) },
  ];

  /* ---------------- Orders, payments, receipts, subscriptions ---------------- */
  const orders: Order[] = [];
  const payments: Payment[] = [];
  const receipts: Receipt[] = [];
  const subscriptions: Subscription[] = [];
  const entitlements: Entitlement[] = [];
  let orderNo = 10001;
  let rcptNo = 1;
  const vatOf = (gross: number) => Math.round(gross - gross / 1.2);

  const addPaid = (parentId: string, productId: string, daysAgo: number, extraSeats = 0, cardInfo = card) => {
    const p = products.find((x) => x.id === productId)!;
    const amount = p.pricePence + extraSeats * (p.extraChildPricePence ?? 0);
    const orderId = `ord_${orderNo}`;
    const order: Order = {
      id: orderId, number: `RSC-${orderNo++}`, parentId, productId, extraSeats, amountPence: amount, status: "paid",
      createdAt: iso(-daysAgo), paidAt: iso(-daysAgo), stripeSessionId: `cs_demo_${orderId}`,
      events: [
        { at: iso(-daysAgo), type: "checkout.created" },
        { at: iso(-daysAgo), type: "checkout.session.completed", note: `evt_seed_${orderId}` },
        { at: iso(-daysAgo), type: "access.granted" },
        { at: iso(-daysAgo), type: "receipt.emailed" },
      ],
    };
    orders.push(order);
    const payId = `pay_${orderId}`;
    payments.push({ id: payId, orderId, parentId, amountPence: amount, status: "succeeded", at: iso(-daysAgo), cardBrand: cardInfo.brand, cardLast4: cardInfo.last4 });
    receipts.push({ id: `rcpt_${orderId}`, number: `RCPT-2026-${(rcptNo++).toString().padStart(4, "0")}`, parentId, paymentId: payId, description: p.title, amountPence: amount, vatPence: vatOf(amount), issuedAt: iso(-daysAgo) });
    return { order, product: p };
  };

  // Sarah: monthly plan for 2 children, renewed twice
  {
    const { order, product } = addPaid("p-sarah", "prod-monthly", 58, 1);
    const sub: Subscription = { id: "sub_sarah", parentId: "p-sarah", productId: product.id, status: "active", seats: 2, currentPeriodStart: iso(-28), currentPeriodEnd: iso(2), createdAt: iso(-58) };
    subscriptions.push(sub);
    [-28].forEach((d) => {
      const payId = `pay_renew_sarah_${-d}`;
      payments.push({ id: payId, subscriptionId: sub.id, parentId: "p-sarah", amountPence: order.amountPence, status: "succeeded", at: iso(d), cardBrand: "Visa", cardLast4: "4242" });
      receipts.push({ id: `rcpt_${payId}`, number: `RCPT-2026-${(rcptNo++).toString().padStart(4, "0")}`, parentId: "p-sarah", paymentId: payId, description: "Monthly Plan renewal (2 children)", amountPence: order.amountPence, vatPence: vatOf(order.amountPence), issuedAt: iso(d) });
    });
    entitlements.push({ id: "ent_sarah_plan", parentId: "p-sarah", productId: product.id, orderId: order.id, subscriptionId: sub.id, ...product.unlocks, seats: 2, assignedChildIds: ["ch-ayaan", "ch-zara"], startsAt: iso(-58), source: "subscription" });
  }
  // Sarah also bought a Year 5 fractions workbook earlier (lifetime)
  {
    const { order, product } = addPaid("p-sarah", "prod-wb-y5-fractions", 61);
    entitlements.push({ id: "ent_sarah_wb", parentId: "p-sarah", productId: product.id, orderId: order.id, ...product.unlocks, seats: 1, assignedChildIds: ["ch-ayaan"], startsAt: iso(-61), source: "purchase" });
  }
  // James (late): monthly plan in grace period after failed payment
  {
    const { order, product } = addPaid("p-late", "prod-monthly", 73, 0, { brand: "Mastercard", last4: "0002" } as typeof card);
    const sub: Subscription = { id: "sub_late", parentId: "p-late", productId: product.id, status: "past_due_grace", seats: 1, currentPeriodStart: iso(-43), currentPeriodEnd: iso(-3), graceEndsAt: iso(4), createdAt: iso(-73) };
    subscriptions.push(sub);
    payments.push({ id: "pay_late_failed", subscriptionId: sub.id, parentId: "p-late", amountPence: 1999, status: "failed", at: iso(-3), cardBrand: "Mastercard", cardLast4: "0002" });
    entitlements.push({ id: "ent_late_plan", parentId: "p-late", productId: product.id, orderId: order.id, subscriptionId: sub.id, ...product.unlocks, seats: 1, assignedChildIds: ["ch-leo"], startsAt: iso(-73), source: "subscription" });
  }
  // Emma: bundle, then a refunded mock pack
  {
    const { order, product } = addPaid("p-emma", "prod-bundle", 38, 0, { brand: "Visa", last4: "1881" } as typeof card);
    entitlements.push({ id: "ent_emma_bundle", parentId: "p-emma", productId: product.id, orderId: order.id, ...product.unlocks, seats: 1, assignedChildIds: ["ch-mia"], startsAt: iso(-38), source: "purchase" });
    const r = addPaid("p-emma", "prod-mock-pack", 20, 0, { brand: "Visa", last4: "1881" } as typeof card);
    r.order.status = "refunded";
    r.order.refundedAt = iso(-18);
    r.order.events.push({ at: iso(-18), type: "charge.refunded" }, { at: iso(-18), type: "access.revoked", note: "Refund approved: duplicate of bundle content" });
    payments.find((p) => p.orderId === r.order.id)!.status = "refunded";
    entitlements.push({ id: "ent_emma_mock", parentId: "p-emma", productId: r.product.id, orderId: r.order.id, ...r.product.unlocks, seats: 1, assignedChildIds: ["ch-mia"], startsAt: iso(-20), source: "purchase", revokedAt: iso(-18), revokedReason: "Refunded" });
  }
  // Manual grant example
  entitlements.push({ id: "ent_manual_late", parentId: "p-late", productId: "prod-wb-y4-times-tables", courseIds: [], assessmentIds: [], workbookIds: ["wb-y4-times-tables"], seats: 1, assignedChildIds: ["ch-leo"], startsAt: iso(-10), source: "manual_grant", reason: "Goodwill: download link failed at centre event" });

  /* ---------------- Attempts (8 weeks of history) ---------------- */
  const attempts: Attempt[] = [];
  const recommendations: Recommendation[] = [];
  const lessonProgress: LessonProgress[] = [];

  const simulate = (childId: string, assessmentId: string, daysAgo: number, accuracyFor: (topicId: string) => number) => {
    const a = assessments.find((x) => x.id === assessmentId)!;
    const v = a.versions[0];
    const order = v.questionRefs.map((r) => r.questionId);
    const answers: Attempt["answers"] = {};
    order.forEach((qid) => {
      const q = questions.find((x) => x.id === qid)!;
      const key = q.versions[0];
      const right = rand() < accuracyFor(q.topicId);
      if (q.type === "numeric") answers[qid] = right ? String(key.numericAnswer) : String((key.numericAnswer ?? 0) + 1 + Math.floor(rand() * 5));
      else if (q.type === "single") answers[qid] = right ? [...key.correct] : [(key.correct[0] + 1) % key.options.length];
      else answers[qid] = right ? [...key.correct] : [key.correct[0]];
    });
    const started = nowMs - daysAgo * DAY;
    const base: Attempt = {
      id: `att_${childId}_${assessmentId}_${daysAgo}`,
      childId, assessmentId, assessmentVersion: 1,
      answerKeyVersions: Object.fromEntries(order.map((q) => [q, 1])),
      questionOrder: order,
      startedAt: new Date(started).toISOString(),
      deadlineAt: v.settings.timeLimitMin ? new Date(started + v.settings.timeLimitMin * 60_000).toISOString() : undefined,
      answers, flagged: [], status: "submitted",
      submittedAt: new Date(started + 18 * 60_000).toISOString(),
    };
    const marked = markAttempt(base, questions, v.settings.partialCredit);
    const att = { ...base, ...marked };
    attempts.push(att);
    return att;
  };

  // Ayaan: improving mock trend; Fractions stays weak
  const ayaanAcc = (week: number) => (topicId: string) => (topicId.includes("fractions") ? 0.35 + week * 0.02 : 0.55 + week * 0.05);
  [56, 42, 28, 14].forEach((d, i) => simulate("ch-ayaan", i % 2 === 0 ? "a-mock-20" : "a-mock-45", d, ayaanAcc(i)));
  simulate("ch-ayaan", "a-diag-y5", 59, ayaanAcc(0));
  simulate("ch-ayaan", "a-quiz-y5-fractions-1", 9, () => 0.4);
  const lastAyaan = simulate("ch-ayaan", "a-mock-20", 5, ayaanAcc(5));
  simulate("ch-ayaan", "a-quiz-11plus-algebra-1", 3, () => 0.9);
  // Zara: early progress
  simulate("ch-zara", "a-diag-y3", 18, (t) => (t.includes("multiply") ? 0.5 : 0.75));
  simulate("ch-zara", "a-quiz-y3-place-value-1", 10, () => 0.9);
  simulate("ch-zara", "a-quiz-y3-add-subtract-1", 4, () => 0.8);
  // Leo & Mia
  simulate("ch-leo", "a-diag-y4", 30, () => 0.65);
  simulate("ch-mia", "a-mock-45", 12, () => 0.7);

  // Recommendations from weak topics (Ayaan fractions)
  const weak = lastAyaan.topicBreakdown?.find((t) => t.topicId === "t-11plus-fractions");
  if (weak && weak.pct < 60) {
    const rule = content.revisionRules.find((r) => r.topicId === "t-11plus-fractions")!;
    recommendations.push({ id: "rec_ayaan_frac", childId: "ch-ayaan", topicId: rule.topicId, ruleId: rule.id, ruleVersion: 1, fromAttemptId: lastAyaan.id, lessonIds: rule.versions[0].lessonIds, assessmentIds: rule.versions[0].assessmentIds, createdAt: lastAyaan.submittedAt! });
  }
  const zDiag = attempts.find((a) => a.id.startsWith("att_ch-zara_a-diag-y3"));
  const zWeak = zDiag?.topicBreakdown?.find((t) => t.pct < 60);
  if (zWeak) {
    const rule = content.revisionRules.find((r) => r.topicId === zWeak.topicId);
    if (rule) recommendations.push({ id: "rec_zara_1", childId: "ch-zara", topicId: rule.topicId, ruleId: rule.id, ruleVersion: 1, fromAttemptId: zDiag!.id, lessonIds: rule.versions[0].lessonIds, assessmentIds: rule.versions[0].assessmentIds, createdAt: zDiag!.submittedAt! });
  }

  // Lesson progress
  const progressFor = (childId: string, courseId: string, count: number, startDaysAgo: number) => {
    lessons.filter((l) => l.courseId === courseId).slice(0, count).forEach((l, i) => {
      const done = i < count - 1;
      lessonProgress.push({ childId, lessonId: l.id, startedAt: iso(-startDaysAgo + i * 2), completedAt: done ? iso(-startDaysAgo + i * 2, 1) : undefined, positionSec: done ? 0 : 95 });
    });
  };
  progressFor("ch-ayaan", "c-11plus", 11, 50);
  progressFor("ch-ayaan", "c-y5", 5, 30);
  progressFor("ch-zara", "c-y3", 6, 18);
  progressFor("ch-leo", "c-y4", 4, 25);

  /* ---------------- Content workflow ---------------- */
  // Teacher draft, rejected item, items in review; v2 edit of a published question.
  const mkQ = (id: string, topicId: string, authorId: string, status: Question["status"], prompt: string, answer: number, explanation: string): Question => ({
    id, yearGroup: topicId.includes("11plus") ? "11plus" : (Number(topicId.split("-")[1].slice(1)) as 3 | 4 | 5), topicId, type: "numeric", difficulty: 2, marks: 1, status, authorId, currentVersion: 1,
    createdAt: iso(-4), versions: [{ version: 1, prompt, options: [], correct: [], numericAnswer: answer, tolerance: 0, explanation, editedBy: authorId, editedAt: iso(-4) }],
  });
  const qDraft = mkQ("Q-9001", "t-y4-measurement", "staff-teacher", "draft", "How many grams are in 2.25 kg?", 2250, "1 kg = 1,000 g, so 2.25 kg = 2,250 g.");
  const qRejected = mkQ("Q-9002", "t-y5-percentages", "staff-teacher", "rejected", "What is 30% of 90?", 27, "10% of 90 is 9, so 30% is 27.");
  const qReview = mkQ("Q-9003", "t-y3-measurement", "staff-teacher", "in_review", "How many pence are in £3.45?", 345, "£1 = 100p, so £3.45 = 345p.");
  const qShola = mkQ("Q-9004", "t-11plus-ratio", "staff-shola", "in_review", "Share 36 sweets in the ratio 1 : 2. How many in the larger share?", 24, "3 parts = 36, 1 part = 12, larger share = 24.");
  questions.push(qDraft, qRejected, qReview, qShola);

  // A published question with a pending v2 fix (checklist #6): Q-0035 fraction simplification
  const fixQ = questions.find((q) => q.id === "Q-0036");
  if (fixQ) {
    const v1 = fixQ.versions[0];
    fixQ.versions.push({ ...v1, version: 2, explanation: v1.explanation + " (Clarified wording.)", prompt: "Write 18/24 in its simplest form.", editedBy: "staff-teacher", editedAt: iso(-1), changeNote: "Clearer wording for the prompt" });
    fixQ.currentVersion = 2;
    fixQ.status = "in_review";
  }

  const reviews: ContentReview[] = [
    { id: "rev_1", kind: "question", itemId: "Q-9002", version: 1, authorId: "staff-teacher", reviewerId: "staff-shola", status: "rejected", submittedAt: iso(-3), decidedAt: iso(-2), comments: [{ by: "staff-shola", at: iso(-2), text: "Good question, but please add a hint about finding 10% first in the explanation, and set difficulty to 1." }] },
    { id: "rev_2", kind: "question", itemId: "Q-9003", version: 1, authorId: "staff-teacher", status: "in_review", submittedAt: iso(-1), comments: [] },
    { id: "rev_3", kind: "question", itemId: "Q-9004", version: 1, authorId: "staff-shola", status: "in_review", submittedAt: iso(0, -5), comments: [] },
    { id: "rev_4", kind: "question", itemId: "Q-0036", version: 2, authorId: "staff-teacher", status: "in_review", submittedAt: iso(-1), comments: [] },
  ];
  const versionLog: VersionEntry[] = [
    ...questions.filter((q) => q.status === "published").slice(0, 12).flatMap<VersionEntry>((q, i) => [
      { id: `ve_c_${q.id}`, kind: "question", itemId: q.id, version: 1, by: q.authorId, at: SEED_EPOCH, action: "created", summary: "Question created" },
      { id: `ve_p_${q.id}`, kind: "question", itemId: q.id, version: 1, by: "staff-shola", at: new Date(Date.parse(SEED_EPOCH) + (i + 1) * DAY).toISOString(), action: "published", summary: "Approved and published v1" },
    ]),
    { id: "ve_9002_r", kind: "question", itemId: "Q-9002", version: 1, by: "staff-shola", at: iso(-2), action: "rejected", summary: "Rejected: add hint about 10% first" },
    { id: "ve_9003_s", kind: "question", itemId: "Q-9003", version: 1, by: "staff-teacher", at: iso(-1), action: "submitted", summary: "Submitted for review" },
    { id: "ve_0036_e", kind: "question", itemId: "Q-0036", version: 2, by: "staff-teacher", at: iso(-1), action: "edited", summary: "Clearer wording for the prompt" },
  ];

  /* ---------------- Support, refunds ---------------- */
  const tickets: Ticket[] = [
    { id: "tk_1", number: "T-1001", parentId: "p-sarah", contactName: "Sarah Khan", contactEmail: "sarah@demo.rsc-academy.test", subject: "Can Zara use the Year 4 course too?", category: "content", status: "awaiting_parent", createdAt: iso(-6), messages: [
      { id: "m1", from: "parent", authorName: "Sarah Khan", at: iso(-6), text: "Zara is flying through Year 3. Can she try Year 4 lessons as well?" },
      { id: "m2", from: "staff", authorName: "Priya (Support)", at: iso(-5), text: "Yes! Your Monthly Plan covers every course. Zara can open Year 4 from My Courses. Shall we close this ticket?" },
    ] },
    { id: "tk_2", number: "T-1002", parentId: "p-late", contactName: "James Wright", contactEmail: "late@demo.rsc-academy.test", subject: "Payment failed, card expired", category: "billing", status: "open", createdAt: iso(-2), messages: [{ id: "m3", from: "parent", authorName: "James Wright", at: iso(-2), text: "I got an email saying my payment failed. How do I update my card?" }] },
    { id: "tk_3", number: "T-1003", parentId: "p-emma", contactName: "Emma Davies", contactEmail: "emma@demo.rsc-academy.test", subject: "Bought mock pack twice by mistake", category: "refund", status: "closed", createdAt: iso(-19), messages: [
      { id: "m4", from: "parent", authorName: "Emma Davies", at: iso(-19), text: "The bundle already includes the mocks, so I didn't need the mock pack." },
      { id: "m5", from: "staff", authorName: "Priya (Support)", at: iso(-18), text: "Refund approved. You'll see it on your statement within 5 to 10 working days." },
    ] },
    { id: "tk_4", number: "T-1004", contactName: "Visitor", contactEmail: "visitor@example.com", subject: "Do you cover Year 6?", category: "general", status: "open", createdAt: iso(-1), messages: [{ id: "m6", from: "parent", authorName: "Visitor", at: iso(-1), text: "Do you have Year 6 SATs material?" }] },
  ];
  const refunds: RefundRequest[] = [
    { id: "rf_1", parentId: "p-emma", orderId: orders.find((o) => o.status === "refunded")!.id, reason: "Bought mock pack twice (already in bundle)", status: "approved", createdAt: iso(-19), decidedAt: iso(-18), decidedBy: "staff-ops", note: "Duplicate content" },
    { id: "rf_2", parentId: "p-sarah", orderId: orders.find((o) => o.productId === "prod-wb-y5-fractions")!.id, reason: "Printed it at the centre already, didn't need the PDF", status: "pending", createdAt: iso(-1) },
  ];

  /* ---------------- Emails & notifications ---------------- */
  const emails: EmailMessage[] = [
    { id: "em_1", template: "welcome", to: "sarah@demo.rsc-academy.test", subject: "Welcome to RSC Digital Academy", trigger: "Account verified", sentAt: iso(-62), data: { name: "Sarah" } },
    { id: "em_2", template: "payment_success", to: "sarah@demo.rsc-academy.test", subject: "Payment received: Monthly Plan", trigger: "checkout.session.completed", sentAt: iso(-58), data: { name: "Sarah", product: "Monthly Plan (2 children)", amount: "£29.98" } },
    { id: "em_3", template: "weekly_summary", to: "sarah@demo.rsc-academy.test", subject: "Ayaan and Zara's week in maths", trigger: "Weekly summary (Sunday 6pm)", sentAt: iso(-3), data: { name: "Sarah" } },
    { id: "em_4", template: "payment_failed", to: "late@demo.rsc-academy.test", subject: "Your payment didn't go through", trigger: "invoice.payment_failed", sentAt: iso(-3), data: { name: "James", amount: "£19.99", graceDays: "7" } },
    { id: "em_5", template: "refund", to: "emma@demo.rsc-academy.test", subject: "Your refund has been approved", trigger: "charge.refunded", sentAt: iso(-18), data: { name: "Emma", amount: "£14.99", product: "11+ Mock Test Pack" } },
    { id: "em_6", template: "verify_email", to: "unverified@demo.rsc-academy.test", subject: "Please confirm your email address", trigger: "Sign up", sentAt: iso(0, -3), data: { name: "Owen" }, actionUrl: "/verify-email?token=tok_unverified" },
    { id: "em_7", template: "renewal_reminder", to: "sarah@demo.rsc-academy.test", subject: "Your plan renews soon", trigger: "3 days before renewal", sentAt: iso(-1), data: { name: "Sarah", date: iso(2), amount: "£29.98" } },
  ];
  const notifications: Notification[] = [
    { id: "n_1", parentId: "p-sarah", kind: "result", title: "Ayaan finished 11+ Mock Exam B", body: `Scored ${lastAyaan.scorePct}%. Fractions needs practice, so revision has been added.`, at: lastAyaan.submittedAt!, read: false, href: "/parent/progress/ch-ayaan" },
    { id: "n_2", parentId: "p-sarah", kind: "renewal", title: "Plan renews in 2 days", body: "Your Monthly Plan (2 children) renews soon.", at: iso(-1), read: false, href: "/parent/billing" },
    { id: "n_3", parentId: "p-sarah", kind: "summary", title: "Weekly summary sent", body: "Your weekly progress email is in your inbox.", at: iso(-3), read: true },
    { id: "n_4", parentId: "p-sarah", kind: "support", title: "New reply on T-1001", body: "Support replied to your question about Year 4.", at: iso(-5), read: true, href: "/parent/support/tk_1" },
    { id: "n_5", parentId: "p-late", kind: "payment", title: "Payment failed", body: "We couldn't take your payment. Update your card within 7 days to keep access.", at: iso(-3), read: false, href: "/parent/billing" },
  ];

  /* ---------------- Activity & audit ---------------- */
  const loginActivity: LoginActivity[] = [
    { id: "la_1", childId: "ch-ayaan", parentId: "p-sarah", at: iso(-1, 16), outcome: "success", method: "who_is_learning" },
    { id: "la_2", childId: "ch-zara", parentId: "p-sarah", at: iso(-1, 17), outcome: "success", method: "family_code" },
    { id: "la_3", childId: "ch-zara", parentId: "p-sarah", at: iso(-4, 17), outcome: "wrong_pin", method: "family_code" },
    { id: "la_4", childId: "ch-ayaan", parentId: "p-sarah", at: iso(-5, 16), outcome: "success", method: "who_is_learning" },
    { id: "la_5", childId: "ch-mia", parentId: "p-emma", at: iso(-1), outcome: "locked", method: "family_code" },
  ];
  const audit = (d: number, actorId: string, action: string, record: string, detail?: string): AuditLogEntry => {
    const s = staff.find((x) => x.id === actorId)!;
    return { id: `al_${action}_${d}_${record}`.replace(/\s/g, ""), at: iso(d), actorId, actorName: s.name, actorRole: s.roles.join(", "), action, record, detail };
  };
  const auditLog: AuditLogEntry[] = [
    audit(-30, "staff-super", "staff.role_change", "Staff Priya Patel", "Granted ops_admin"),
    audit(-20, "staff-ops", "product.update", "Product prod-bundle", "Price £49.00 (demo)"),
    audit(-18, "staff-ops", "refund.approve", "Refund rf_1", "Access removed for 11+ Mock Test Pack"),
    audit(-10, "staff-ops", "access.grant", "Parent James Wright", "Reason: Goodwill: download link failed at centre event"),
    audit(-2, "staff-shola", "content.reject", "Question Q-9002", "Add hint about 10% first"),
    audit(-1, "staff-teacher", "content.submit", "Question Q-9003"),
    audit(-1, "staff-super", "backup.restore_test", "Backups", "Restore test passed"),
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    clockOffsetMs: 0,
    session: { kind: "none" },
    parents, children, loginActivity, staff, products, orders, payments, receipts, subscriptions, entitlements,
    webhookEvents: [],
    courses, strands: content.strands, topics, lessons, workbooks, lessonProgress, questions, assessments, attempts,
    revisionRules: content.revisionRules, recommendations, reviews, versionLog, auditLog, tickets, refunds, emails, notifications,
    dataRequests: [],
    tokens: [{ token: "tok_unverified", kind: "verify", email: "unverified@demo.rsc-academy.test", expiresAt: iso(1) }],
    feedback: [],
    settings: { vatRatePct: 20, gracePeriodDays: 7, pinLockoutCount: 5, defaultRevisionThreshold: 60, lastBackupAt: iso(0, -6), lastRestoreTestAt: iso(-1), lastRestoreTestResult: "passed", mfaRequiredForStaff: true },
  };
}

export { DAY };
export const topicIdsOf = (db: Pick<DemoDB, "topics">) => db.topics.map((t) => t.id);
