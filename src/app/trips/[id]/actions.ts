"use server";

import { getApiToken } from "@/lib/session";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export interface BookTripState {
  success?: boolean;
  error?: string;
  bookingId?: string;
}

export async function bookTripAction(
  tripId: string,
  _prev: BookTripState,
  formData: FormData,
): Promise<BookTripState> {
  const token = await getApiToken();
  if (!token) return { error: "กรุณาเข้าสู่ระบบก่อนทำการจอง" };

  const contactName = formData.get("contactName") as string;
  const contactEmail = formData.get("contactEmail") as string;
  const contactPhone = (formData.get("contactPhone") as string) || "";
  const numPhotographers = Number(formData.get("numPhotographers") ?? 1);
  const specialRequests = (formData.get("specialRequests") as string) || "";

  if (!contactName || !contactEmail) {
    return { error: "กรุณากรอกชื่อและอีเมล" };
  }
  if (numPhotographers < 1) {
    return { error: "จำนวนช่างภาพต้องมากกว่า 0" };
  }

  const res = await fetch(`${API_URL}/api/trips/${tripId}/book`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ contactName, contactEmail, contactPhone, numPhotographers, specialRequests }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed" }));
    return { error: err.error ?? "ไม่สามารถจองได้ กรุณาลองใหม่" };
  }

  const booking = await res.json();
  return { success: true, bookingId: booking.id };
}
