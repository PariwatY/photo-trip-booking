import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type Role = "SUPER_ADMIN" | "ADMIN" | "NORMAL_USER";

export interface SessionPayload {
  userId: string;
  email: string;
  role: Role;
}

const SESSION_COOKIE = "session";
const API_TOKEN_COOKIE = "apiToken"; // raw Go-signed JWT, forwarded to Go API

/** 30 minutes absolute max session */
const SESSION_MAX_AGE = 30 * 60; // seconds

const rawSecret = process.env.SESSION_SECRET ?? "";

if (!rawSecret) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET environment variable must be set in production");
  }
  console.warn(
    "WARNING: SESSION_SECRET is not set — using insecure default (development only)"
  );
}

const secret = new TextEncoder().encode(
  rawSecret || "dev-secret-change-in-production"
);

const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

export async function encrypt(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret);
}

export async function decrypt(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

/**
 * @param payload  - decoded user info (for Next.js session cookie)
 * @param goToken  - raw JWT from the Go backend (stored separately and forwarded to Go API)
 */
export async function createSession(payload: SessionPayload, goToken: string): Promise<void> {
  const nextToken = await encrypt(payload);
  const jar = await cookies();
  // Next.js session JWT (signed with SESSION_SECRET) — used for proxy route protection
  jar.set(SESSION_COOKIE, nextToken, cookieOpts(SESSION_MAX_AGE));
  // Raw Go JWT — forwarded as Authorization header to the Go API
  jar.set(API_TOKEN_COOKIE, goToken, cookieOpts(SESSION_MAX_AGE));
  // Idle activity tracker
  jar.set("lastActivity", String(Date.now()), cookieOpts(SESSION_MAX_AGE));
}

export async function deleteSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(API_TOKEN_COOKIE);
  jar.delete("lastActivity");
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return decrypt(token);
}

/** Returns the raw Go-signed JWT to forward to the Go API */
export async function getApiToken(): Promise<string> {
  const jar = await cookies();
  return jar.get(API_TOKEN_COOKIE)?.value ?? "";
}
