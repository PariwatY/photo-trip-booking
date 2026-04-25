"use client";

import { useActionState, useState, useEffect } from "react";
import Link from "next/link";
import { loginAction, type AuthState } from "./actions";

const inputCls = "w-full rounded-lg border border-[#c1c1c1] px-3 py-2.5 text-sm text-[#222222] outline-none ring-[#e84393] focus:ring-2";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, {});
  const [showOTP, setShowOTP] = useState(false);

  useEffect(() => {
    if (state.step === "otp") setShowOTP(true);
  }, [state.step]);

  if (showOTP && state.pendingToken) {
    return (
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="pendingToken" value={state.pendingToken} />
        <div className="rounded-[14px] bg-[#fff0f7] border border-[#ffe4f0] px-4 py-3 text-sm text-[#3f3f3f]">
          📧 OTP ถูกส่งไปยัง <strong>{state.email}</strong> แล้ว<br />
          {state.otpRef && (
            <span className="mt-1 inline-block rounded bg-[#fce4f3] px-2 py-0.5 font-mono text-xs font-semibold text-[#c2185b]">
              Ref: {state.otpRef}
            </span>
          )}
          <br />
          <span className="text-xs text-[#6a6a6a]">กรุณาตรวจสอบอีเมลและกรอกรหัส 6 หลัก</span>
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#222222]">รหัส OTP</span>
          <input
            type="text"
            name="otp"
            required
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="one-time-code"
            autoFocus
            placeholder="000000"
            className={inputCls + " text-center text-2xl tracking-[0.5em] font-mono"}
          />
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
          {pending ? "กำลังตรวจสอบ..." : "ยืนยัน OTP"}
        </button>
        <button
          type="button"
          onClick={() => setShowOTP(false)}
          className="w-full text-center text-sm text-[#6a6a6a] underline"
        >
          ← กลับไปหน้าเข้าสู่ระบบ
        </button>
      </form>
    );
  }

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

