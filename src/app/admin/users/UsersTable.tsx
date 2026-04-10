"use client";

import { useTransition, useState } from "react";
import { updateUserRoleAction, deleteUserAction } from "./actions";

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

const roles: Role[] = ["SUPER_ADMIN", "ADMIN", "NORMAL_USER"];

export default function UsersTable({ users, currentUserId }: { users: User[]; currentUserId: string }) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState<Record<string, boolean>>({});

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

  return (
    <div className="overflow-x-auto rounded-[16px] border border-[#ffe4f0]">
      <table className="w-full text-sm">
        <thead className="bg-[#fff0f7] text-left text-xs font-semibold text-[#6a6a6a]">
          <tr>
            {["Email", "Role", "สมัครเมื่อ", "Actions"].map((h) => (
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
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <select
                    defaultValue={u.role}
                    disabled={isPending || u.id === currentUserId}
                    onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                    className="rounded-lg border border-[#c1c1c1] px-2 py-1 text-xs outline-none disabled:opacity-50"
                  >
                    {roles.map((r) => (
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
