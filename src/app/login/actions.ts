"use server";

import { createSession } from "@/lib/session";
import { redirect } from "next/navigation";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export interface AuthState {
  error?: string;
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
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
  // Store both a Next.js session JWT and the raw Go JWT
  await createSession(
    { userId: data.user.id, email: data.user.email, role: data.user.role },
    data.token, // raw Go-signed JWT
  );
  redirect("/");
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const confirm = formData.get("confirm") as string;

  if (!email || !password) return { error: "กรุณากรอกอีเมลและรหัสผ่าน" };
  if (password !== confirm) return { error: "รหัสผ่านไม่ตรงกัน" };
  if (password.length < 8) return { error: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" };

  const res = await fetch(`${API_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Register failed" }));
    return { error: err.error ?? "ไม่สามารถสมัครสมาชิกได้" };
  }

  const data = await res.json();
  await createSession(
    { userId: data.user.id, email: data.user.email, role: data.user.role },
    data.token,
  );
  redirect("/");
}
