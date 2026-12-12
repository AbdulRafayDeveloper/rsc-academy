/**
 * Builds the full demo database. Everything here is DEMO DATA.
 * Dates are relative to the moment the seed is built so the demo always looks fresh.
 */
import type {
  Attempt,
  AuditLogEntry,
  DemoDB,
  EmailMessage,
  Entitlement,
  LessonProgress,
  Order,
  Payment,
  Product,
  Question,
  Receipt,
  Recommendation,
  Subscription,
} from "@/types";
import { mulberry32 } from "@/lib/utils";
import { markAttempt } from "@/lib/services/marking";
import { buildContent } from "./content";
import { ACCOUNT_IDS } from "./account-ids";

export const SCHEMA_VERSION = 8; // v8: accounts moved to the API (auth phase)

const DAY = 86_400_000;
const ADMIN = ACCOUNT_IDS.admin;
const ADMIN_NAME = "Daniel Okoro";

export function buildSeed(nowMs = Date.now()): DemoDB {
  const iso = (offsetDays: number, hour = 0) => new Date(nowMs + offsetDays * DAY + hour * 3_600_000).toISOString();
  const content = buildContent();
  const { courses, lessons, assessments, workbooks, topics } = content;
  const questions: Question[] = content.questions;
  const rand = mulberry32(42);

  /* ---------------- Products (demo prices) ---------------- */
  const allCourseIds = courses.map((c) => c.id);
  const allAssessIds = assessments.map((a) => a.id);
  const allWbIds = workbooks.map((w) => w.id);
  const elevenAssess = assessments.filter((a) => a.courseId === "c-11plus").map((a) => a.id);
  const products: Product[] = [
    { id: "prod-monthly", slug: "monthly-plan", type: "plan", title: "Monthly Plan", subtitle: "Everything, month by month", description: "Every course, quiz, mock and workbook for Years 3 to 5 and the 11+. Cancel any time; access continues to the end of the month you paid for.", pricePence: 1999, vatIncluded: true, accessType: "subscription", interval: "month", extraChildPricePence: 999, childSeats: 1, unlocks: { courseIds: allCourseIds, assessmentIds: allAssessIds, workbookIds: allWbIds }, yearGroups: [3, 4, 5, 6], highlights: ["All four courses", "All quizzes and 3 timed 11+ mocks", "Every PDF workbook", "Weekly progress email"], status: "live", mostPopular: true, demoPrice: true },
    { id: "prod-annual", slug: "annual-plan", type: "plan", title: "Annual Plan", subtitle: "A full school year, best value", description: "Everything in the Monthly Plan for twelve months, paid once a year.", pricePence: 17900, vatIncluded: true, accessType: "subscription", interval: "year", extraChildPricePence: 8900, childSeats: 1, unlocks: { courseIds: allCourseIds, assessmentIds: allAssessIds, workbookIds: allWbIds }, yearGroups: [3, 4, 5, 6], highlights: ["Everything in Monthly", "Two months free compared with monthly", "One payment a year"], status: "live", demoPrice: true },
    { id: "prod-course-11plus", slug: "11-plus-maths-made-easy", type: "course", title: "11+ Preparation", subtitle: "The complete 11+ maths course", description: "Seven strands of 11+ maths with short video lessons, topic quizzes and three timed mocks. Lifetime access.", pricePence: 3900, vatIncluded: true, accessType: "lifetime", childSeats: 1, unlocks: { courseIds: ["c-11plus"], assessmentIds: elevenAssess, workbookIds: [] }, yearGroups: [5, 6], highlights: ["22 short video lessons", "Topic quizzes with explanations", "3 timed mocks included", "Lifetime access"], status: "live", demoPrice: true },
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
    { id: "prod-bundle", slug: "11-plus-complete-bundle", type: "bundle", title: "11+ Complete Bundle", subtitle: "Course + 3 mocks + workbook", description: "The 11+ Preparation course, the Mock Test Pack and the 11+ Mixed Reasoning Workbook, together for less.", pricePence: 4900, vatIncluded: true, accessType: "lifetime", childSeats: 1, unlocks: { courseIds: ["c-11plus"], assessmentIds: elevenAssess, workbookIds: ["wb-11plus-reasoning"] }, yearGroups: [5, 6], highlights: ["Full 11+ course", "3 timed mocks", "11+ workbook", "Save £11.98 versus buying separately"], status: "live", demoPrice: true },
    { id: "prod-y6-sats", slug: "year-6-sats-pack", type: "workbook", title: "Year 6 SATs Pack", subtitle: "Coming soon", description: "Draft product, not yet live.", pricePence: 999, vatIncluded: true, accessType: "fixed_days", fixedDays: 365, childSeats: 1, unlocks: { courseIds: [], assessmentIds: [], workbookIds: [] }, yearGroups: [6], highlights: [], status: "draft", demoPrice: true },
  ];

  /* ---------------- Parents ---------------- */
  const card = { brand: "Visa", last4: "4242", expMonth: 8, expYear: 2029 };
  const P = ACCOUNT_IDS.parents;
  const C = ACCOUNT_IDS.children;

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
    const { order, product } = addPaid(P.sarah, "prod-monthly", 58, 1);
    const sub: Subscription = { id: "sub_sarah", parentId: P.sarah, productId: product.id, status: "active", seats: 2, currentPeriodStart: iso(-28), currentPeriodEnd: iso(2), createdAt: iso(-58) };
    subscriptions.push(sub);
    [-28].forEach((d) => {
      const payId = `pay_renew_sarah_${-d}`;
      payments.push({ id: payId, subscriptionId: sub.id, parentId: P.sarah, amountPence: order.amountPence, status: "succeeded", at: iso(d), cardBrand: "Visa", cardLast4: "4242" });
      receipts.push({ id: `rcpt_${payId}`, number: `RCPT-2026-${(rcptNo++).toString().padStart(4, "0")}`, parentId: P.sarah, paymentId: payId, description: "Monthly Plan renewal (2 children)", amountPence: order.amountPence, vatPence: vatOf(order.amountPence), issuedAt: iso(d) });
    });
    entitlements.push({ id: "ent_sarah_plan", parentId: P.sarah, productId: product.id, orderId: order.id, subscriptionId: sub.id, ...product.unlocks, seats: 2, assignedChildIds: [C.ayaan, C.zara], startsAt: iso(-58), source: "subscription" });
  }
  // Sarah also bought a Year 5 fractions workbook earlier (lifetime)
  {
    const { order, product } = addPaid(P.sarah, "prod-wb-y5-fractions", 61);
    entitlements.push({ id: "ent_sarah_wb", parentId: P.sarah, productId: product.id, orderId: order.id, ...product.unlocks, seats: 1, assignedChildIds: [C.ayaan], startsAt: iso(-61), source: "purchase" });
  }
  // James (late): monthly plan in grace period after failed payment
  {
    const { order, product } = addPaid(P.james, "prod-monthly", 73, 0, { brand: "Mastercard", last4: "0002" } as typeof card);
    const sub: Subscription = { id: "sub_late", parentId: P.james, productId: product.id, status: "past_due_grace", seats: 1, currentPeriodStart: iso(-43), currentPeriodEnd: iso(-3), graceEndsAt: iso(4), createdAt: iso(-73) };
    subscriptions.push(sub);
    payments.push({ id: "pay_late_failed", subscriptionId: sub.id, parentId: P.james, amountPence: 1999, status: "failed", at: iso(-3), cardBrand: "Mastercard", cardLast4: "0002" });
    entitlements.push({ id: "ent_late_plan", parentId: P.james, productId: product.id, orderId: order.id, subscriptionId: sub.id, ...product.unlocks, seats: 1, assignedChildIds: [C.leo], startsAt: iso(-73), source: "subscription" });
  }
  // Emma: bundle, then a refunded mock pack
  {
    const { order, product } = addPaid(P.emma, "prod-bundle", 38, 0, { brand: "Visa", last4: "1881" } as typeof card);
    entitlements.push({ id: "ent_emma_bundle", parentId: P.emma, productId: product.id, orderId: order.id, ...product.unlocks, seats: 1, assignedChildIds: [C.mia], startsAt: iso(-38), source: "purchase" });
    const r = addPaid(P.emma, "prod-mock-pack", 20, 0, { brand: "Visa", last4: "1881" } as typeof card);
    r.order.status = "refunded";
    r.order.refundedAt = iso(-18);
    r.order.events.push({ at: iso(-18), type: "charge.refunded" }, { at: iso(-18), type: "access.revoked", note: "Refund approved: duplicate of bundle content" });
    payments.find((p) => p.orderId === r.order.id)!.status = "refunded";
    entitlements.push({ id: "ent_emma_mock", parentId: P.emma, productId: r.product.id, orderId: r.order.id, ...r.product.unlocks, seats: 1, assignedChildIds: [C.mia], startsAt: iso(-20), source: "purchase", revokedAt: iso(-18), revokedReason: "Refunded" });
  }
  // Manual grant example
  entitlements.push({ id: "ent_manual_late", parentId: P.james, productId: "prod-wb-y4-times-tables", courseIds: [], assessmentIds: [], workbookIds: ["wb-y4-times-tables"], seats: 1, assignedChildIds: [C.leo], startsAt: iso(-10), source: "manual_grant", reason: "Goodwill: download link failed at centre event" });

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
  [56, 42, 28, 14].forEach((d, i) => simulate(C.ayaan, i % 2 === 0 ? "a-mock-20" : "a-mock-45", d, ayaanAcc(i)));
  simulate(C.ayaan, "a-diag-y5", 59, ayaanAcc(0));
  simulate(C.ayaan, "a-quiz-y5-fractions-1", 9, () => 0.4);
  const lastAyaan = simulate(C.ayaan, "a-mock-20", 5, ayaanAcc(5));
  simulate(C.ayaan, "a-quiz-11plus-algebra-1", 3, () => 0.9);
  // Zara: early progress
  simulate(C.zara, "a-diag-y3", 18, (t) => (t.includes("multiply") ? 0.5 : 0.75));
  simulate(C.zara, "a-quiz-y3-place-value-1", 10, () => 0.9);
  simulate(C.zara, "a-quiz-y3-add-subtract-1", 4, () => 0.8);
  // Leo & Mia
  simulate(C.leo, "a-diag-y4", 30, () => 0.65);
  simulate(C.mia, "a-mock-45", 12, () => 0.7);

  // Recommendations from weak topics (Ayaan fractions)
  const weak = lastAyaan.topicBreakdown?.find((t) => t.topicId === "t-11plus-fractions");
  if (weak && weak.pct < 60) {
    const rule = content.revisionRules.find((r) => r.topicId === "t-11plus-fractions")!;
    recommendations.push({ id: "rec_ayaan_frac", childId: C.ayaan, topicId: rule.topicId, ruleId: rule.id, ruleVersion: 1, fromAttemptId: lastAyaan.id, lessonIds: rule.versions[0].lessonIds, assessmentIds: rule.versions[0].assessmentIds, createdAt: lastAyaan.submittedAt! });
  }
  const zDiag = attempts.find((a) => a.id.startsWith("att_ch-zara_a-diag-y3"));
  const zWeak = zDiag?.topicBreakdown?.find((t) => t.pct < 60);
  if (zWeak) {
    const rule = content.revisionRules.find((r) => r.topicId === zWeak.topicId);
    if (rule) recommendations.push({ id: "rec_zara_1", childId: C.zara, topicId: rule.topicId, ruleId: rule.id, ruleVersion: 1, fromAttemptId: zDiag!.id, lessonIds: rule.versions[0].lessonIds, assessmentIds: rule.versions[0].assessmentIds, createdAt: zDiag!.submittedAt! });
  }

  // Lesson progress
  const progressFor = (childId: string, courseId: string, count: number, startDaysAgo: number) => {
    lessons.filter((l) => l.courseId === courseId).slice(0, count).forEach((l, i) => {
      const done = i < count - 1;
      lessonProgress.push({ childId, lessonId: l.id, startedAt: iso(-startDaysAgo + i * 2), completedAt: done ? iso(-startDaysAgo + i * 2, 1) : undefined, positionSec: done ? 0 : 95 });
    });
  };
  progressFor(C.ayaan, "c-11plus", 11, 50);
  progressFor(C.ayaan, "c-y5", 5, 30);
  progressFor(C.zara, "c-y3", 6, 18);
  progressFor(C.leo, "c-y4", 4, 25);

  /* ---------------- Content: a couple of admin drafts not yet published ---------------- */
  const mkQ = (id: string, topicId: string, prompt: string, answer: number, explanation: string): Question => ({
    id, yearGroup: topicId.includes("11plus") ? "11plus" : (Number(topicId.split("-")[1].slice(1)) as 3 | 4 | 5), topicId, type: "numeric", difficulty: 2, marks: 1, status: "draft", authorId: ADMIN, currentVersion: 1,
    createdAt: iso(-4), versions: [{ version: 1, prompt, options: [], correct: [], numericAnswer: answer, tolerance: 0, explanation, editedBy: ADMIN, editedAt: iso(-4) }],
  });
  questions.push(
    mkQ("Q-9001", "t-y4-measurement", "How many grams are in 2.25 kg?", 2250, "1 kg = 1,000 g, so 2.25 kg = 2,250 g."),
    mkQ("Q-9002", "t-y5-percentages", "What is 30% of 90?", 27, "10% of 90 is 9, so 30% is 27."),
  );

  /* ---------------- Emails ---------------- */
  const emails: EmailMessage[] = [
    { id: "em_1", template: "welcome", to: "sarah@rsc-academy.test", subject: "Welcome to Raising Successful Children", trigger: "Account verified", sentAt: iso(-62), data: { name: "Sarah" } },
    { id: "em_2", template: "payment_success", to: "sarah@rsc-academy.test", subject: "Payment received: Monthly Plan", trigger: "checkout.session.completed", sentAt: iso(-58), data: { name: "Sarah", product: "Monthly Plan (2 children)", amount: "£29.98" } },
    { id: "em_4", template: "payment_failed", to: "james@rsc-academy.test", subject: "Your payment didn't go through", trigger: "invoice.payment_failed", sentAt: iso(-3), data: { name: "James", amount: "£19.99", graceDays: "7" } },
    { id: "em_5", template: "refund", to: "emma@rsc-academy.test", subject: "Your refund has been approved", trigger: "charge.refunded", sentAt: iso(-18), data: { name: "Emma", amount: "£14.99", product: "11+ Mock Test Pack" } },
    { id: "em_7", template: "renewal_reminder", to: "sarah@rsc-academy.test", subject: "Your plan renews soon", trigger: "3 days before renewal", sentAt: iso(-1), data: { name: "Sarah", date: iso(2), amount: "£29.98" } },
  ];
  /* ---------------- Activity & audit ---------------- */
  const audit = (d: number, action: string, record: string, detail?: string): AuditLogEntry => ({
    id: `al_${action}_${d}_${record}`.replace(/\s/g, ""),
    at: iso(d),
    actorId: ACCOUNT_IDS.admin,
    actorName: ADMIN_NAME,
    actorRole: "Admin",
    action,
    record,
    detail,
  });
  const auditLog: AuditLogEntry[] = [
    audit(-20, "product.update", "Product prod-bundle", "Price £49.00 (demo)"),
    audit(-10, "access.grant", "Parent James Wright", "Reason: Goodwill: download link failed at centre event"),
    audit(-2, "content.create", "Question Q-9002"),
    audit(-1, "backup.restore_test", "Backups", "Restore test passed"),
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    clockOffsetMs: 0,
    // Accounts come from the API; see identity-bridge.ts.
    parents: [],
    children: [],
    products, orders, payments, receipts, subscriptions, entitlements,
    webhookEvents: [],
    courses, strands: content.strands, topics, lessons, workbooks, lessonProgress, questions, assessments, attempts,
    revisionRules: content.revisionRules, recommendations, auditLog, emails,
    feedback: [],
    settings: { vatRatePct: 20, gracePeriodDays: 7, defaultRevisionThreshold: 60, lastBackupAt: iso(0, -6), lastRestoreTestAt: iso(-1), lastRestoreTestResult: "passed" },
  };
}

export { DAY };
export const topicIdsOf = (db: Pick<DemoDB, "topics">) => db.topics.map((t) => t.id);
