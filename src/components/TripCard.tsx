import Link from "next/link";
import type { Trip } from "@/lib/api";

const statusStyle: Record<string, string> = {
  open: "bg-green-100 text-green-700",
  closed: "bg-gray-100 text-gray-600",
  cancelled: "bg-red-100 text-red-700",
};

export default function TripCard({ session }: { session: Trip }) {
  const spotsLeft = session.maxPhotographers - session.currentBookings;
  const pct = session.maxPhotographers > 0
    ? Math.min((session.currentBookings / session.maxPhotographers) * 100, 100)
    : 0;
  const isFull = spotsLeft <= 0;

  return (
    <div className="flex flex-col rounded-[20px] border border-[#ffe4f0] bg-white shadow-card overflow-hidden hover:shadow-lg transition-shadow">
      {/* Header stripe */}
      <div className="bg-gradient-to-r from-[#fff0f7] to-[#fce4ec] px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold text-[#222222] leading-snug">{session.title}</h3>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyle[session.status] ?? statusStyle.open}`}>
            {session.status}
          </span>
        </div>
        <p className="mt-1 text-xs text-[#6a6a6a]">📍 {session.location || "TBA"}</p>
      </div>

      <div className="flex flex-col flex-1 px-5 py-4 gap-3">
        {session.description && (
          <p className="text-sm text-[#6a6a6a] line-clamp-2">{session.description}</p>
        )}

        <div className="grid grid-cols-2 gap-2 text-xs text-[#3f3f3f]">
          <div>
            <span className="font-semibold">เริ่ม</span>
            <p>{session.startDate || "—"}</p>
          </div>
          <div>
            <span className="font-semibold">สิ้นสุด</span>
            <p>{session.endDate || "—"}</p>
          </div>
        </div>

        <p className="text-sm font-semibold text-[#e84393]">
          ฿{session.pricePerPhotographer.toLocaleString()}
          <span className="text-xs font-normal text-[#6a6a6a]"> / ช่างภาพ</span>
        </p>

        {/* Models preview */}
        {session.models && session.models.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {session.models.slice(0, 3).map((m) => (
              <span key={m.id} className="rounded-full bg-[#fff0f7] px-2.5 py-1 text-[11px] font-medium text-[#c2185b]">
                {m.name}
              </span>
            ))}
            {session.models.length > 3 && (
              <span className="rounded-full bg-[#f2f2f2] px-2.5 py-1 text-[11px] text-[#6a6a6a]">
                +{session.models.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Slot bar */}
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-[#6a6a6a]">Slots</span>
            <span className={`font-semibold ${isFull ? "text-[#e84393]" : "text-[#34c759]"}`}>
              {isFull ? "เต็มแล้ว" : `เหลือ ${spotsLeft} ที่นั่ง`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#f2f2f2]">
            <div
              className={`h-2 rounded-full transition-all ${isFull ? "bg-[#e84393]" : "bg-[#34c759]"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-0.5 text-right text-[10px] text-[#6a6a6a]">
            {session.currentBookings} / {session.maxPhotographers}
          </p>
        </div>

        <Link
          href={`/trips/${session.id}`}
          className={`mt-auto inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
            session.status !== "open" || isFull
              ? "bg-[#f2f2f2] text-[#6a6a6a] cursor-not-allowed pointer-events-none"
              : "bg-[#e84393] text-white hover:bg-[#c2185b]"
          }`}
        >
          {session.status !== "open" ? "ปิดรับจอง" : isFull ? "เต็มแล้ว" : "ดูรายละเอียด & จอง"}
        </Link>
      </div>
    </div>
  );
}
