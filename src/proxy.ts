import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import type { Role } from "@/lib/session";

const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "dev-secret-change-in-production"
);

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

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // SUPER_ADMIN only routes
  if (pathname.startsWith("/admin/users")) {
    const role = await getRole(req);
    if (role !== "SUPER_ADMIN") {
      const url = req.nextUrl.clone();
      url.pathname = role ? "/unauthorized" : "/login";
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }

  // ADMIN or SUPER_ADMIN routes
  if (pathname.startsWith("/admin")) {
    const role = await getRole(req);
    if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
      const url = req.nextUrl.clone();
      url.pathname = role ? "/unauthorized" : "/login";
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }

  // Any authenticated user routes
  if (pathname.startsWith("/book")) {
    const role = await getRole(req);
    if (!role) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/book/:path*", "/unauthorized"],
};
