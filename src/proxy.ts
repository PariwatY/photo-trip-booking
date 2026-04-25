import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import type { Role } from "@/lib/session";

const rawSecret = process.env.SESSION_SECRET ?? "";
if (!rawSecret && process.env.NODE_ENV === "production") {
  throw new Error("SESSION_SECRET must be set in production");
}
const secret = new TextEncoder().encode(rawSecret || "dev-secret-change-in-production");

/** 15 minutes idle = kick out */
const IDLE_TIMEOUT_MS = 15 * 60 * 1000;
/** 30 minutes absolute max (matches JWT exp) */
const SESSION_MAX_AGE_S = 30 * 60;

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
};

async function getRole(req: NextRequest): Promise<Role | null> {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    return (payload as { role?: Role }).role ?? null;
  } catch {
    return null;
  }
}

/** Returns true only for safe internal paths — prevents open-redirect abuse */
function isSafeInternalPath(path: string): boolean {
  return (
    typeof path === "string" &&
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.includes("\\") &&
    !/^\/[^/]*:/.test(path)
  );
}

function redirectToLogin(req: NextRequest, pathname: string): NextResponse {
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  if (isSafeInternalPath(pathname)) {
    url.searchParams.set("from", pathname);
  }
  const res = NextResponse.redirect(url);
  res.cookies.delete("session");
  res.cookies.delete("lastActivity");
  return res;
}

export async function proxy(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl;
  const hasSession = !!req.cookies.get("session")?.value;

  // ── Idle & activity tracking ───────────────────────────────────────────────
  if (hasSession) {
    const lastActivityStr = req.cookies.get("lastActivity")?.value;
    const now = Date.now();

    if (!lastActivityStr || now - parseInt(lastActivityStr, 10) > IDLE_TIMEOUT_MS) {
      // Idle for more than 15 minutes — expire the session
      return redirectToLogin(req, pathname);
    }
  }

  // ── Role-based route guards ────────────────────────────────────────────────

  // SUPER_ADMIN only
  if (pathname.startsWith("/admin/users")) {
    const role = await getRole(req);
    if (role !== "SUPER_ADMIN") {
      const url = req.nextUrl.clone();
      url.pathname = role ? "/unauthorized" : "/login";
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }

  // ADMIN or SUPER_ADMIN
  if (pathname.startsWith("/admin")) {
    const role = await getRole(req);
    if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
      const url = req.nextUrl.clone();
      url.pathname = role ? "/unauthorized" : "/login";
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }

  // Any authenticated user
  if (pathname.startsWith("/book")) {
    const role = await getRole(req);
    if (!role) {
      return redirectToLogin(req, pathname);
    }
  }

  // ── Refresh sliding idle window ────────────────────────────────────────────
  const res = NextResponse.next();
  if (hasSession) {
    res.cookies.set("lastActivity", String(Date.now()), {
      ...cookieBase,
      maxAge: SESSION_MAX_AGE_S,
      secure: process.env.NODE_ENV === "production",
    });
  }

  return res;
}

export const config = {
  matcher: [
    /*
     * Run on all routes except Next.js internals and static files.
     * This ensures idle tracking works across the whole site.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
