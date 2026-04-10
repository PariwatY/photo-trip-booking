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
const ACTIVITY_COOKIE = "lastActivity";

/** 30 minutes absolute max session */
const SESSION_MAX_AGE = 30 * 60; // seconds

const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "dev-secret-change-in-production"
);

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

const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await encrypt(payload);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, cookieOpts(SESSION_MAX_AGE));
  jar.set(ACTIVITY_COOKIE, String(Date.now()), cookieOpts(SESSION_MAX_AGE));
}

export async function deleteSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(ACTIVITY_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return decrypt(token);
}
