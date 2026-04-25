"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type AuthState } from "../login/actions";

const inputCls = "w-full rounded-lg border border-[#c1c1c1] px-3 py-2.5 text-sm text-[#222222] outline-none ring-[#e84393] focus:ring-2";

export default function RegisterForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(registerAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#222222]">ชื่อ</span>
          <input type="text" name="firstName" required maxLength={100} placeholder="ชื่อ" className={inputCls} />
        </label>
        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#222222]">นามสกุล</span>
          <input type="text" name="lastName" required maxLength={100} placeholder="นามสกุล" className={inputCls} />
        </label>
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-semibold text-[#222222]">เบอร์โทรศัพท์</span>
        <input type="tel" name="mobile" required maxLength={15} placeholder="เช่น 0812345678 หรือ +66812345678" className={inputCls} />
        <span className="text-xs text-[#6a6a6a]">รองรับเบอร์ไทย: 06x, 08x, 09x</span>
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-semibold text-[#222222]">อีเมล</span>
        <input type="email" name="email" required placeholder="you@example.com" className={inputCls} />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-semibold text-[#222222]">รหัสผ่าน</span>
        <input type="password" name="password" required minLength={8} maxLength={128} placeholder="อย่างน้อย 8 ตัวอักษร" className={inputCls} />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-semibold text-[#222222]">ยืนยันรหัสผ่าน</span>
        <input type="password" name="confirm" required minLength={8} maxLength={128} placeholder="••••••••" className={inputCls} />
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
        {pending ? "กำลังสมัคร..." : "สมัครสมาชิก"}
      </button>

      <p className="text-center text-sm text-[#6a6a6a]">
        มีบัญชีแล้ว?{" "}
        <Link href="/login" className="font-medium text-[#e84393] underline">
          เข้าสู่ระบบ
        </Link>
      </p>
    </form>
  );
}

