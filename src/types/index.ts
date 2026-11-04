/* =====================================================================
   RSC Digital Academy — domain types (shared contract for every panel)
   All timestamps are ISO strings. All money is in pence (integer).
   ===================================================================== */

export type ID = string;
export type ISO = string;

/* ---------- Accounts & roles ---------- */
export type StaffRole = "teacher" | "approver" | "ops_admin" | "super_admin";

export interface ConsentRecord {
  termsVersion: string;
  privacyVersion: string;
  acceptedAt: ISO;
  marketingOptIn: boolean;
}

export interface Parent {
  id: ID;
  name: string;
  email: string;
  passwordHash: string;
  verified: boolean;
  createdAt: ISO;
  consent: ConsentRecord;
  familyCode: string; // e.g. FAM-7K2Q
  weeklySummaryOptIn: boolean;
  stripeCustomerId: string; // demo
  card?: { brand: string; last4: string; expMonth: number; expYear: number };
}

export type AvatarId = "fox" | "panda" | "owl" | "lion" | "rabbit" | "turtle" | "cat" | "whale";
export type YearGroup = 3 | 4 | 5 | 6;

export interface Child {
  id: ID;
  parentId: ID;
  nickname: string;
  yearGroup: YearGroup;
  avatarId: AvatarId;
  pinHash: string;
  failedPinAttempts: number;
  lockedAt?: ISO;
  createdAt: ISO;
  goal?: string; // e.g. "Preparing for the 11+"
}

export interface LoginActivity {
  id: ID;
  childId: ID;
  parentId: ID;
  at: ISO;
  outcome: "success" | "wrong_pin" | "locked" | "unlocked" | "pin_reset";
  method: "who_is_learning" | "family_code" | "parent";
}

export interface StaffUser {
  id: ID;
  name: string;
  email: string;
  passwordHash: string;
  roles: StaffRole[];
  mfaEnabled: boolean;
  status: "active" | "invited" | "disabled";
  lastLoginAt?: ISO;
}

export type Session =
  | { kind: "none" }
  | { kind: "parent"; parentId: ID; parentUnlockedAt?: ISO }
  | { kind: "child"; childId: ID; parentId: ID }
  | { kind: "staff"; staffId: ID; mfaPassed: boolean; workspace: "studio" | "admin" };

/* ---------- Catalogue & commerce ---------- */
export type ProductType = "workbook" | "mock_pack" | "course" | "bundle" | "plan";
export type AccessType = "lifetime" | "fixed_days" | "subscription";

export interface Product {
  id: ID;
  slug: string;
  type: ProductType;
  title: string;
  subtitle: string;
  description: string;
  pricePence: number;
  vatIncluded: boolean;
  accessType: AccessType;
  fixedDays?: number;
  interval?: "month" | "year";
  extraChildPricePence?: number; // plans only
  childSeats: number; // seats included
  unlocks: { courseIds: ID[]; assessmentIds: ID[]; workbookIds: ID[] };
  yearGroups: YearGroup[];
  highlights: string[];
  status: "draft" | "live";
  mostPopular?: boolean;
  demoPrice: boolean;
}

export type OrderStatus = "pending" | "paid" | "failed" | "refunded";
export interface Order {
  id: ID;
  number: string; // RSC-10023
  parentId: ID;
  productId: ID;
  extraSeats: number;
  amountPence: number;
  status: OrderStatus;
  createdAt: ISO;
  paidAt?: ISO;
  refundedAt?: ISO;
  stripeSessionId: string;
  events: { at: ISO; type: string; note?: string }[];
}

export interface Payment {
  id: ID;
  orderId?: ID;
  subscriptionId?: ID;
  parentId: ID;
  amountPence: number;
  status: "succeeded" | "failed" | "refunded";
  at: ISO;
  cardBrand: string;
  cardLast4: string;
}

export interface Receipt {
  id: ID;
  number: string; // RCPT-2026-0001
  parentId: ID;
  paymentId: ID;
  description: string;
  amountPence: number;
  vatPence: number;
  issuedAt: ISO;
}

export type SubscriptionStatus =
  | "active"
  | "past_due_grace"
  | "paused"
  | "cancel_at_period_end"
  | "cancelled";

export interface Subscription {
  id: ID;
  parentId: ID;
  productId: ID;
  status: SubscriptionStatus;
  seats: number; // total child seats
  currentPeriodStart: ISO;
  currentPeriodEnd: ISO;
  graceEndsAt?: ISO;
  cancelledAt?: ISO;
  createdAt: ISO;
}

export interface Entitlement {
  id: ID;
  parentId: ID;
  productId: ID;
  orderId?: ID;
  subscriptionId?: ID;
  courseIds: ID[];
  assessmentIds: ID[];
  workbookIds: ID[];
  seats: number;
  assignedChildIds: ID[];
  startsAt: ISO;
  endsAt?: ISO; // undefined = lifetime / tied to subscription
  source: "purchase" | "subscription" | "manual_grant";
  reason?: string;
  revokedAt?: ISO;
  revokedReason?: string;
}

