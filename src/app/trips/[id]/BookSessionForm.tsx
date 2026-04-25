"use client";

import { useActionState, useState } from "react";
import { bookTripAction, type BookTripState } from "./actions";
import Link from "next/link";

const inputCls =
  "w-full rounded-lg border border-[#c1c1c1] px-3 py-2.5 text-sm text-[#222222] outline-none ring-[#e84393] focus:ring-2";

export default function BookTripForm({
  tripId,
  maxPhotographers,
  spotsLeft,
  pricePerPhotographer,
  regularPrice,
  specialPriceNote,
}: {
  tripId: string;
  maxPhotographers: number;
  spotsLeft: number;
  pricePerPhotographer: number;
  regularPrice?: number;
  specialPriceNote?: string;
}) {
  const boundAction = bookTripAction.bind(null, tripId);
  const [state, formAction, pending] = useActionState<BookTripState, FormData>(boundAction, {});
  const [num, setNum] = useState(1);

  if (state.success) {
    return (
      <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-10 shadow-card text-center">
        <div className="mb-4 text-6xl">🎉</div>
        <h2 className="text-2xl font-bold text-[#222222]">จองสำเร็จแล้ว!</h2>
        <p className="mt-3 text-[#6a6a6a]">
          ขอบคุณสำหรับการจอง เราจะติดต่อกลับภายใน 24 ชั่วโมง
        </p>
        {state.bookingId && (
          <p className="mt-2 text-xs text-[#6a6a6a]">
            หมายเลขการจอง:{" "}
            <span className="font-mono font-semibold text-[#222222]">{state.bookingId}</span>
          </p>
        )}
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/my-trips"
            className="inline-flex items-center justify-center rounded-lg bg-[#e84393] px-5 py-3 text-sm font-semibold text-white hover:bg-[#c2185b]"
          >
            ดูการจองของฉัน
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-[#c1c1c1] px-5 py-3 text-sm font-medium text-[#222222] hover:bg-gray-50"
          >
            กลับหน้าหลัก
          </Link>
        </div>
      </div>
    );
  }

  const total = pricePerPhotographer * num;

  return (
    <div className="rounded-[20px] border border-[#ffe4f0] bg-white shadow-card overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#e84393] to-[#c2185b] px-6 py-5">
        <h2 className="text-lg font-bold text-white">📸 จองที่นั่งในทริปนี้</h2>
        <p className="mt-1 text-sm text-white/80">กรอกข้อมูลด้านล่างเพื่อยืนยันการจอง</p>
      </div>

      <form action={formAction} className="p-6 space-y-5">
        {/* Contact info */}
        <div>
          <h3 className="text-sm font-bold text-[#222222] mb-3 uppercase tracking-wide">
            ข้อมูลผู้ติดต่อ
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-sm font-semibold text-[#222222]">ชื่อผู้ติดต่อ <span className="text-[#e84393]">*</span></span>
              <input type="text" name="contactName" required placeholder="กรอกชื่อ-นามสกุล" maxLength={100} className={inputCls} />
            </label>

            <label className="space-y-1.5">
              <span className="text-sm font-semibold text-[#222222]">อีเมล <span className="text-[#e84393]">*</span></span>
              <input type="email" name="contactEmail" required placeholder="example@email.com" maxLength={254} className={inputCls} />
            </label>

            <label className="space-y-1.5 md:col-span-2">
              <span className="text-sm font-semibold text-[#222222]">เบอร์โทรศัพท์</span>
              <input type="tel" name="contactPhone" placeholder="+66 8x xxx xxxx" maxLength={30} className={inputCls} />
            </label>
          </div>
        </div>

        <hr className="border-[#ffe4f0]" />

        {/* Slots */}
        <div>
          <h3 className="text-sm font-bold text-[#222222] mb-3 uppercase tracking-wide">
            จำนวนที่นั่ง
          </h3>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold text-[#222222]">จำนวนช่างภาพ <span className="text-[#e84393]">*</span></span>
            <input
              type="number"
              name="numPhotographers"
              min={1}
              max={spotsLeft}
              value={num}
              onChange={(e) => setNum(Math.max(1, Math.min(spotsLeft, Number(e.target.value))))}
              required
              className={inputCls}
            />
            <p className="text-xs text-[#6a6a6a]">
              เหลือที่นั่งว่าง <strong className="text-[#e84393]">{spotsLeft}</strong> ที่ / {maxPhotographers} ที่นั่งทั้งหมด
            </p>
          </label>
        </div>

        {/* Price summary */}
        <div className="rounded-[14px] bg-[#fff0f7] border border-[#ffe4f0] p-4 space-y-2">
          {regularPrice && (
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#e84393] uppercase tracking-wide">✨ ราคาพิเศษสำหรับคุณ</span>
              <span className="text-xs text-[#6a6a6a] line-through">฿{regularPrice.toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between text-sm text-[#3f3f3f]">
            <span>ราคาต่อช่างภาพ</span>
            <span className={`font-semibold ${regularPrice ? "text-[#e84393]" : ""}`}>฿{pricePerPhotographer.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm text-[#3f3f3f]">
            <span>จำนวน</span>
            <span className="font-semibold">{num} คน</span>
          </div>
          <hr className="border-[#ffd6ec]" />
          <div className="flex justify-between text-base font-bold text-[#222222]">
            <span>ยอดรวม</span>
            <span className="text-[#e84393] text-lg">฿{total.toLocaleString()}</span>
          </div>
          {specialPriceNote && (
            <p className="text-xs text-[#6a6a6a] italic pt-1">{specialPriceNote}</p>
          )}
        </div>

        {/* Special requests */}
        <label className="space-y-1.5 block">
          <span className="text-sm font-semibold text-[#222222]">หมายเหตุ / ความต้องการพิเศษ</span>
          <textarea
            name="specialRequests"
            rows={3}
            placeholder="แจ้งความต้องการพิเศษ เช่น สไตล์การถ่ายรูป อุปกรณ์ ฯลฯ"
            maxLength={1000}
            className={inputCls}
          />
        </label>

        {state.error && (
          <p className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            ⚠️ {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-[#e84393] px-4 py-3.5 text-sm font-bold text-white hover:bg-[#c2185b] disabled:opacity-60 transition-colors"
        >
          {pending ? "กำลังส่งการจอง..." : `ยืนยันการจอง · ฿${total.toLocaleString()}`}
        </button>

        <p className="text-center text-xs text-[#6a6a6a]">
          การจองจะสมบูรณ์เมื่อเราติดต่อยืนยันกลับ
        </p>
      </form>
    </div>
  );
}
