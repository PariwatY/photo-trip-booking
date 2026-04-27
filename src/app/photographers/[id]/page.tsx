import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getModel } from "@/lib/api";

interface ModelPageProps {
  params: Promise<{ id: string }>;
}

export default async function ModelPage({ params }: ModelPageProps) {
  const { id } = await params;
  const model = await getModel(id);

  if (!model) notFound();

  const max = model.maxPhotographers;
  const current = model.currentBookings;
  const isFull = current >= max;
  const pct = max > 0 ? Math.min((current / max) * 100, 100) : 0;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-6 md:py-10">
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="mb-2 text-sm font-medium text-[#6a6a6a]">{model.location}</p>
          <h1 className="text-3xl font-bold tracking-[-0.44px] text-[#222222] md:text-4xl">{model.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-[#3f3f3f]">
            <span>{model.rating} ★ ({model.reviewCount} reviews)</span>
            <span>•</span>
            <span>{model.yearsExperience} years experience</span>
            <span>•</span>
            <span>Max {max} photographer(s)</span>
          </div>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#6a6a6a]">{model.bio}</p>

          <div className="mt-6 flex flex-wrap gap-2">
            {model.styles.map((s) => (
              <span key={s} className="rounded-[14px] bg-[#fff0f7] px-3 py-1.5 text-xs font-medium text-[#c2185b]">
                {s}
              </span>
            ))}
          </div>

          <div className="mt-8 rounded-[20px] border border-[#ffe4f0] p-5">
            <h2 className="text-lg font-semibold text-[#222222]">Lookbook Styles</h2>
            <ul className="mt-3 grid grid-cols-1 gap-2 text-sm text-[#6a6a6a] sm:grid-cols-2">
              {model.lookbook.map((item) => (
                <li key={item}>✦ {item}</li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="h-fit rounded-[20px] border border-[#ffe4f0] bg-white p-6 shadow-card">
          <div className="mb-4 flex items-center gap-3">
            <Image src={model.avatar} alt={model.name} width={56} height={56} className="rounded-full object-cover" unoptimized />
            <div>
              <p className="font-semibold text-[#222222]">{model.name}</p>
              <p className="text-sm text-[#6a6a6a]">{model.languages.join(" • ")}</p>
            </div>
          </div>

          <p className="text-sm text-[#6a6a6a]">Rate</p>
          <p className="mt-1 text-2xl font-bold text-[#222222]">
            ${model.ratePerDay}
            <span className="text-sm font-medium text-[#6a6a6a]"> / day</span>
          </p>

          {/* Slot indicator */}
          <div className="mt-4 rounded-[14px] bg-[#fff0f7] p-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold text-[#222222]">Photographer Slots</span>
              <span className={`text-xs font-bold ${isFull ? "text-[#e84393]" : "text-[#34c759]"}`}>
                {isFull ? "Fully Booked" : `${max - current} left`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f2f2f2]">
              <div
                className={`h-2.5 rounded-full transition-all ${isFull ? "bg-[#e84393]" : "bg-[#34c759]"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-1.5 text-right text-xs text-[#6a6a6a]">{current} / {max} booked</p>
          </div>

          {isFull ? (
            <div className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-[#f2f2f2] px-4 py-3 text-sm font-semibold text-[#6a6a6a] cursor-not-allowed">
              Fully Booked — No Slots Available
            </div>
          ) : (
            <Link
              href={`/book?model=${model.id}`}
              className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-[#e84393] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#c2185b]"
            >
              Book {model.name}
            </Link>
          )}
        </aside>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold tracking-[-0.3px] text-[#222222]">Portfolio</h2>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {model.portfolio.map((item) => (
            <figure key={item.id} className="overflow-hidden rounded-[20px] bg-white shadow-card">
              <div className="relative aspect-[4/3]">
                <Image src={item.url} alt={item.caption} fill className="object-cover" unoptimized />
              </div>
              <figcaption className="space-y-1 p-4">
                <p className="text-sm font-semibold text-[#222222]">{item.caption}</p>
                <p className="text-xs text-[#6a6a6a]">{item.location}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
