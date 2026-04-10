"use server";

import { revalidatePath } from "next/cache";
import { getApiToken } from "@/lib/session";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/models");
  revalidatePath("/photographers/[id]");
}

function parseStyles(raw: string): string[] {
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

function parseLookbook(raw: string): string[] {
  return raw.split("\n").map((s) => s.trim()).filter(Boolean);
}

export interface ModelFormState {
  error?: string;
  success?: boolean;
}

export async function createModelAction(
  _prev: ModelFormState,
  formData: FormData
): Promise<ModelFormState> {
  const token = await getApiToken();

  const body = {
    name: formData.get("name") as string,
    bio: formData.get("bio") as string,
    avatar: formData.get("avatar") as string,
    location: formData.get("location") as string,
    baseCity: formData.get("baseCity") as string,
    styles: parseStyles(formData.get("styles") as string),
    languages: parseStyles(formData.get("languages") as string),
    ratePerDay: Number(formData.get("ratePerDay") ?? 0),
    rating: Number(formData.get("rating") ?? 5),
    reviewCount: Number(formData.get("reviewCount") ?? 0),
    yearsExperience: Number(formData.get("yearsExperience") ?? 0),
    available: formData.get("available") === "on",
    topModel: formData.get("topModel") === "on",
    maxPhotographers: Number(formData.get("maxPhotographers") ?? 1),
    lookbook: parseLookbook(formData.get("lookbook") as string),
  };

  if (!body.name) return { error: "ชื่อโมเดลจำเป็นต้องกรอก" };

  const res = await fetch(`${API_URL}/api/models`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "เกิดข้อผิดพลาด" }));
    return { error: err.error ?? "ไม่สามารถสร้างโมเดลได้" };
  }

  revalidateAll();
  return { success: true };
}

export async function updateModelAction(
  id: string,
  _prevState: ModelFormState,
  formData: FormData
): Promise<ModelFormState> {
  const token = await getApiToken();

  const body = {
    name: formData.get("name") as string,
    bio: formData.get("bio") as string,
    avatar: formData.get("avatar") as string,
    location: formData.get("location") as string,
    baseCity: formData.get("baseCity") as string,
    styles: parseStyles(formData.get("styles") as string),
    languages: parseStyles(formData.get("languages") as string),
    ratePerDay: Number(formData.get("ratePerDay") ?? 0),
    rating: Number(formData.get("rating") ?? 5),
    reviewCount: Number(formData.get("reviewCount") ?? 0),
    yearsExperience: Number(formData.get("yearsExperience") ?? 0),
    available: formData.get("available") === "on",
    topModel: formData.get("topModel") === "on",
    maxPhotographers: Number(formData.get("maxPhotographers") ?? 1),
    lookbook: parseLookbook(formData.get("lookbook") as string),
  };

  const res = await fetch(`${API_URL}/api/models/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "เกิดข้อผิดพลาด" }));
    return { error: err.error ?? "ไม่สามารถอัปเดตโมเดลได้" };
  }

  revalidateAll();
  return { success: true };
}

export async function deleteModelAction(id: string): Promise<void> {
  const token = await getApiToken();
  await fetch(`${API_URL}/api/models/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  revalidateAll();
}
