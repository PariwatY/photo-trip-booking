import LoginForm from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string; from?: string }>;
}) {
  const params = await searchParams;
  const expired = params.expired === "1";

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="mb-2 text-sm font-semibold text-[#e84393]">GirlTrip</p>
          <h1 className="text-2xl font-bold tracking-[-0.3px] text-[#222222]">เข้าสู่ระบบ</h1>
          <p className="mt-2 text-sm text-[#6a6a6a]">เข้าสู่ระบบเพื่อจองนางแบบสำหรับทริปของคุณ</p>
        </div>

        {expired && (
          <div className="mb-4 rounded-[14px] border border-yellow-200 bg-yellow-50 px-4 py-3 text-center text-sm text-yellow-800">
            ⏱️ Session หมดอายุเนื่องจากไม่มีการใช้งาน 15 นาที กรุณาเข้าสู่ระบบใหม่
          </div>
        )}

        <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-6 shadow-card">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
