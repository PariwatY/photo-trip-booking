"use server";

import { revalidatePath } from "next/cache";
import { getApiToken, getSession } from "@/lib/session";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

async function authHeader() {
  const token = await getApiToken();
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

export interface TripFormState {
  error?: string;
  success?: boolean;
}

export async function createTripAction(
  _prev: TripFormState,
  formData: FormData,
): Promise<TripFormState> {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") {
    return { error: "Forbidden" };
  }

  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const bannerImage = formData.get("bannerImage") as string;
  const startDate = formData.get("startDate") as string;
  const endDate = formData.get("endDate") as string;
  const location = formData.get("location") as string;
  const pricePerPhotographer = Number(formData.get("pricePerPhotographer") ?? 0);
  const maxPhotographers = Number(formData.get("maxPhotographers") ?? 10);
  const modelIdsRaw = formData.get("modelIds") as string;
  const modelIds = modelIdsRaw
    ? modelIdsRaw.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  if (!title || !startDate || !endDate) {
    return { error: "กรุณากรอกชื่อ Trip วันเริ่มต้น และวันสิ้นสุด" };
  }

  const res = await fetch(`${API_URL}/api/trips`, {
    method: "POST",
    headers: await authHeader(),
    body: JSON.stringify({ title, description, bannerImage, startDate, endDate, location, pricePerPhotographer, maxPhotographers, modelIds }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed" }));
    return { error: err.error ?? "ไม่สามารถสร้าง Trip ได้" };
  }

  revalidatePath("/admin/trips");
  revalidatePath("/");
  return { success: true };
}

export async function updateTripAction(
  id: string,
  _prev: TripFormState,
  formData: FormData,
): Promise<TripFormState> {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") {
    return { error: "Forbidden" };
  }

  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const bannerImage = formData.get("bannerImage") as string;
  const startDate = formData.get("startDate") as string;
  const endDate = formData.get("endDate") as string;
  const location = formData.get("location") as string;
  const pricePerPhotographer = Number(formData.get("pricePerPhotographer") ?? 0);
  const maxPhotographers = Number(formData.get("maxPhotographers") ?? 10);
  const status = formData.get("status") as string;
  const modelIdsRaw = formData.get("modelIds") as string;
  const modelIds = modelIdsRaw
    ? modelIdsRaw.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const res = await fetch(`${API_URL}/api/trips/${id}`, {
    method: "PUT",
    headers: await authHeader(),
    body: JSON.stringify({ title, description, bannerImage, startDate, endDate, location, pricePerPhotographer, maxPhotographers, status, modelIds }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed" }));
    return { error: err.error ?? "ไม่สามารถอัพเดท Trip ได้" };
  }

  revalidatePath("/admin/trips");
  revalidatePath("/");
  return { success: true };
}

export async function deleteTripAction(id: string): Promise<void> {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") return;

  await fetch(`${API_URL}/api/trips/${id}`, {
    method: "DELETE",
    headers: await authHeader(),
  });

  revalidatePath("/admin/trips");
  revalidatePath("/");
}

export interface PriceOverrideState {
  error?: string;
  success?: boolean;
}

export async function upsertPriceOverrideAction(
  tripId: string,
  _prev: PriceOverrideState,
  formData: FormData,
): Promise<PriceOverrideState> {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") return { error: "Forbidden" };

  const userEmail = formData.get("userEmail") as string;
  const specialPrice = Number(formData.get("specialPrice"));
  const note = (formData.get("note") as string) || "";

  if (!userEmail || isNaN(specialPrice) || specialPrice < 0) {
    return { error: "กรุณากรอก Email และราคาพิเศษ" };
  }

  const res = await fetch(`${API_URL}/api/trips/${tripId}/price-overrides`, {
    method: "POST",
    headers: await authHeader(),
    body: JSON.stringify({ userEmail, specialPrice, note }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed" }));
    return { error: err.error ?? "ไม่สามารถตั้งราคาพิเศษได้" };
  }

  revalidatePath("/admin/trips");
  return { success: true };
}

export async function deletePriceOverrideAction(tripId: string, userId: string): Promise<void> {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") return;

  await fetch(`${API_URL}/api/trips/${tripId}/price-overrides/${userId}`, {
    method: "DELETE",
    headers: await authHeader(),
  });

  revalidatePath("/admin/trips");
}

export async function updateTripBookingStatusAction(
  tripId: string,
  bookingId: string,
  status: "confirmed" | "cancelled" | "pending",
): Promise<void> {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") return;

  await fetch(`${API_URL}/api/trips/${tripId}/bookings/${bookingId}`, {
    method: "PUT",
    headers: await authHeader(),
    body: JSON.stringify({ status }),
  });

  revalidatePath("/admin/trips");
}
