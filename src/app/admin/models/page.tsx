import Link from "next/link";
import { getModels } from "@/lib/api";
import ModelsManager from "./ModelsManager";

export const dynamic = "force-dynamic";

export default async function AdminModelsPage() {
  const models = await getModels();

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-6 md:py-10">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center gap-2 text-sm text-[#6a6a6a]">
        <Link href="/admin" className="hover:text-[#e84393] transition-colors">Admin</Link>
        <span>/</span>
        <span className="text-[#222222] font-medium">จัดการโมเดล</span>
      </div>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-semibold text-[#e84393]">Admin Dashboard</p>
          <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222]">จัดการโมเดล</h1>
          <p className="mt-2 text-sm text-[#6a6a6a]">เพิ่ม แก้ไข หรือลบนางแบบในระบบ</p>
        </div>

        {/* Summary pills */}
        <div className="flex gap-3">
          {[
            { label: "ทั้งหมด", value: models.length, color: "bg-[#fff0f7] text-[#e84393]" },
            { label: "Available", value: models.filter((m) => m.available).length, color: "bg-green-50 text-green-700" },
            { label: "Top Model", value: models.filter((m) => m.topModel).length, color: "bg-amber-50 text-amber-700" },
          ].map(({ label, value, color }) => (
            <div key={label} className={`rounded-[12px] px-4 py-2 text-center ${color}`}>
              <p className="text-xl font-bold">{value}</p>
              <p className="text-xs font-medium">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <ModelsManager models={models} />
    </div>
  );
}
