"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitBooking, type BookingState } from "./actions";
import type { Model } from "@/lib/types";

const inputCls =
  "w-full rounded-lg border border-[#c1c1c1] px-3 py-2.5 text-sm text-[#222222] outline-none ring-[#e84393] focus:ring-2";

const initialState: BookingState = {};

export default function BookingForm({
  models,
  defaultModelId,
}: {
  models: Model[];
  defaultModelId: string;
}) {
  const [state, formAction, pending] = useActionState(submitBooking, initialState);

  const selectedModel = models.find((m) => m.id === defaultModelId) ?? models[0];

  if (state.success) {
    return (
      <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-8 shadow-card text-center">
        <div className="mb-4 text-5xl">🎉</div>
        <h2 className="text-2xl font-bold text-[#222222]">ส่งคำขอจองสำเร็จ!</h2>
        <p className="mt-3 text-[#6a6a6a]">
          ขอบคุณสำหรับการจอง เราจะติดต่อกลับหาคุณภายใน 24 ชั่วโมง
        </p>
        {state.bookingId && (
          <p className="mt-2 text-xs text-[#6a6a6a]">
            Booking ID: <span className="font-mono text-[#222222]">{state.bookingId}</span>
          </p>
        )}
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-[#e84393] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c2185b]"
          >
            กลับหน้าหลัก
          </Link>
          <Link href="/admin" className="text-sm font-medium text-[#222222] underline">
            ดูรายการจองทั้งหมด
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6 rounded-[20px] border border-[#ffe4f0] bg-white p-6 shadow-card md:p-7">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-semibold text-[#222222]">เลือกนางแบบ</span>
          <select
            name="modelId"
            defaultValue={defaultModelId}
            className={inputCls}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} (${m.ratePerDay}/day)
                {m.currentBookings >= m.maxPhotographers ? " — Full" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-2">
          <span className="text-sm font-semibold text-[#222222]">จำนวนช่างภาพ</span>
          <input
            type="number"
            name="numPhotographers"
            min={1}
            max={selectedModel.maxPhotographers}
            defaultValue={1}
            required
            className={inputCls}
          />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-semibold text-[#222222]">วันเริ่มเซสชัน</span>
          <input
            type="date"
            name="startDate"
            required
            min={new Date().toISOString().split("T")[0]}
            className={inputCls}
          />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-semibold text-[#222222]">วันสิ้นสุดเซสชัน</span>
          <input
            type="date"
            name="endDate"
            required
            min={new Date().toISOString().split("T")[0]}
            className={inputCls}
          />
        </label>

        <label className="space-y-2 md:col-span-2">
          <span className="text-sm font-semibold text-[#222222]">สถานที่ถ่ายรูป</span>
          <input
            type="text"
            name="destination"
            placeholder="เช่น Bali, Indonesia"
            required
            className={inputCls}
          />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-semibold text-[#222222]">ชื่อผู้ติดต่อ</span>
          <input type="text" name="contactName" required className={inputCls} />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-semibold text-[#222222]">อีเมล</span>
          <input type="email" name="contactEmail" required className={inputCls} />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-semibold text-[#222222]">เบอร์โทรศัพท์</span>
          <input type="tel" name="contactPhone" placeholder="+66 8x xxx xxxx" className={inputCls} />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-semibold text-[#222222] invisible">placeholder</span>
          <div className="rounded-[14px] bg-[#fff0f7] p-3 text-sm text-[#3f3f3f] h-[42px] flex items-center">
            <span>Rate: <strong>${selectedModel.ratePerDay}</strong>/day · Slots: <strong>{selectedModel.currentBookings}/{selectedModel.maxPhotographers}</strong></span>
          </div>
        </label>

        <label className="space-y-2 md:col-span-2">
          <span className="text-sm font-semibold text-[#222222]">รายละเอียดเพิ่มเติม</span>
          <textarea
            name="specialRequests"
            rows={4}
            placeholder="บอก mood & tone ที่อยากได้, โลเคชันที่สนใจ, หรือ reference style"
            className={inputCls}
          />
        </label>
      </div>

      {state.error && (
        <div className="rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center rounded-lg bg-[#e84393] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c2185b] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {pending ? "กำลังส่ง..." : "ส่งคำขอจอง"}
        </button>
        <Link
          href={`/photographers/${defaultModelId}`}
          className="text-sm font-medium text-[#222222] underline"
        >
          ดูพอร์ตโฟลิโอของ {selectedModel.name}
        </Link>
      </div>
    </form>
  );
}
