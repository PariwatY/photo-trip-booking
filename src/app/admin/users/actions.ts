"use server";

import { revalidatePath } from "next/cache";
import { getSession, getApiToken } from "@/lib/session";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

async function authHeader() {
  const token = await getApiToken();
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

export async function createUserAction(
  email: string,
  password: string,
  role: string,
): Promise<{ error?: string }> {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") {
    return { error: "Forbidden" };
  }

  const res = await fetch(`${API_URL}/api/users`, {
    method: "POST",
    headers: await authHeader(),
    body: JSON.stringify({ email, password, role }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed" }));
    return { error: err.error ?? "ไม่สามารถสร้างผู้ใช้ได้" };
  }

  revalidatePath("/admin/users");
  return {};
}

export async function updateUserRoleAction(userId: string, role: string) {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN") throw new Error("Forbidden");

  await fetch(`${API_URL}/api/users/${userId}/role`, {
    method: "PUT",
    headers: await authHeader(),
    body: JSON.stringify({ role }),
  });
  revalidatePath("/admin/users");
}

export async function deleteUserAction(userId: string) {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN") throw new Error("Forbidden");

  await fetch(`${API_URL}/api/users/${userId}`, {
    method: "DELETE",
    headers: await authHeader(),
  });
  revalidatePath("/admin/users");
}
