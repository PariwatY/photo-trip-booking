"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type AuthState } from "./actions";

const inputCls = "w-full rounded-lg border border-[#c1c1c1] px-3 py-2.5 text-sm text-[#222222] outline-none ring-[#e84393] focus:ring-2";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-2">
        <span className="text-sm font-semibold text-[#222222]">อีเมล</span>
        <input type="email" name="email" required placeholder="you@example.com" className={inputCls} />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-semibold text-[#222222]">รหัสผ่าน</span>
        <input type="password" name="password" required placeholder="••••••••" className={inputCls} />
      </label>

      {state.error && (
        <p className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-[#e84393] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#c2185b] disabled:opacity-60"
      >
        {pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
      </button>

      <p className="text-center text-sm text-[#6a6a6a]">
        ยังไม่มีบัญชี?{" "}
        <Link href="/register" className="font-medium text-[#e84393] underline">
          สมัครสมาชิก
        </Link>
      </p>
    </form>
  );
}
