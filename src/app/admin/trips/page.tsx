import { getSession, getApiToken } from "@/lib/session";
import { redirect } from "next/navigation";
import { getTrips, getModels, getPriceOverrides, getTripBookings } from "@/lib/api";
import TripsManager from "./TripsManager";

export const dynamic = "force-dynamic";

export default async function AdminTripsPage() {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN" && session?.role !== "ADMIN") redirect("/unauthorized");

  const token = await getApiToken();
  const [trips, models] = await Promise.all([getTrips(), getModels()]);

  // Fetch price overrides and bookings for all trips in parallel
  const overridesByTrip: Record<string, import("@/lib/api").TripPriceOverride[]> = {};
  const bookingsByTrip: Record<string, import("@/lib/api").TripBooking[]> = {};
  await Promise.all(
    trips.map(async (t) => {
      const [overrides, bookings] = await Promise.all([
        getPriceOverrides(t.id, token),
        getTripBookings(t.id, token),
      ]);
      overridesByTrip[t.id] = overrides;
      bookingsByTrip[t.id] = bookings;
    })
  );

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-6 md:py-10">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold text-[#e84393]">Admin</p>
        <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222]">จัดการ Trips</h1>
        <p className="mt-2 text-sm text-[#6a6a6a]">
          สร้าง แก้ไข และจัดการ Trip ถ่ายรูป · ทั้งหมด {trips.length} Trips
        </p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "ทั้งหมด", value: trips.length, color: "text-[#e84393]" },
          { label: "เปิดรับจอง", value: trips.filter((t) => t.status === "open").length, color: "text-green-600" },
          { label: "ปิดแล้ว", value: trips.filter((t) => t.status !== "open").length, color: "text-gray-500" },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-[16px] border border-[#ffe4f0] bg-white p-4 shadow-card text-center">
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-[#6a6a6a] mt-1">{label}</p>
          </div>
        ))}
      </div>

      <TripsManager trips={trips} models={models} overridesByTrip={overridesByTrip} bookingsByTrip={bookingsByTrip} />
    </div>
  );
}
