"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export interface BookingState {
  success?: boolean;
  error?: string;
  bookingId?: string;
  discountApplied?: boolean;
  loyalty?: {
    loyaltyCount: number;
    discountAvailable: boolean;
    nextMilestone: number;
    progress: number;
  };
}

export async function submitBooking(
  _prevState: BookingState,
  formData: FormData
): Promise<BookingState> {
  const jar = await cookies();
  const token = jar.get("session")?.value;
  if (!token) return { error: "กรุณาเข้าสู่ระบบก่อนทำการจอง" };

  const modelId = formData.get("modelId") as string;
  const numPhotographers = Number(formData.get("numPhotographers") ?? 1);
  const startDate = formData.get("startDate") as string;
  const endDate = formData.get("endDate") as string;
  const destination = formData.get("destination") as string;
  const contactName = formData.get("contactName") as string;
  const contactEmail = formData.get("contactEmail") as string;
  const contactPhone = formData.get("contactPhone") as string;
  const specialRequests = formData.get("specialRequests") as string;

  const useDiscount = formData.get("useDiscount") === "true";

  if (!modelId || !startDate || !endDate || !destination || !contactName || !contactEmail) {
    return { error: "กรุณากรอกข้อมูลให้ครบถ้วน" };
  }

  if (new Date(endDate) < new Date(startDate)) {
    return { error: "วันสิ้นสุดต้องอยู่หลังวันเริ่มต้น" };
  }

  try {
    const res = await fetch(`${API_URL}/api/bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        modelId,
        numPhotographers,
        startDate,
        endDate,
        destination,
        contactName,
        contactEmail,
        contactPhone: contactPhone || "",
        specialRequests: specialRequests || "",
        useDiscount,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Request failed" }));
      return { error: err.error ?? "ไม่สามารถส่งคำขอจองได้ กรุณาลองใหม่อีกครั้ง" };
    }

    const booking = await res.json();
    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath(`/photographers/${modelId}`);

    return {
      success: true,
      bookingId: booking.id,
      discountApplied: booking.discountApplied ?? false,
      loyalty: booking.loyalty,
    };
  } catch {
    return { error: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง" };
  }
}
