import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { compactVerify, jwtVerify, SignJWT, type JWTPayload } from "jose";
import { env } from "./env";
import { ACCESS_TOKEN_TTL_MINUTES, JWT_AUDIENCE, JWT_ISSUER } from "./auth-constants";

/** Admin tokens and family (parent/child) tokens are signed with different secrets. */
export type Realm = "admin" | "family";
export type UserType = "admin" | "parent" | "child";

export interface AccessClaims {
  /** The user's id. */
  sub: string;
  typ: UserType;
  /** Session id: links the token to its session record. */
  sid: string;
  /** Parent id, only on child tokens. */
  pid?: string;
}

const REALM_TYPES: Record<Realm, UserType[]> = { admin: ["admin"], family: ["parent", "child"] };

const keyFor = (realm: Realm) => new TextEncoder().encode(realm === "admin" ? env.adminSecret : env.userSecret);

export function realmOf(typ: UserType): Realm {
  return typ === "admin" ? "admin" : "family";
}

export function signAccessToken(claims: AccessClaims): Promise<string> {
  const realm = realmOf(claims.typ);
  return new SignJWT({ typ: claims.typ, sid: claims.sid, ...(claims.pid ? { pid: claims.pid } : {}) })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(claims.sub)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE[realm])
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_MINUTES}m`)
    .sign(keyFor(realm));
}

function toClaims(realm: Realm, payload: JWTPayload): AccessClaims | null {
  const typ = payload.typ as UserType;
  if (typeof payload.sub !== "string" || typeof payload.sid !== "string" || !REALM_TYPES[realm].includes(typ)) return null;
  if (typ === "child" && typeof payload.pid !== "string") return null;
  return { sub: payload.sub, typ, sid: payload.sid, ...(typ === "child" ? { pid: payload.pid as string } : {}) };
}

/** Full check: signature, algorithm, issuer, audience, expiry and user type. Use in API routes. */
export async function verifyAccessToken(realm: Realm, token: string | undefined): Promise<AccessClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, keyFor(realm), {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE[realm],
    });
    return toClaims(realm, payload);
  } catch {
    return null;
  }
}

/**
 * Signature-only check that ignores expiry. Only for the proxy's quick redirect decision:
 * an expired token from this site means "probably signed in, the page will refresh it".
 */
export async function checkAccessSignature(realm: Realm, token: string | undefined): Promise<AccessClaims | null> {
  if (!token) return null;
  try {
    const { payload, protectedHeader } = await compactVerify(token, keyFor(realm), { algorithms: ["HS256"] });
    if (protectedHeader.alg !== "HS256") return null;
    const claims = JSON.parse(new TextDecoder().decode(payload)) as JWTPayload;
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== JWT_ISSUER || !aud.includes(JWT_AUDIENCE[realm])) return null;
    return toClaims(realm, claims);
  } catch {
    return null;
  }
}

/** A random, unguessable token (refresh tokens, email links, ...). */
export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

/** SHA-256 of a token. Only hashes are stored in the database. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
