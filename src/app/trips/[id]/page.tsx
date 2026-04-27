import { notFound } from "next/navigation";
import { getTripById, getMyTripPrice } from "@/lib/api";
import { getSession, getApiToken } from "@/lib/session";
import Image from "next/image";
import BookTripForm from "./BookSessionForm";

interface TripPageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function TripPage({ params }: TripPageProps) {
  const { id } = await params;
  const [trip, session, token] = await Promise.all([getTripById(id), getSession(), getApiToken()]);

  if (!trip) notFound();

  const myPrice = session && token ? await getMyTripPrice(id, token) : null;
  const effectivePrice = myPrice?.effectivePrice ?? trip.pricePerPhotographer;

  const spotsLeft = trip.maxPhotographers - trip.currentBookings;
  const isFull = spotsLeft <= 0;
  const pct = trip.maxPhotographers > 0
    ? Math.min((trip.currentBookings / trip.maxPhotographers) * 100, 100)
    : 0;

  const canBook = !!session && trip.status === "open" && !isFull;

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-6 md:py-10">
      {/* Banner */}
      {trip.bannerImage && (
        <div className="relative mb-8 h-56 w-full overflow-hidden rounded-[20px] md:h-72 lg:h-80">
          <Image
            src={trip.bannerImage}
            alt={trip.title}
            fill
            className="object-cover"
            priority
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="absolute bottom-0 left-0 p-6">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                trip.status === "open" ? "bg-green-100 text-green-700" :
                trip.status === "closed" ? "bg-gray-100 text-gray-600" :
                "bg-red-100 text-red-700"
              }`}>
                {trip.status}
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-[-0.44px] text-white md:text-4xl">{trip.title}</h1>
            {trip.location && (
              <p className="mt-1 text-base text-white/80">📍 {trip.location}</p>
            )}
          </div>
        </div>
      )}

      {/* Header (no banner) */}
      {!trip.bannerImage && (
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
              trip.status === "open" ? "bg-green-100 text-green-700" :
              trip.status === "closed" ? "bg-gray-100 text-gray-600" :
              "bg-red-100 text-red-700"
            }`}>
              {trip.status}
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222] md:text-4xl">{trip.title}</h1>
          {trip.location && (
            <p className="mt-2 text-base text-[#6a6a6a]">📍 {trip.location}</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        {/* Left column */}
        <div className="space-y-6">
          {trip.description && (
            <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#222222] mb-3">รายละเอียด</h2>
              <p className="text-[#6a6a6a] leading-relaxed whitespace-pre-wrap">{trip.description}</p>
            </div>
          )}

          {/* Date info */}
          <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-6">
            <h2 className="text-lg font-semibold text-[#222222] mb-4">วันและเวลา</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[#6a6a6a] mb-1">วันเริ่มต้น</p>
                <p className="font-semibold text-[#222222]">{trip.startDate || "—"}</p>
              </div>
              <div>
                <p className="text-[#6a6a6a] mb-1">วันสิ้นสุด</p>
                <p className="font-semibold text-[#222222]">{trip.endDate || "—"}</p>
              </div>
            </div>
          </div>

          {/* Models */}
          {trip.models && trip.models.length > 0 && (
            <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#222222] mb-4">นางแบบในทริปนี้</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {trip.models.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 rounded-[14px] bg-[#fff8fb] p-3">
                    {m.avatar && (
                      <Image
                        src={m.avatar}
                        alt={m.name}
                        width={48}
                        height={48}
                        className="rounded-full object-cover shrink-0"
                        unoptimized
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-[#222222] truncate">{m.name}</p>
                      <p className="text-xs text-[#6a6a6a]">{m.location}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {m.styles.slice(0, 2).map((s) => (
                          <span key={s} className="rounded-full bg-[#fff0f7] px-2 py-0.5 text-[10px] text-[#c2185b]">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Booking form */}
          {canBook && (
            <BookTripForm
              tripId={trip.id}
              maxPhotographers={trip.maxPhotographers}
              spotsLeft={spotsLeft}
              pricePerPhotographer={effectivePrice}
              regularPrice={myPrice?.hasSpecialPrice ? trip.pricePerPhotographer : undefined}
              specialPriceNote={myPrice?.hasSpecialPrice ? myPrice.note : undefined}
            />
          )}

          {!session && trip.status === "open" && (
            <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-6 text-center">
              <p className="text-[#6a6a6a] mb-4">กรุณาเข้าสู่ระบบเพื่อจอง Trip นี้</p>
              <a
                href="/login"
                className="inline-flex items-center justify-center rounded-lg bg-[#e84393] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#c2185b]"
              >
                เข้าสู่ระบบ
              </a>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <aside className="space-y-4">
          <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-6 shadow-card">
            <p className="text-sm text-[#6a6a6a] mb-1">ราคาต่อช่างภาพ</p>
            {myPrice?.hasSpecialPrice ? (
              <div>
                <p className="text-3xl font-bold text-[#e84393]">
                  ฿{effectivePrice.toLocaleString()}
                  <span className="text-sm font-normal text-[#6a6a6a]"> / คน</span>
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-sm text-[#6a6a6a] line-through">฿{trip.pricePerPhotographer.toLocaleString()}</span>
                  <span className="rounded-full bg-[#e84393] px-2 py-0.5 text-[11px] font-bold text-white">ราคาพิเศษ ✨</span>
                </div>
                {myPrice.note && <p className="mt-1 text-xs text-[#6a6a6a] italic">{myPrice.note}</p>}
              </div>
            ) : (
              <p className="text-3xl font-bold text-[#222222]">
                ฿{trip.pricePerPhotographer.toLocaleString()}
                <span className="text-sm font-normal text-[#6a6a6a]"> / คน</span>
              </p>
            )}

            <div className="mt-5">
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-[#6a6a6a]">ที่นั่ง</span>
                <span className={`font-semibold ${isFull ? "text-[#e84393]" : "text-[#34c759]"}`}>
                  {isFull ? "เต็มแล้ว" : `เหลือ ${spotsLeft} ที่นั่ง`}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f2f2f2]">
                <div
                  className={`h-2.5 rounded-full transition-all ${isFull ? "bg-[#e84393]" : "bg-[#34c759]"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-1 text-right text-xs text-[#6a6a6a]">
                {trip.currentBookings} / {trip.maxPhotographers} จอง
              </p>
            </div>

            {trip.status !== "open" && (
              <div className="mt-4 rounded-lg bg-gray-100 px-4 py-3 text-center text-sm text-[#6a6a6a]">
                Trip นี้ปิดรับจองแล้ว
              </div>
            )}
            {trip.status === "open" && isFull && (
              <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-center text-sm text-red-600">
                ที่นั่งเต็มแล้ว
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
