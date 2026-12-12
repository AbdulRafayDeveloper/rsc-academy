import "server-only";

/** Fixed auth settings. Secrets live in the environment; these do not. */
export const JWT_ISSUER = "rsc-academy";
export const JWT_AUDIENCE = { admin: "rsc-admin", family: "rsc-family" } as const;

/** Access tokens are short-lived for every user type. */
export const ACCESS_TOKEN_TTL_MINUTES = 15;

/**
 * Sessions slide: every refresh (which happens while the user is active) pushes the idle limit
 * forward. A session ends after the idle limit without activity, or at the maximum age.
 */
export const SESSION_RULES = {
  /** Parents and children stay signed in on their own devices. */
  family: { idleMs: 30 * 86_400_000, maxAgeMs: null },
  /** Admin: signed out after 1 day without activity, and after 7 days at most. */
  admin: { idleMs: 1 * 86_400_000, maxAgeMs: 7 * 86_400_000 },
} as const;

/** A refresh token reused within this window is treated as a second tab refreshing, not as theft. */
export const REFRESH_REUSE_GRACE_SECONDS = 30;

export const BCRYPT_COST = 12;
