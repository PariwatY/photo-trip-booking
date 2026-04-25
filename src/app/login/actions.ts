"use server";

import { createSession } from "@/lib/session";
import { redirect } from "next/navigation";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export interface AuthState {
  error?: string;
  step?: "otp";
  pendingToken?: string;
  otpRef?: string;
  email?: string;
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const pendingToken = formData.get("pendingToken") as string | null;

  // Step 2: OTP verification
  if (pendingToken) {
    const otp = formData.get("otp") as string;
    if (!otp) return { error: "กรุณากรอก OTP", step: "otp", pendingToken, otpRef: _prev.otpRef, email: _prev.email };

    const res = await fetch(`${API_URL}/api/auth/login/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pendingToken, otp }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Verify failed" }));
      return { error: err.error ?? "OTP ไม่ถูกต้อง", step: "otp", pendingToken, otpRef: _prev.otpRef, email: _prev.email };
    }

    const data = await res.json();
    await createSession({ userId: data.user.id, email: data.user.email, role: data.user.role }, data.token);
    redirect("/");
  }

  // Step 1: Password check
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  if (!email || !password) return { error: "กรุณากรอกอีเมลและรหัสผ่าน" };

  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Login failed" }));
    return { error: err.error ?? "อีเมลหรือรหัสผ่านไม่ถูกต้อง" };
  }

  const data = await res.json();
  if (data.otpRequired) {
    return { step: "otp", pendingToken: data.pendingToken, otpRef: data.otpRef, email };
  }

  // Fallback: direct login
  await createSession({ userId: data.user.id, email: data.user.email, role: data.user.role }, data.token);
  redirect("/");
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const firstName = (formData.get("firstName") as string)?.trim();
  const lastName = (formData.get("lastName") as string)?.trim();
  const email = formData.get("email") as string;
  const mobile = (formData.get("mobile") as string)?.trim();
  const password = formData.get("password") as string;
  const confirm = formData.get("confirm") as string;

  if (!firstName) return { error: "กรุณากรอกชื่อ" };
  if (!lastName) return { error: "กรุณากรอกนามสกุล" };
  if (!email || !password) return { error: "กรุณากรอกอีเมลและรหัสผ่าน" };
  if (!mobile) return { error: "กรุณากรอกเบอร์โทรศัพท์" };
  if (password !== confirm) return { error: "รหัสผ่านไม่ตรงกัน" };
  if (password.length < 8) return { error: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" };

  const res = await fetch(`${API_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firstName, lastName, email, mobile, password }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Register failed" }));
    return { error: err.error ?? "ไม่สามารถสมัครสมาชิกได้" };
  }

  const data = await res.json();
  await createSession({ userId: data.user.id, email: data.user.email, role: data.user.role }, data.token);
  redirect("/");
}

