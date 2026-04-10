import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="mb-2 text-sm font-semibold text-[#e84393]">GirlTrip</p>
          <h1 className="text-2xl font-bold tracking-[-0.3px] text-[#222222]">เข้าสู่ระบบ</h1>
          <p className="mt-2 text-sm text-[#6a6a6a]">เข้าสู่ระบบเพื่อจองนางแบบสำหรับทริปของคุณ</p>
        </div>
        <div className="rounded-[20px] border border-[#ffe4f0] bg-white p-6 shadow-card">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
