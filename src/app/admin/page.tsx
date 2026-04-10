import { getModels, getBookings } from "@/lib/api";
import { cookies } from "next/headers";
import AdminForm from "./AdminForm";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const jar = await cookies();
  const token = jar.get("session")?.value ?? "";

  const [models, bookings] = await Promise.all([getModels(), getBookings(undefined, token)]);

  const totalBooked = models.reduce((s, m) => s + m.currentBookings, 0);
  const totalSlots  = models.reduce((s, m) => s + m.maxPhotographers, 0);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-6 md:py-10">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold text-[#e84393]">Admin Dashboard</p>
        <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222]">จัดการโมเดล</h1>
        <p className="mt-2 text-sm text-[#6a6a6a]">ตั้งค่าจำนวนช่างภาพสูงสุดที่รับได้ · ข้อมูลจาก Go API</p>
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
