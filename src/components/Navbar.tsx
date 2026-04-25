import Link from "next/link";
import { getSession } from "@/lib/session";

const roleBadge: Record<string, string> = {
  SUPER_ADMIN: "bg-purple-100 text-purple-700",
  ADMIN: "bg-blue-100 text-blue-700",
  NORMAL_USER: "bg-gray-100 text-gray-600",
};

export default async function Navbar() {
  const session = await getSession();
  const isAdmin = session?.role === "ADMIN" || session?.role === "SUPER_ADMIN";
  const isSuperAdmin = session?.role === "SUPER_ADMIN";

  return (
    <header className="sticky top-0 z-50 border-b border-[#ffe4f0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="GirlTrip home">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#e84393] text-sm font-bold text-white">
            G
          </span>
          <span className="hidden text-lg font-semibold tracking-[-0.3px] text-[#e84393] sm:block">
            GirlTrip
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-sm font-medium text-[#222222] hover:text-[#c2185b]">
            Trips
          </Link>
          {session && !isAdmin && (
            <Link href="/my-trips" className="text-sm font-medium text-[#222222] hover:text-[#c2185b]">
              การจองของฉัน 📋
            </Link>
          )}
          {isAdmin && (
            <Link href="/admin" className="text-sm font-medium text-[#6a6a6a] hover:text-[#c2185b]">
              Admin ⚙
            </Link>
          )}
          {isAdmin && (
            <Link href="/admin/trips" className="text-sm font-medium text-[#222222] hover:text-[#c2185b]">
              จัดการ Trips
            </Link>
          )}
          {isSuperAdmin && (
            <Link href="/admin/users" className="text-sm font-medium text-purple-600 hover:text-purple-800">
              Users 👥
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {session ? (
            <>
              <div className="hidden flex-col items-end sm:flex">
                <span className="text-xs font-medium text-[#222222] truncate max-w-[140px]">
                  {session.email}
                </span>
                <span className={`mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${roleBadge[session.role] ?? "bg-gray-100 text-gray-600"}`}>
                  {session.role}
                </span>
              </div>
              <a
                href="/api/auth/logout"
                className="rounded-lg border border-[#c1c1c1] px-3 py-2 text-sm font-medium text-[#222222] transition hover:border-[#e84393] hover:text-[#e84393]"
              >
                ออกจากระบบ
              </a>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-[#222222] hover:text-[#c2185b]">
                เข้าสู่ระบบ
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#e84393] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#c2185b]"
              >
                สมัครสมาชิก
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
