"use client";

import { useTransition, useState } from "react";
import { updateUserRoleAction, deleteUserAction, createUserAction } from "./actions";

type Role = "SUPER_ADMIN" | "ADMIN" | "NORMAL_USER";

interface User {
  id: string;
  email: string;
  role: Role;
  createdAt: string;
}

const roleColor: Record<Role, string> = {
  SUPER_ADMIN: "bg-purple-100 text-purple-700",
  ADMIN: "bg-blue-100 text-blue-700",
  NORMAL_USER: "bg-gray-100 text-gray-600",
};

const allRoles: Role[] = ["SUPER_ADMIN", "ADMIN", "NORMAL_USER"];

const inputCls =
  "w-full rounded-lg border border-[#c1c1c1] px-3 py-2.5 text-sm text-[#222222] outline-none ring-[#e84393] focus:ring-2";

export default function UsersTable({
  users,
  currentUserId,
  currentUserRole,
}: {
  users: User[];
  currentUserId: string;
  currentUserRole: Role;
}) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  // Create user modal state
  const [showCreate, setShowCreate] = useState(false);
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createRole, setCreateRole] = useState<Role>("NORMAL_USER");
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState(false);

  const isSuperAdmin = currentUserRole === "SUPER_ADMIN";
  const availableRoles: Role[] = isSuperAdmin ? allRoles : ["NORMAL_USER"];

  const handleRoleChange = (userId: string, role: Role) => {
    startTransition(async () => {
      await updateUserRoleAction(userId, role);
      setSaved((p) => ({ ...p, [userId]: true }));
      setTimeout(() => setSaved((p) => ({ ...p, [userId]: false })), 2000);
    });
  };

  const handleDelete = (userId: string, email: string) => {
    if (!confirm(`ลบบัญชี ${email} ออกจากระบบ?`)) return;
    startTransition(() => deleteUserAction(userId));
  };

  const handleCreate = () => {
    if (!createEmail || !createPassword) {
      setCreateError("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }
    if (createPassword.length < 6) {
      setCreateError("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    setCreateError("");
    startTransition(async () => {
      const result = await createUserAction(createEmail, createPassword, createRole);
      if (result.error) {
        setCreateError(result.error);
      } else {
        setCreateSuccess(true);
        setCreateEmail("");
        setCreatePassword("");
        setCreateRole("NORMAL_USER");
        setTimeout(() => {
          setCreateSuccess(false);
          setShowCreate(false);
        }, 1500);
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Header with create button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#6a6a6a]">รายชื่อผู้ใช้ทั้งหมด</p>
        <button
          onClick={() => { setShowCreate(true); setCreateError(""); setCreateSuccess(false); }}
          className="rounded-lg bg-[#e84393] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c2185b] transition"
        >
          + สร้างผู้ใช้
        </button>
      </div>

      {/* Create user modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-bold text-[#222222]">สร้างผู้ใช้ใหม่</h2>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#6a6a6a]">อีเมล</span>
                <input
                  type="email"
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputCls}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#6a6a6a]">รหัสผ่าน</span>
                <input
                  type="password"
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  className={inputCls}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#6a6a6a]">Role</span>
                <select
                  value={createRole}
                  onChange={(e) => setCreateRole(e.target.value as Role)}
                  className={inputCls}
                >
                  {availableRoles.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>

              {createError && (
                <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                  {createError}
                </p>
              )}
              {createSuccess && (
                <p className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
                  สร้างผู้ใช้สำเร็จ ✓
                </p>
              )}
            </div>

            <div className="mt-5 flex gap-2 justify-end">
              <button
                onClick={() => setShowCreate(false)}
                disabled={isPending}
                className="rounded-lg border border-[#c1c1c1] px-4 py-2 text-sm text-[#6a6a6a] hover:bg-gray-50 disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleCreate}
                disabled={isPending || createSuccess}
                className="rounded-lg bg-[#e84393] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c2185b] disabled:opacity-60"
              >
                {isPending ? "กำลังสร้าง..." : "สร้างผู้ใช้"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users table */}
      <div className="overflow-x-auto rounded-[16px] border border-[#ffe4f0]">
        <table className="w-full text-sm">
          <thead className="bg-[#fff0f7] text-left text-xs font-semibold text-[#6a6a6a]">
            <tr>
              {["Email", "Role", "สมัครเมื่อ", ...(isSuperAdmin ? ["Actions"] : [])].map((h) => (
                <th key={h} className="px-4 py-3 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ffe4f0] bg-white">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-[#fff8fb]">
                <td className="px-4 py-3 font-medium text-[#222222]">
                  {u.email}
                  {u.id === currentUserId && (
                    <span className="ml-2 text-[10px] font-bold text-[#e84393]">(You)</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${roleColor[u.role]}`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-[#6a6a6a] whitespace-nowrap">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                {isSuperAdmin && (
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <select
                        defaultValue={u.role}
                        disabled={isPending || u.id === currentUserId}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                        className="rounded-lg border border-[#c1c1c1] px-2 py-1 text-xs outline-none disabled:opacity-50"
                      >
                        {allRoles.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                      {saved[u.id] && <span className="text-xs text-[#34c759]">Saved ✓</span>}
                      {u.id !== currentUserId && (
                        <button
                          onClick={() => handleDelete(u.id, u.email)}
                          disabled={isPending}
                          className="rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          ลบ
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
