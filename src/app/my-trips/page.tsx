import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession, getApiToken } from "@/lib/session";
import { getMyTripBookings } from "@/lib/api";

export const dynamic = "force-dynamic";

const statusLabel: Record<string, { label: string; cls: string }> = {
  pending:   { label: "รอการยืนยัน", cls: "bg-yellow-100 text-yellow-700" },
  confirmed: { label: "ยืนยันแล้ว",  cls: "bg-green-100 text-green-700"  },
  cancelled: { label: "ยกเลิกแล้ว",  cls: "bg-red-100 text-red-700"      },
};

export default async function MyTripsPage() {
  const [session, token] = await Promise.all([getSession(), getApiToken()]);

  if (!session || !token) redirect("/login");

  const bookings = await getMyTripBookings(token);

  return (
    <div className="mx-auto w-full max-w-[900px] px-4 py-10 md:px-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222]">การจองของฉัน</h1>
        <p className="mt-2 text-[#6a6a6a]">ติดตามสถานะการจอง Trip ทั้งหมดของคุณ</p>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-12 text-center shadow-card">
          <div className="mb-4 text-5xl">📭</div>
          <h2 className="text-xl font-bold text-[#222222]">ยังไม่มีการจอง</h2>
          <p className="mt-2 text-[#6a6a6a]">ไปเลือก Trip ที่สนใจและจองที่นั่งได้เลย!</p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#e84393] px-6 py-3 text-sm font-semibold text-white hover:bg-[#c2185b]"
          >
            ดู Trips ทั้งหมด
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const s = statusLabel[b.status] ?? { label: b.status, cls: "bg-gray-100 text-gray-600" };
            return (
              <div
                key={b.id}
                className="rounded-[20px] border border-[#ffe4f0] bg-white p-5 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  {/* Trip info */}
                  <div className="min-w-0 flex-1">
                    {b.trip ? (
                      <>
                        <Link
                          href={`/trips/${b.trip.id}`}
                          className="text-lg font-bold text-[#222222] hover:text-[#e84393] transition-colors line-clamp-1"
                        >
                          {b.trip.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#6a6a6a]">
                          {b.trip.location && <span>📍 {b.trip.location}</span>}
                          {b.trip.startDate && (
                            <span>📅 {b.trip.startDate} → {b.trip.endDate}</span>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-base font-bold text-[#222222]">Trip #{b.tripId}</p>
                    )}

                    {/* Booking details */}
                    <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
                      <div>
                        <span className="text-[#6a6a6a]">ผู้ติดต่อ </span>
                        <span className="font-medium text-[#222222]">{b.contactName}</span>
                      </div>
                      <div>
                        <span className="text-[#6a6a6a]">อีเมล </span>
                        <span className="font-medium text-[#222222]">{b.contactEmail}</span>
                      </div>
                      {b.contactPhone && (
                        <div>
                          <span className="text-[#6a6a6a]">โทร </span>
                          <span className="font-medium text-[#222222]">{b.contactPhone}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-[#6a6a6a]">ช่างภาพ </span>
                        <span className="font-medium text-[#222222]">{b.numPhotographers} คน</span>
                      </div>
                      {b.trip && (
                        <div>
                          <span className="text-[#6a6a6a]">ยอดรวม </span>
                          <span className="font-bold text-[#e84393]">
                            ฿{(b.trip.pricePerPhotographer * b.numPhotographers).toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>

                    {b.specialRequests && (
                      <p className="mt-2 text-xs text-[#6a6a6a] italic">
                        หมายเหตุ: {b.specialRequests}
                      </p>
                    )}
                  </div>

                  {/* Status badge */}
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${s.cls}`}>
                      {s.label}
                    </span>
                    <p className="text-[10px] text-[#6a6a6a]">
                      ID: <span className="font-mono">{b.id.slice(0, 8)}</span>
                    </p>
                    <p className="text-[10px] text-[#6a6a6a]">
                      จองเมื่อ {new Date(b.createdAt).toLocaleDateString("th-TH")}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
