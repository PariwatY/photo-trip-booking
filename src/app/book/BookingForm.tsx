"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitBooking, type BookingState } from "./actions";
import type { Model, LoyaltyStatus } from "@/lib/api";

const inputCls =
  "w-full rounded-lg border border-[#c1c1c1] px-3 py-2.5 text-sm text-[#222222] outline-none ring-[#e84393] focus:ring-2";

const initialState: BookingState = {};
const LOYALTY_MILESTONE = 10;

function LoyaltyBar({ loyalty }: { loyalty: LoyaltyStatus }) {
  const pct = (loyalty.progress / LOYALTY_MILESTONE) * 100;

  if (loyalty.discountAvailable) {
    return (
      <div className="rounded-[16px] border border-green-200 bg-green-50 p-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎉</span>
          <div>
            <p className="font-semibold text-green-800">คุณมีส่วนลด 10% พร้อมใช้!</p>
            <p className="text-xs text-green-600 mt-0.5">
              จอง {loyalty.loyaltyCount} ครั้งแล้ว — เปิดใช้ส่วนลดด้านล่างได้เลย
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[16px] border border-[#ffe4f0] bg-[#fff8fb] p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">⭐</span>
          <p className="text-sm font-semibold text-[#222222]">Loyalty Rewards</p>
        </div>
        <span className="text-xs font-medium text-[#6a6a6a]">
          {loyalty.loyaltyCount} bookings total
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f2f2f2]">
        <div
          className="h-2.5 rounded-full bg-[#e84393] transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs text-[#6a6a6a]">
        อีก <strong className="text-[#e84393]">{loyalty.nextMilestone} ครั้ง</strong> รับส่วนลด 10% ทันที
      </p>
    </div>
  );
}

export default function BookingForm({
  models,
  defaultModelId,
  loyalty,
}: {
  models: Model[];
  defaultModelId: string;
  loyalty: LoyaltyStatus | null;
}) {
  const [state, formAction, pending] = useActionState(submitBooking, initialState);
  const [useDiscount, setUseDiscount] = useState(false);

  const selectedModel = models.find((m) => m.id === defaultModelId) ?? models[0];
  const hasDiscount = loyalty?.discountAvailable ?? false;

  if (state.success) {
    const updatedLoyalty = state.loyalty;
    return (
      <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-8 shadow-card text-center">
        <div className="mb-4 text-5xl">{state.discountApplied ? "🎊" : "🎉"}</div>
        <h2 className="text-2xl font-bold text-[#222222]">ส่งคำขอจองสำเร็จ!</h2>
        {state.discountApplied && (
          <p className="mt-2 inline-block rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">
            ✓ ส่วนลด 10% ถูกนำไปใช้แล้ว
          </p>
        )}
        <p className="mt-3 text-[#6a6a6a]">
          ขอบคุณสำหรับการจอง เราจะติดต่อกลับหาคุณภายใน 24 ชั่วโมง
        </p>
        {state.bookingId && (
          <p className="mt-2 text-xs text-[#6a6a6a]">
            Booking ID: <span className="font-mono text-[#222222]">{state.bookingId}</span>
          </p>
        )}

        {updatedLoyalty && (
          <div className="mt-5 rounded-[16px] border border-[#ffe4f0] bg-[#fff8fb] p-4 text-left">
            <p className="mb-2 text-sm font-semibold text-[#222222]">⭐ Loyalty Status</p>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f2f2f2]">
              <div
                className="h-2.5 rounded-full bg-[#e84393] transition-all"
                style={{ width: `${(updatedLoyalty.progress / LOYALTY_MILESTONE) * 100}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-[#6a6a6a]">
              จองทั้งหมด <strong>{updatedLoyalty.loyaltyCount}</strong> ครั้ง
              {updatedLoyalty.discountAvailable
                ? " — 🎉 คุณได้รับส่วนลด 10% สำหรับการจองครั้งถัดไป!"
                : ` — อีก ${updatedLoyalty.nextMilestone} ครั้ง รับส่วนลด 10%`}
            </p>
          </div>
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
    <div className="space-y-5">
      {loyalty && <LoyaltyBar loyalty={loyalty} />}

      <form action={formAction} className="space-y-6 rounded-[20px] border border-[#ffe4f0] bg-white p-6 shadow-card md:p-7">
        <input type="hidden" name="useDiscount" value={String(useDiscount && hasDiscount)} />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#222222]">เลือกนางแบบ</span>
            <select name="modelId" defaultValue={defaultModelId} className={inputCls}>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (${m.ratePerDay}/day){m.currentBookings >= m.maxPhotographers ? " — Full" : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#222222]">จำนวนช่างภาพ</span>
            <input
              type="number" name="numPhotographers" min={1}
              max={selectedModel.maxPhotographers} defaultValue={1} required className={inputCls}
            />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#222222]">วันเริ่มเซสชัน</span>
            <input type="date" name="startDate" required
              min={new Date().toISOString().split("T")[0]} className={inputCls} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#222222]">วันสิ้นสุดเซสชัน</span>
            <input type="date" name="endDate" required
              min={new Date().toISOString().split("T")[0]} className={inputCls} />
          </label>

          <label className="space-y-2 md:col-span-2">
            <span className="text-sm font-semibold text-[#222222]">สถานที่ถ่ายรูป</span>
            <input type="text" name="destination" placeholder="เช่น Bali, Indonesia"
              required maxLength={255} className={inputCls} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#222222]">ชื่อผู้ติดต่อ</span>
            <input type="text" name="contactName" required maxLength={100} className={inputCls} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#222222]">อีเมล</span>
            <input type="email" name="contactEmail" required maxLength={254} className={inputCls} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#222222]">เบอร์โทรศัพท์</span>
            <input type="tel" name="contactPhone" placeholder="+66 8x xxx xxxx" maxLength={30} className={inputCls} />
          </label>

          <div className="space-y-2">
            <span className="text-sm font-semibold text-[#222222] invisible">rate</span>
            <div className="rounded-[14px] bg-[#fff0f7] p-3 text-sm text-[#3f3f3f] flex items-center h-[42px]">
              <span>
                Rate: <strong>${selectedModel.ratePerDay}</strong>/day
                {useDiscount && hasDiscount && (
                  <span className="ml-2 text-green-600 font-semibold">
                    → <strong>${(selectedModel.ratePerDay * 0.9).toFixed(0)}</strong>/day (-10%)
                  </span>
                )}
              </span>
            </div>
          </div>

          <label className="space-y-2 md:col-span-2">
            <span className="text-sm font-semibold text-[#222222]">รายละเอียดเพิ่มเติม</span>
            <textarea name="specialRequests" rows={4}
              placeholder="บอก mood & tone ที่อยากได้, โลเคชันที่สนใจ, หรือ reference style"
              maxLength={1000}
              className={inputCls} />
          </label>
        </div>

        {hasDiscount && (
          <label className="flex cursor-pointer items-center gap-3 rounded-[14px] border-2 border-green-300 bg-green-50 p-4">
            <input
              type="checkbox"
              checked={useDiscount}
              onChange={(e) => setUseDiscount(e.target.checked)}
              className="h-4 w-4 accent-[#e84393]"
            />
            <div>
              <p className="text-sm font-semibold text-green-800">ใช้ส่วนลด 10% ของฉัน</p>
              <p className="text-xs text-green-600">
                คุณได้รับส่วนลดนี้จากการจองครบ {loyalty?.loyaltyCount} ครั้ง — ใช้ได้ 1 ครั้ง
              </p>
            </div>
          </label>
        )}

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
            {pending
              ? "กำลังส่ง..."
              : useDiscount && hasDiscount
              ? "ส่งคำขอจอง (พร้อมส่วนลด 10%)"
              : "ส่งคำขอจอง"}
          </button>
          <Link href={`/photographers/${defaultModelId}`} className="text-sm font-medium text-[#222222] underline">
            ดูพอร์ตโฟลิโอของ {selectedModel.name}
          </Link>
        </div>
      </form>
    </div>
  );
}
