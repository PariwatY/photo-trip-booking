import { getSession, getApiToken } from "@/lib/session";
import { redirect } from "next/navigation";
import UsersTable from "./UsersTable";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export const dynamic = "force-dynamic";

interface User { id: string; email: string; role: "SUPER_ADMIN" | "ADMIN" | "NORMAL_USER"; createdAt: string; }

export default async function UsersPage() {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") redirect("/unauthorized");

  const token = await getApiToken();

  let users: User[] = [];
  try {
    const res = await fetch(`${API_URL}/api/users`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (res.ok) users = await res.json();
  } catch {
    // backend unavailable — show empty list
  }

  const isSuperAdmin = session.role === "SUPER_ADMIN";

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-6 md:py-10">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold text-[#e84393]">{isSuperAdmin ? "Super Admin" : "Admin"}</p>
        <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222]">จัดการผู้ใช้</h1>
        <p className="mt-2 text-sm text-[#6a6a6a]">
          {isSuperAdmin ? "เปลี่ยน Role และลบบัญชีผู้ใช้ · " : ""}ทั้งหมด {users.length} บัญชี
        </p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "SUPER_ADMIN", color: "text-purple-600", count: users.filter((u: { role: string }) => u.role === "SUPER_ADMIN").length },
          { label: "ADMIN", color: "text-blue-600", count: users.filter((u: { role: string }) => u.role === "ADMIN").length },
          { label: "NORMAL_USER", color: "text-gray-600", count: users.filter((u: { role: string }) => u.role === "NORMAL_USER").length },
        ].map(({ label, color, count }) => (
          <div key={label} className="rounded-[16px] border border-[#ffe4f0] bg-white p-4 shadow-card text-center">
            <p className={`text-2xl font-bold ${color}`}>{count}</p>
            <p className="text-xs text-[#6a6a6a] mt-1">{label}</p>
          </div>
        ))}
      </div>

      <UsersTable users={users} currentUserId={session.userId} currentUserRole={session.role} />
    </div>
  );
}
