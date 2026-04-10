import Link from "next/link";
import { getModels, getBookings } from "@/lib/api";
import { getApiToken } from "@/lib/session";
import AdminForm from "./AdminForm";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const token = await getApiToken();

  const [models, bookings] = await Promise.all([getModels(), getBookings(undefined, token)]);

  const totalBooked = models.reduce((s, m) => s + m.currentBookings, 0);
  const totalSlots  = models.reduce((s, m) => s + m.maxPhotographers, 0);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-6 md:py-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-[#e84393]">Admin Dashboard</p>
          <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222]">Dashboard</h1>
          <p className="mt-2 text-sm text-[#6a6a6a]">ภาพรวมระบบ GirlTrip · ข้อมูลจาก Go API</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/models"
            className="inline-flex items-center gap-2 rounded-lg bg-[#e84393] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c2185b]"
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            จัดการโมเดล
          </Link>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-2 rounded-lg border border-[#c1c1c1] px-4 py-2.5 text-sm font-semibold text-[#222222] transition hover:bg-[#f5f5f5]"
          >
            จัดการผู้ใช้
          </Link>
        </div>
      </div>

      {/* Summary */}
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Models",     value: models.length },
          { label: "Total Slots",      value: totalSlots },
          { label: "Slots Booked",     value: totalBooked },
          { label: "Slots Available",  value: totalSlots - totalBooked },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-[16px] border border-[#ffe4f0] bg-white p-4 shadow-card text-center">
            <p className="text-2xl font-bold text-[#e84393]">{value}</p>
            <p className="text-xs text-[#6a6a6a] mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Slot manager */}
      <AdminForm models={models} />

      {/* Bookings list */}
      <section className="mt-12">
        <h2 className="mb-4 text-xl font-bold tracking-[-0.3px] text-[#222222]">
          All Bookings <span className="text-sm font-normal text-[#6a6a6a]">({bookings.length})</span>
        </h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-[#6a6a6a]">No bookings yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-[16px] border border-[#ffe4f0]">
            <table className="w-full text-sm">
              <thead className="bg-[#fff0f7] text-left text-xs font-semibold text-[#6a6a6a]">
                <tr>
                  {["ID", "Model", "Contact", "Dates", "Photographers", "Status", "Discount", "Created"].map((h) => (
                    <th key={h} className="px-4 py-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ffe4f0] bg-white">
                {bookings.map((b) => {
                  const modelName = models.find((m) => m.id === b.modelId)?.name ?? b.modelId;
                  return (
                    <tr key={b.id} className="hover:bg-[#fff8fb]">
                      <td className="px-4 py-3 font-mono text-xs text-[#6a6a6a]">{b.id}</td>
                      <td className="px-4 py-3 font-medium text-[#222222]">{modelName}</td>
                      <td className="px-4 py-3 text-[#3f3f3f]">{b.contactName}<br /><span className="text-xs text-[#6a6a6a]">{b.contactEmail}</span></td>
                      <td className="px-4 py-3 text-[#3f3f3f] whitespace-nowrap">{b.startDate} → {b.endDate}</td>
                      <td className="px-4 py-3 text-center">{b.numPhotographers}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${b.status === "pending" ? "bg-yellow-100 text-yellow-700" : b.status === "confirmed" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {b.discountApplied
                          ? <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-700">-10%</span>
                          : <span className="text-xs text-[#c1c1c1]">—</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6a6a6a] whitespace-nowrap">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-6 text-xs text-[#6a6a6a]">
        ⚙️ Powered by Go backend · SQLite database
      </p>
    </div>
  );
}