export type WebhookType =
  | "checkout.session.completed"
  | "invoice.payment_failed"
  | "invoice.paid"
  | "customer.subscription.deleted"
  | "charge.refunded";

export interface WebhookEvent {
  id: ID; // evt_...
  type: WebhookType;
  receivedAt: ISO;
  processedAt?: ISO;
  duplicate: boolean;
  payload: Record<string, unknown>;
  result: string;
}

/* ---------- Learning library ---------- */
export interface Course {
  id: ID;
  slug: string;
  title: string;
  yearGroup: YearGroup | "11plus";
  subject: "Maths";
  description: string;
  colour: "sky" | "coral" | "mint" | "sun" | "primary";
  strandIds: ID[];
  status: ContentStatus;
  authorId?: ID; // studio: who created the course
}

export interface Strand {
  id: ID;
  courseId: ID;
  title: string; // e.g. "Fractions"
  order: number;
  topicIds: ID[];
}

export interface Topic {
  id: ID;
  strandId: ID;
  courseId: ID;
  title: string;
  slug: string;
  order: number;
  lessonIds: ID[];
}

export interface Lesson {
  id: ID;
  topicId: ID;
  courseId: ID;
  title: string;
  summary: string;
  durationMin: number;
  order: number;
  videoUrl: string; // local placeholder
  captionsUrl: string; // .vtt
  transcript: string;
  workbookId?: ID;
  isRevision?: boolean;
  status: ContentStatus;
  version: number;
  authorId: ID;
  /** Studio: pending edits to a published lesson (v+1), live only after approval. */
  pendingDraft?: {
    title: string;
    summary: string;
    durationMin: number;
    transcript: string;
    videoUrl: string;
    captionsUrl: string;
    workbookId?: ID;
    editedBy: ID;
    editedAt: ISO;
    inReview?: boolean;
    rejected?: boolean;
  };
}

export interface Workbook {
  id: ID;
  title: string;
  yearGroup: YearGroup | "11plus";
  topicIds: ID[];
  fileUrl: string; // /demo/workbooks/xxx.pdf
  pages: number;
  sizeKb: number;
}

export interface LessonProgress {
  childId: ID;
  lessonId: ID;
  startedAt: ISO;
  completedAt?: ISO;
  positionSec: number;
}

/* ---------- Assessment ---------- */
export type QuestionType = "single" | "multiple" | "numeric";
export type ContentStatus = "draft" | "in_review" | "published" | "rejected";

export interface QuestionVersion {
  version: number;
  prompt: string;
  options: string[]; // empty for numeric
  correct: number[]; // option indexes for single/multiple
  numericAnswer?: number;
  tolerance?: number;
  unit?: string;
  explanation: string;
  editedBy: ID;
  editedAt: ISO;
  changeNote?: string;
}

export interface Question {
  id: ID; // Q-0001
  yearGroup: YearGroup | "11plus";
  topicId: ID;
  type: QuestionType;
  difficulty: 1 | 2 | 3;
  marks: number;
  status: ContentStatus;
  authorId: ID;
  currentVersion: number;
  publishedVersion?: number;
  versions: QuestionVersion[];
  createdAt: ISO;
}

export type AssessmentKind = "quiz" | "diagnostic" | "mock";
export type RevealRule = "never" | "after_submit" | "after_final_attempt";

export interface AssessmentSettings {
  timeLimitMin?: number; // undefined = untimed
  attemptLimit: number;
  passMarkPct: number;
  reveal: RevealRule;
  randomise: boolean;
  partialCredit: boolean;
}

export interface AssessmentVersion {
  version: number;
  questionRefs: { questionId: ID; version: number }[];
  settings: AssessmentSettings;
  editedBy: ID;
  editedAt: ISO;
}

export interface Assessment {
  id: ID;
  kind: AssessmentKind;
  title: string;
  description: string;
  yearGroup: YearGroup | "11plus";
  courseId?: ID;
  topicIds: ID[];
  isRevision?: boolean;
  status: ContentStatus;
  authorId: ID;
  currentVersion: number;
  publishedVersion?: number;
  versions: AssessmentVersion[];
}

export type AnswerValue = number[] | string; // option indexes or numeric text

export interface Attempt {
  id: ID;
  childId: ID;
  assessmentId: ID;
  assessmentVersion: number;
  answerKeyVersions: Record<ID, number>; // questionId -> version used
  questionOrder: ID[];
  startedAt: ISO;
  deadlineAt?: ISO;
  answers: Record<ID, AnswerValue>;
  flagged: ID[];
  status: "in_progress" | "submitted" | "auto_submitted";
  submittedAt?: ISO;
  scorePct?: number;
  marksAwarded?: number;
  marksTotal?: number;
  perQuestion?: Record<ID, { awarded: number; max: number; correct: boolean }>;
  topicBreakdown?: { topicId: ID; pct: number; awarded: number; max: number }[];
}

/* ---------- Revision ---------- */
export interface RevisionRuleVersion {
  version: number;
  thresholdPct: number;
  lessonIds: ID[];
  assessmentIds: ID[];
  editedBy: ID;
  editedAt: ISO;
}
export interface RevisionRule {
  id: ID;
  topicId: ID;
  active: boolean;
  currentVersion: number;
  versions: RevisionRuleVersion[];
}

