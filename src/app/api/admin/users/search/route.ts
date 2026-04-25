import { NextRequest, NextResponse } from "next/server";
import { getSession, getApiToken } from "@/lib/session";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const q = req.nextUrl.searchParams.get("q") ?? "";
  if (q.length < 3) {
    return NextResponse.json([]);
  }

  const token = await getApiToken();

  try {
    const res = await fetch(
      `${API_URL}/api/users/search?q=${encodeURIComponent(q)}`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
    );
    if (!res.ok) return NextResponse.json([]);
    const data = await res.json();
    // Only return id, email, role — no password hash
    return NextResponse.json(
      (data as Array<{ id: string; email: string; role: string }>).map(
        ({ id, email, role }) => ({ id, email, role })
      )
    );
  } catch {
    return NextResponse.json([]);
  }
}
