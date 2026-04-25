"use client";

import { useActionState, useTransition, useState, useRef } from "react";
import { createTripAction, updateTripAction, deleteTripAction, upsertPriceOverrideAction, deletePriceOverrideAction, updateTripBookingStatusAction, type TripFormState, type PriceOverrideState } from "./actions";
import type { Trip, Model, TripPriceOverride, TripBooking } from "@/lib/api";

const inputCls =
  "w-full rounded-lg border border-[#c1c1c1] px-3 py-2.5 text-sm text-[#222222] outline-none ring-[#e84393] focus:ring-2";

const statusColor: Record<string, string> = {
  open: "bg-green-100 text-green-700",
  closed: "bg-gray-100 text-gray-600",
  cancelled: "bg-red-100 text-red-700",
};

function TripForm({
  trip,
  models,
  onDone,
}: {
  trip?: Trip;
  models: Model[];
  onDone: () => void;
}) {
  const isEdit = !!trip;
  const boundUpdate = trip ? updateTripAction.bind(null, trip.id) : null;
  const action = isEdit ? boundUpdate! : createTripAction;

  const [state, formAction, pending] = useActionState<TripFormState, FormData>(action, {});
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>(trip?.modelIds ?? []);

  if (state.success) {
    onDone();
    return null;
  }

  const toggleModel = (id: string) => {
    setSelectedModelIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="modelIds" value={selectedModelIds.join(",")} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-sm font-semibold text-[#222222]">ชื่อ Trip *</span>
          <input type="text" name="title" defaultValue={trip?.title} required className={inputCls} />
        </label>

        <label className="space-y-1.5 md:col-span-2">
          <span className="text-sm font-semibold text-[#222222]">รายละเอียด</span>
          <textarea name="description" defaultValue={trip?.description} rows={3} className={inputCls} />
        </label>

        <label className="space-y-1.5 md:col-span-2">
          <span className="text-sm font-semibold text-[#222222]">Banner Image URL</span>
          <input
            type="url"
            name="bannerImage"
            defaultValue={trip?.bannerImage}
            placeholder="https://example.com/banner.jpg"
            className={inputCls}
          />
          <span className="text-xs text-[#6a6a6a]">URL รูปภาพ banner สำหรับหน้า Trip (แนะนำ 16:9)</span>
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-semibold text-[#222222]">วันเริ่มต้น *</span>
          <input type="date" name="startDate" defaultValue={trip?.startDate} required className={inputCls} />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-semibold text-[#222222]">วันสิ้นสุด *</span>
          <input type="date" name="endDate" defaultValue={trip?.endDate} required className={inputCls} />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-semibold text-[#222222]">สถานที่</span>
          <input type="text" name="location" defaultValue={trip?.location} placeholder="เช่น Bali, Indonesia" className={inputCls} />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-semibold text-[#222222]">ราคา / ช่างภาพ (฿)</span>
          <input type="number" name="pricePerPhotographer" defaultValue={trip?.pricePerPhotographer ?? 0} min={0} className={inputCls} />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-semibold text-[#222222]">จำนวนที่นั่งสูงสุด</span>
          <input type="number" name="maxPhotographers" defaultValue={trip?.maxPhotographers ?? 10} min={1} className={inputCls} />
        </label>

        {isEdit && (
          <label className="space-y-1.5">
            <span className="text-sm font-semibold text-[#222222]">สถานะ</span>
            <select name="status" defaultValue={trip?.status} className={inputCls}>
              <option value="open">open</option>
              <option value="closed">closed</option>
              <option value="cancelled">cancelled</option>
            </select>
          </label>
        )}
      </div>

      {/* Model multi-select */}
      <div className="space-y-2">
        <span className="text-sm font-semibold text-[#222222]">นางแบบในทริป</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 max-h-48 overflow-y-auto rounded-lg border border-[#c1c1c1] p-3">
          {models.map((m) => (
            <label key={m.id} className="flex cursor-pointer items-center gap-2 rounded-lg p-2 hover:bg-[#fff0f7]">
              <input
                type="checkbox"
                checked={selectedModelIds.includes(m.id)}
                onChange={() => toggleModel(m.id)}
                className="h-4 w-4 accent-[#e84393]"
              />
              <span className="text-sm text-[#222222] truncate">{m.name}</span>
            </label>
          ))}
          {models.length === 0 && (
            <p className="col-span-full text-xs text-[#6a6a6a] py-2">ยังไม่มีนางแบบในระบบ</p>
          )}
        </div>
        {selectedModelIds.length > 0 && (
          <p className="text-xs text-[#e84393]">เลือก {selectedModelIds.length} คน</p>
        )}
      </div>

      {state.error && (
        <p className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onDone}
          className="rounded-lg border border-[#c1c1c1] px-4 py-2 text-sm text-[#6a6a6a] hover:bg-gray-50">
          ยกเลิก
        </button>
        <button type="submit" disabled={pending}
          className="rounded-lg bg-[#e84393] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c2185b] disabled:opacity-60">
          {pending ? "กำลังบันทึก..." : isEdit ? "บันทึกการเปลี่ยนแปลง" : "สร้าง Trip"}
        </button>
      </div>
    </form>
  );
}

// ── User search combobox ──────────────────────────────────────────────────────

interface UserOption { id: string; email: string; role: string; }

function UserCombobox({ value, onChange }: {
  value: string;
  onChange: (email: string) => void;
}) {
  const [query, setQuery] = useState(value);
  const [options, setOptions] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleInput = (v: string) => {
    setQuery(v);
    // Clear selected value when user edits the field manually
    onChange("");

    if (timerRef.current) clearTimeout(timerRef.current);

    if (v.length < 3) {
      setOptions([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    timerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/users/search?q=${encodeURIComponent(v)}`);
        if (res.ok) {
          const data = await res.json();
          setOptions(data);
          setOpen(data.length > 0);
        }
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  const select = (u: UserOption) => {
    setQuery(u.email);
    onChange(u.email);
    setOptions([]);
    setOpen(false);
  };

  return (
    <div className="relative">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => query.length >= 3 && options.length > 0 && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="พิมพ์อีเมลอย่างน้อย 3 ตัวอักษร..."
          className={inputCls + " pr-8"}
          autoComplete="off"
        />
        {loading && (
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6a6a6a] text-xs">⏳</span>
        )}
      </div>

      {open && options.length > 0 && (
        <ul className="absolute z-50 mt-1 w-full rounded-lg border border-[#ffe4f0] bg-white shadow-lg overflow-hidden max-h-48 overflow-y-auto">
          {options.map((u) => (
            <li
              key={u.id}
              onMouseDown={() => select(u)}
              className="flex items-center justify-between px-3 py-2.5 hover:bg-[#fff0f7] cursor-pointer"
            >
              <span className="text-sm text-[#222222] truncate">{u.email}</span>
              <span className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                u.role === "SUPER_ADMIN" ? "bg-purple-100 text-purple-700" :
                u.role === "ADMIN" ? "bg-blue-100 text-blue-700" :
                "bg-gray-100 text-gray-500"
              }`}>{u.role}</span>
            </li>
          ))}
        </ul>
      )}
      {open && !loading && options.length === 0 && query.length >= 3 && (
        <div className="absolute z-50 mt-1 w-full rounded-lg border border-[#ffe4f0] bg-white px-3 py-2.5 text-sm text-[#6a6a6a] shadow-lg">
          ไม่พบผู้ใช้ที่ตรงกัน
        </div>
      )}
    </div>
  );
}

// ── Trip Bookings Panel ───────────────────────────────────────────────────────

const bookingStatusColor: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-600",
};

const bookingStatusLabel: Record<string, string> = {
  pending: "รอการยืนยัน",
  confirmed: "ยืนยันแล้ว",
  cancelled: "ยกเลิกแล้ว",
};

function TripBookingsPanel({ tripId, bookings, regularPrice }: {
  tripId: string;
  bookings: TripBooking[];
  regularPrice: number;
}) {
  const [, startTransition] = useTransition();

  const updateStatus = (bookingId: string, status: "confirmed" | "cancelled" | "pending") => {
    startTransition(() => updateTripBookingStatusAction(tripId, bookingId, status));
  };

  if (bookings.length === 0) {
    return (
      <div className="mt-4 rounded-[16px] border border-[#ffe4f0] bg-[#fff8fb] p-4 text-center">
        <p className="text-sm text-[#6a6a6a]">ยังไม่มีผู้จอง Trip นี้</p>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-[16px] border border-[#ffe4f0] bg-[#fff8fb] p-4">
      <h4 className="text-sm font-bold text-[#222222] mb-3">👥 รายการจอง ({bookings.length})</h4>
      <div className="space-y-3">
        {bookings.map((b) => {
          const isSpecial = b.pricePaid > 0 && b.pricePaid < regularPrice;
          const total = b.pricePaid > 0 ? b.pricePaid * b.numPhotographers : regularPrice * b.numPhotographers;
          return (
            <div key={b.id} className="rounded-lg border border-[#ffe4f0] bg-white p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-[#222222]">{b.contactName}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${bookingStatusColor[b.status] ?? bookingStatusColor.pending}`}>
                      {bookingStatusLabel[b.status] ?? b.status}
                    </span>
                    {isSpecial && (
                      <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-semibold text-[#e84393]">
                        ✨ ราคาพิเศษ
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6a6a6a] mt-0.5">{b.contactEmail}</p>
                  {b.contactPhone && <p className="text-xs text-[#6a6a6a]">📞 {b.contactPhone}</p>}
                  <div className="flex items-center gap-3 mt-1 text-xs text-[#6a6a6a] flex-wrap">
                    <span>👤 {b.numPhotographers} คน</span>
                    {isSpecial ? (
                      <span className="flex items-center gap-1.5">
                        <span className="line-through text-[#b0b0b0]">฿{(regularPrice * b.numPhotographers).toLocaleString()}</span>
                        <span className="font-bold text-[#e84393]">฿{total.toLocaleString()}</span>
                        <span className="text-[#6a6a6a]">(฿{b.pricePaid.toLocaleString()}/คน)</span>
                      </span>
                    ) : (
                      <span className="font-medium text-[#222222]">฿{total.toLocaleString()} (฿{(b.pricePaid || regularPrice).toLocaleString()}/คน)</span>
                    )}
                    <span>🗓 {new Date(b.createdAt).toLocaleDateString("th-TH")}</span>
                  </div>
                  {b.specialRequests && (
                    <p className="text-xs text-[#6a6a6a] mt-1 italic">💬 {b.specialRequests}</p>
                  )}
                </div>
                <div className="flex gap-1.5 shrink-0">
                  {b.status !== "confirmed" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(b.id, "confirmed")}
                      className="rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-100"
                    >
                      ✓ ยืนยัน
                    </button>
                  )}
                  {b.status !== "cancelled" && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirm(`ยกเลิกการจองของ ${b.contactName}?`)) return;
                        updateStatus(b.id, "cancelled");
                      }}
                      className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                    >
                      ✕ ยกเลิก
                    </button>
                  )}
                  {b.status === "cancelled" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(b.id, "pending")}
                      className="rounded-lg border border-yellow-200 bg-yellow-50 px-2.5 py-1 text-xs font-medium text-yellow-700 hover:bg-yellow-100"
                    >
                      ↩ คืนสถานะ
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Price override panel ──────────────────────────────────────────────────────

function PriceOverridePanel({ tripId, regularPrice, overrides }: {
  tripId: string;
  regularPrice: number;
  overrides: TripPriceOverride[];
}) {
  const boundUpsert = upsertPriceOverrideAction.bind(null, tripId);
  const [state, formAction, pending] = useActionState<PriceOverrideState, FormData>(boundUpsert, {});
  const [, startTransition] = useTransition();
  const [selectedEmail, setSelectedEmail] = useState("");

  return (
    <div className="mt-4 rounded-[16px] border border-[#ffe4f0] bg-[#fff8fb] p-4">
      <h4 className="text-sm font-bold text-[#222222] mb-3">✨ ราคาพิเศษรายบุคคล</h4>

      {/* Existing overrides */}
      {overrides.length > 0 && (
        <div className="mb-4 space-y-2">
          {overrides.map((o) => (
            <div key={o.id} className="flex items-center justify-between rounded-lg bg-white border border-[#ffe4f0] px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#222222] truncate">{o.userEmail}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-[#6a6a6a] line-through">฿{regularPrice.toLocaleString()}</span>
                  <span className="text-xs font-bold text-[#e84393]">฿{o.specialPrice.toLocaleString()}</span>
                  {o.note && <span className="text-xs text-[#6a6a6a] italic truncate max-w-[140px]">· {o.note}</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!confirm(`ลบราคาพิเศษของ ${o.userEmail}?`)) return;
                  startTransition(() => deletePriceOverrideAction(tripId, o.userId));
                }}
                className="ml-3 shrink-0 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
              >
                ลบ
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add override form */}
      <form action={formAction} className="space-y-2">
        {/* Hidden field carries the resolved email */}
        <input type="hidden" name="userEmail" value={selectedEmail} />

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px]">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#222222]">เลือกผู้ใช้ <span className="text-[#e84393]">*</span></label>
            <UserCombobox value={selectedEmail} onChange={setSelectedEmail} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#222222]">ราคาพิเศษ (฿) <span className="text-[#e84393]">*</span></label>
            <input
              type="number"
              name="specialPrice"
              placeholder={`ปกติ ${regularPrice.toLocaleString()}`}
              min={0}
              required
              className={inputCls}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-[#222222]">หมายเหตุ (แสดงให้ผู้ใช้เห็น)</label>
          <input
            type="text"
            name="note"
            placeholder="เช่น Early bird discount, VIP member"
            className={inputCls}
          />
        </div>

        {selectedEmail && (
          <div className="rounded-lg bg-white border border-[#ffe4f0] px-3 py-2 text-xs text-[#6a6a6a]">
            ✓ เลือกผู้ใช้: <strong className="text-[#222222]">{selectedEmail}</strong>
          </div>
        )}

        {state.error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{state.error}</p>}
        {state.success && <p className="text-xs text-green-600 bg-green-50 rounded-lg px-3 py-2">✓ บันทึกราคาพิเศษแล้ว</p>}

        <button
          type="submit"
          disabled={pending || !selectedEmail}
          className="w-full rounded-lg bg-[#e84393] px-3 py-2 text-sm font-semibold text-white hover:bg-[#c2185b] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? "กำลังบันทึก..." : "✨ บันทึกราคาพิเศษ"}
        </button>
      </form>
    </div>
  );
}

export default function TripsManager({ trips, models, overridesByTrip, bookingsByTrip }: {
  trips: Trip[];
  models: Model[];
  overridesByTrip: Record<string, TripPriceOverride[]>;
  bookingsByTrip: Record<string, TripBooking[]>;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPriceId, setShowPriceId] = useState<string | null>(null);
  const [showBookingsId, setShowBookingsId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleDelete = (id: string, title: string) => {
    if (!confirm(`ลบ Trip "${title}" ออกจากระบบ?`)) return;
    startTransition(() => deleteTripAction(id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#6a6a6a]">ทริปทั้งหมด {trips.length} รายการ</p>
        <button
          onClick={() => { setShowCreate(true); setEditingId(null); }}
          className="rounded-lg bg-[#e84393] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c2185b]"
        >
          + สร้าง Trip ใหม่
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-6 shadow-card">
          <h2 className="text-base font-bold text-[#222222] mb-4">สร้าง Trip ใหม่</h2>
          <TripForm models={models} onDone={() => setShowCreate(false)} />
        </div>
      )}

      {/* Trip list */}
      {trips.length === 0 ? (
        <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-10 text-center">
          <p className="text-2xl mb-2">📸</p>
          <p className="text-[#6a6a6a]">ยังไม่มี Trip กดปุ่ม "สร้าง Trip ใหม่" เพื่อเริ่มต้น</p>
        </div>
      ) : (
        <div className="space-y-4">
          {trips.map((trip) => (
            <div key={trip.id} className="rounded-[20px] border border-[#ffe4f0] bg-white p-5 shadow-card">
              {editingId === trip.id ? (
                <>
                  <h3 className="text-base font-bold text-[#222222] mb-4">แก้ไข Trip</h3>
                  <TripForm trip={trip} models={models} onDone={() => setEditingId(null)} />
                </>
              ) : (
                <>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-bold text-[#222222]">{trip.title}</h3>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusColor[trip.status] ?? statusColor.open}`}>
                        {trip.status}
                      </span>
                    </div>
                    {trip.location && <p className="text-sm text-[#6a6a6a]">📍 {trip.location}</p>}
                    <p className="text-xs text-[#6a6a6a] mt-1">
                      {trip.startDate} → {trip.endDate} · {trip.currentBookings}/{trip.maxPhotographers} ที่นั่ง · ฿{trip.pricePerPhotographer.toLocaleString()}/คน
                    </p>
                    {trip.modelIds.length > 0 && (
                      <p className="text-xs text-[#e84393] mt-1">{trip.modelIds.length} นางแบบ</p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => setShowBookingsId(showBookingsId === trip.id ? null : trip.id)}
                      className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50"
                    >
                      👥 ผู้จอง{bookingsByTrip[trip.id]?.length ? ` (${bookingsByTrip[trip.id].length})` : " (0)"}
                    </button>
                    <button
                      onClick={() => setShowPriceId(showPriceId === trip.id ? null : trip.id)}
                      className="rounded-lg border border-[#e84393] px-3 py-1.5 text-xs font-medium text-[#e84393] hover:bg-[#fff0f7]"
                    >
                      ✨ ราคาพิเศษ{overridesByTrip[trip.id]?.length ? ` (${overridesByTrip[trip.id].length})` : ""}
                    </button>
                    <button
                      onClick={() => setEditingId(trip.id)}
                      className="rounded-lg border border-[#c1c1c1] px-3 py-1.5 text-xs font-medium text-[#222222] hover:bg-gray-50"
                    >
                      แก้ไข
                    </button>
                    <button
                      onClick={() => handleDelete(trip.id, trip.title)}
                      disabled={isPending}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      ลบ
                    </button>
                  </div>
                </div>
                {showBookingsId === trip.id && (
                  <TripBookingsPanel tripId={trip.id} bookings={bookingsByTrip[trip.id] ?? []} regularPrice={trip.pricePerPhotographer} />
                )}
                {showPriceId === trip.id && (
                  <PriceOverridePanel
                    tripId={trip.id}
                    regularPrice={trip.pricePerPhotographer}
                    overrides={overridesByTrip[trip.id] ?? []}
                  />
                )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
