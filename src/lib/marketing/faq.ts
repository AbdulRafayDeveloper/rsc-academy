/** Public FAQ content (also used for FAQPage JSON-LD). British English. */
export interface FaqItem {
  q: string;
  a: string;
}
export interface FaqGroup {
  id: string;
  title: string;
  items: FaqItem[];
}

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: "buying",
    title: "Buying and plans",
    items: [
      {
        q: "Can I buy just one workbook instead of a subscription?",
        a: "Yes. You can buy a single workbook, an 11+ mock pack, one course or a bundle. Single items are yours to keep (lifetime access unless the product says otherwise). A plan is only needed if you want everything.",
      },
      {
        q: "How does pricing work for more than one child?",
        a: "Each plan includes one child. You can add extra children at a discounted add-on price per child. Single items are assigned to one child each. (Prices shown are demo prices until launch.)",
      },
      {
        q: "Can I cancel my plan?",
        a: "Yes, any time from Subscription & Billing. Your access continues to the end of the period you have already paid for, then stops. No cancellation fee.",
      },
      {
        q: "What happens if a payment fails?",
        a: "We email you straight away and keep access open for a 7-day grace period so you can update your card. If payment still fails after that, access is paused until it is sorted.",
      },
      {
        q: "Are prices shown with VAT?",
        a: "Yes. All prices are in pounds sterling and include VAT.",
      },
    ],
  },
  {
    id: "learning",
    title: "Learning and tests",
    items: [
      {
        q: "Which year groups do you cover?",
        a: "Maths for Years 3, 4 and 5, following the UK National Curriculum for KS2, plus an 11+ maths course with timed mock exams. English and other subjects are planned for later.",
      },
      {
        q: "How are tests marked?",
        a: "Automatically, in seconds, against an answer key that a teacher has written and a second person has approved. We only use objective questions (single choice, multiple choice and number answers). There is no AI marking.",
      },
      {
        q: "What happens if the Wi-Fi drops during a mock?",
        a: "Answers are saved the moment they are chosen. The timer runs to a fixed finishing time, so a refresh or lost signal never resets it. When your child reconnects, they carry on where they left off. If time runs out, the mock is submitted with the saved answers.",
      },
      {
        q: "What is revision for weak topics?",
        a: "If your child scores under 60% on a topic, we add a short revision lesson and a revision quiz for that topic to their “Revision for Me” list, and show it on your dashboard too.",
      },
    ],
  },
  {
    id: "safety",
    title: "Safety and privacy",
    items: [
      {
        q: "What information do you store about my child?",
        a: "Only a first name or nickname, their year group and the animal picture they choose. We never ask for a surname, school, photo or child email address.",
      },
      {
        q: "Is there any chat or advertising?",
        a: "No. There is no chat or messaging of any kind, no adverts, no leaderboards and no public profiles. Children's learning data is never shared with marketing tools.",
      },
      {
        q: "How do children log in?",
        a: "On your device, choose “Who's learning?”, your child taps their animal and enters a 4-digit PIN. On their own tablet, enter your Family Code once, then the same animal and PIN. After 5 wrong PINs the profile locks until you reset it.",
      },
      {
        q: "Can I delete our data?",
        a: "Yes. From Account Settings you can request a copy of your data or ask us to delete it.",
      },
    ],
  },
];

export const ALL_FAQS = FAQ_GROUPS.flatMap((g) => g.items);

export function faqPageLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };
}
