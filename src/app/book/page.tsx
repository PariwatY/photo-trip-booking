import { getApiToken } from "@/lib/session";
import { getModels, getLoyalty } from "@/lib/api";
import BookingForm from "./BookingForm";

interface BookPageProps {
  searchParams: Promise<{ model?: string }>;
}

export default async function BookPage({ searchParams }: BookPageProps) {
  const params = await searchParams;
  const token = await getApiToken();

  const [allModels, loyalty] = await Promise.all([getModels(), getLoyalty(token)]);
  const models = allModels.filter((m) => m.available);
  const defaultModelId = (models.find((m) => m.id === params.model) ?? models[0])?.id ?? "";

  return (
    <div className="mx-auto w-full max-w-[900px] px-4 py-8 md:py-10">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold text-[#e84393]">Booking Form</p>
        <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222]">จองนางแบบสำหรับทริปของคุณ</h1>
        <p className="mt-3 text-base text-[#6a6a6a]">
          เลือกนางแบบ กำหนดวันและสถานที่ แล้วส่งรายละเอียดทริปของคุณได้เลย
        </p>
      </div>

      <BookingForm models={models} defaultModelId={defaultModelId} loyalty={loyalty} />
    </div>
  );
}
