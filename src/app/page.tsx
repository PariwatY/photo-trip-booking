import TripCard from "@/components/TripCard";
import { getTrips } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const trips = await getTrips();
  const openTrips = trips.filter((t) => t.status === "open");

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-6 md:py-10">
      <section className="mb-8 rounded-[32px] bg-gradient-to-br from-[#fff0f7] to-[#fce4ec] px-6 py-10 md:px-10">
        <p className="mb-2 text-sm font-semibold text-[#e84393]">GirlTrip — Photo Trip Booking</p>
        <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222] md:text-4xl">
          เลือก Trip ถ่ายรูปที่ใช่สำหรับคุณ
        </h1>
        <p className="mt-3 max-w-3xl text-base text-[#6a6a6a]">
          ค้นหาและจอง Trip ถ่ายรูปสุดพิเศษ พร้อมนางแบบที่คัดสรรมาเป็นพิเศษในแต่ละทริป
        </p>
      </section>

      <section className="mb-6 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-[-0.3px] text-[#222222]">Trips ที่เปิดรับจอง</h2>
        <span className="text-sm font-medium text-[#6a6a6a]">{openTrips.length} trips</span>
      </section>

      {openTrips.length === 0 ? (
        <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-10 text-center">
          <p className="text-2xl mb-2">📸</p>
          <p className="text-[#6a6a6a]">ยังไม่มี Trip ที่เปิดรับจองในขณะนี้ กรุณาติดตามได้เร็วๆ นี้</p>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {openTrips.map((trip) => (
            <TripCard key={trip.id} session={trip} />
          ))}
        </section>
      )}

      {trips.filter((t) => t.status !== "open").length > 0 && (
        <>
          <section className="mt-10 mb-4 flex items-center gap-4">
            <h2 className="text-xl font-bold text-[#6a6a6a]">Trips ที่ผ่านมา / ปิดแล้ว</h2>
          </section>
          <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 opacity-60">
            {trips.filter((t) => t.status !== "open").map((trip) => (
              <TripCard key={trip.id} session={trip} />
            ))}
          </section>
        </>
      )}
    </div>
  );
}