export interface Recommendation {
  id: ID;
  childId: ID;
  topicId: ID;
  ruleId: ID;
  ruleVersion: number;
  fromAttemptId: ID;
  lessonIds: ID[];
  assessmentIds: ID[];
  createdAt: ISO;
  completedAt?: ISO;
}

/* ---------- Content workflow ---------- */
export type ContentKind = "question" | "lesson" | "assessment" | "course";

export interface ContentReview {
  id: ID;
  kind: ContentKind;
  itemId: ID;
  version: number;
  authorId: ID;
  reviewerId?: ID;
  status: "in_review" | "approved" | "rejected" | "published";
  submittedAt: ISO;
  decidedAt?: ISO;
  comments: { by: ID; at: ISO; text: string }[];
}

export interface VersionEntry {
  id: ID;
  kind: ContentKind;
  itemId: ID;
  version: number;
  by: ID;
  at: ISO;
  action: "created" | "edited" | "submitted" | "approved" | "rejected" | "published";
  summary: string;
}

/* ---------- Ops ---------- */
export interface AuditLogEntry {
  id: ID;
  at: ISO;
  actorId: ID;
  actorName: string;
  actorRole: string;
  action: string; // e.g. "product.update"
  record: string; // e.g. "Product prod_monthly"
  detail?: string;
}

export interface TicketMessage {
  id: ID;
  from: "parent" | "staff";
  authorName: string;
  at: ISO;
  text: string;
}
export interface Ticket {
  id: ID;
  number: string;
  parentId?: ID;
  contactName: string;
  contactEmail: string;
  subject: string;
  category: "general" | "billing" | "technical" | "content" | "refund";
  status: "open" | "awaiting_parent" | "closed";
  createdAt: ISO;
  messages: TicketMessage[];
}

export interface RefundRequest {
  id: ID;
  parentId: ID;
  orderId: ID;
  reason: string;
  status: "pending" | "approved" | "declined";
  createdAt: ISO;
  decidedAt?: ISO;
  decidedBy?: ID;
  note?: string;
}

export type EmailTemplateId =
  | "welcome"
  | "verify_email"
  | "password_reset"
  | "payment_success"
  | "payment_failed"
  | "renewal_reminder"
  | "cancellation"
  | "refund"
  | "weekly_summary"
  | "grace_reminder"
  | "access_paused"
  | "ticket_reply";

export interface EmailMessage {
  id: ID;
  template: EmailTemplateId;
  to: string;
  subject: string;
  trigger: string;
  sentAt: ISO;
  data: Record<string, string>;
  actionUrl?: string; // e.g. verification link
}

export interface Notification {
  id: ID;
  parentId: ID;
  kind: "result" | "payment" | "renewal" | "summary" | "support" | "account";
  title: string;
  body: string;
  at: ISO;
  read: boolean;
  href?: string;
}

export interface DataRequest {
  id: ID;
  parentId: ID;
  kind: "export" | "deletion";
  status: "received" | "completed";
  createdAt: ISO;
  completedAt?: ISO;
}

export interface AuthToken {
  token: string;
  kind: "verify" | "reset";
  email: string;
  expiresAt: ISO;
  usedAt?: ISO;
}

export interface Feedback {
  id: ID;
  page: string;
  rating: number;
  comment: string;
  at: ISO;
  role: string;
}

export interface AppSettings {
  vatRatePct: number;
  gracePeriodDays: number;
  pinLockoutCount: number;
  defaultRevisionThreshold: number;
  lastBackupAt: ISO;
  lastRestoreTestAt?: ISO;
  lastRestoreTestResult?: "passed" | "failed";
  mfaRequiredForStaff: boolean;
}

/* ---------- The whole demo database ---------- */
export interface DemoDB {
  schemaVersion: number;
  clockOffsetMs: number; // demo clock: now = Date.now() + offset
  session: Session;
  parents: Parent[];
  children: Child[];
  loginActivity: LoginActivity[];
  staff: StaffUser[];
  products: Product[];
  orders: Order[];
  payments: Payment[];
  receipts: Receipt[];
  subscriptions: Subscription[];
  entitlements: Entitlement[];
  webhookEvents: WebhookEvent[];
  courses: Course[];
  strands: Strand[];
  topics: Topic[];
  lessons: Lesson[];
  workbooks: Workbook[];
  lessonProgress: LessonProgress[];
  questions: Question[];
  assessments: Assessment[];
  attempts: Attempt[];
  revisionRules: RevisionRule[];
  recommendations: Recommendation[];
  reviews: ContentReview[];
  versionLog: VersionEntry[];
  auditLog: AuditLogEntry[];
  tickets: Ticket[];
  refunds: RefundRequest[];
  emails: EmailMessage[];
  notifications: Notification[];
  dataRequests: DataRequest[];
  tokens: AuthToken[];
  feedback: Feedback[];
  settings: AppSettings;
}
