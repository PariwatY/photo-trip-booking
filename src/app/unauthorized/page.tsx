import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 text-center">
      <div>
        <p className="text-5xl mb-4">🔒</p>
        <h1 className="text-2xl font-bold text-[#222222]">Access Denied</h1>
        <p className="mt-3 text-[#6a6a6a]">คุณไม่มีสิทธิ์เข้าถึงหน้านี้</p>
        <Link href="/" className="mt-6 inline-block rounded-lg bg-[#e84393] px-5 py-3 text-sm font-semibold text-white hover:bg-[#c2185b]">
          กลับหน้าหลัก
        </Link>
      </div>
    </div>
  );
}
