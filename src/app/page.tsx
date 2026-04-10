import ModelCard from "@/components/PhotographerCard";
import { getModels } from "@/lib/api";

export default async function HomePage() {
  const models = (await getModels()).filter((m) => m.available);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-6 md:py-10">
      <section className="mb-8 rounded-[32px] bg-gradient-to-br from-[#fff0f7] to-[#fce4ec] px-6 py-10 md:px-10">
        <p className="mb-2 text-sm font-semibold text-[#e84393]">GirlTrip — Photo Session Booking</p>
        <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222] md:text-4xl">
          เลือกนางแบบที่ใช่ สำหรับทริปถ่ายรูปของคุณ
        </h1>
        <p className="mt-3 max-w-3xl text-base text-[#6a6a6a]">
          ค้นหาและจองนางแบบคู่ทริป พร้อมดูตัวอย่างผลงานและสไตล์ของแต่ละคน ส่งคำขอจองได้ในไม่กี่ขั้นตอน
        </p>
      </section>

      <section className="mb-6 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-[-0.3px] text-[#222222]">Our Models</h2>
        <span className="text-sm font-medium text-[#6a6a6a]">{models.length} profiles</span>
      </section>

      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {models.map((model) => (
          <ModelCard key={model.id} model={model} />
        ))}
      </section>
    </div>
  );
}
