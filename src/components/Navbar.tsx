import Link from "next/link";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#ffe4f0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="GirlTrip home">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#e84393] text-sm font-bold text-white">
            G
          </span>
          <span className="hidden text-lg font-semibold tracking-[-0.3px] text-[#e84393] sm:block">
            GirlTrip
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-sm font-medium text-[#222222] hover:text-[#c2185b]">
            Our Models
          </Link>
          <Link href="/book" className="text-sm font-medium text-[#222222] hover:text-[#c2185b]">
            Book a Session
          </Link>
          <Link href="/admin" className="text-sm font-medium text-[#6a6a6a] hover:text-[#c2185b]">
            Admin ⚙
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/book"
            className="rounded-lg bg-[#e84393] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#c2185b]"
          >
            Book Now
          </Link>
        </div>
      </div>
    </header>
  );
}
