/** Account rules shared by forms, API routes and models. */
export const AVATAR_IDS = ["fox", "panda", "owl", "lion", "rabbit", "turtle", "cat", "whale"] as const;
export const YEAR_GROUPS = [3, 4, 5, 6] as const;

export const PIN_LOCKOUT_ATTEMPTS = 5;
export const PASSWORD_MIN_LENGTH = 8;
export const NICKNAME_MAX_LENGTH = 20;

export const POLICY_VERSIONS = { terms: "2026-11-draft", privacy: "2026-11-draft" } as const;
