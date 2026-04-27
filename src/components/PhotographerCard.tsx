import Image from "next/image";
import Link from "next/link";
import { Model } from "@/lib/types";

export default function ModelCard({ model }: { model: Model }) {
  const { maxPhotographers: max, currentBookings: current } = model;
  const isFull = current >= max;
  const pct = max > 0 ? Math.min((current / max) * 100, 100) : 0;

  return (
    <article className="group overflow-hidden rounded-[20px] bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-hover">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={model.portfolio?.[0]?.url ?? model.avatar ?? "/placeholder.jpg"}
          alt={`${model.name} portfolio sample`}
          fill
          className="object-cover transition duration-300 group-hover:scale-[1.04]"
          unoptimized
        />
        {model.topModel && !isFull && (
          <span className="absolute left-3 top-3 rounded-[14px] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#222222]">
            ✦ Top Model
          </span>
        )}
        {isFull && (
          <span className="absolute left-3 top-3 rounded-[14px] bg-[#e84393] px-2.5 py-1 text-[11px] font-semibold text-white">
            Fully Booked
          </span>
        )}
      </div>

      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold tracking-[-0.18px] text-[#222222]">
            {model.name}
          </h3>
          <span className="shrink-0 text-sm font-medium text-[#222222]">{model.rating} ★</span>
        </div>

        <p className="text-sm text-[#6a6a6a]">{model.location}</p>
        <p className="line-clamp-2 text-sm text-[#6a6a6a]">{model.bio}</p>

        <div className="flex flex-wrap gap-2 pt-1">
          {model.styles.slice(0, 3).map((style) => (
            <span
              key={style}
              className="rounded-[14px] bg-[#fff0f7] px-2.5 py-1 text-xs font-medium text-[#c2185b]"
            >
              {style}
            </span>
          ))}
        </div>

        {/* Slots progress */}
        <div className="pt-1">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="text-[#6a6a6a]">
              Photographers: <strong className="text-[#222222]">{current}/{max}</strong>
            </span>
            {isFull ? (
              <span className="font-semibold text-[#e84393]">No slots left</span>
            ) : (
              <span className="text-[#34c759] font-medium">
                {max - current} slot{max - current !== 1 ? "s" : ""} open
              </span>
            )}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f2f2f2]">
            <div
              className={`h-1.5 rounded-full transition-all ${isFull ? "bg-[#e84393]" : "bg-[#34c759]"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-[#222222]">
            <strong className="text-[15px] font-semibold">${model.ratePerDay}</strong> / day
          </p>
          <div className="flex items-center gap-2">
            <Link
              href={`/photographers/${model.id}`}
              className="rounded-lg border border-[#c1c1c1] px-3 py-2 text-sm font-medium text-[#222222] hover:border-[#e84393]"
            >
              View
            </Link>
            {isFull ? (
              <span className="rounded-lg bg-[#f2f2f2] px-3 py-2 text-sm font-medium text-[#6a6a6a] cursor-not-allowed">
                Full
              </span>
            ) : (
              <Link
                href={`/book?model=${model.id}`}
                className="rounded-lg bg-[#e84393] px-3 py-2 text-sm font-medium text-white hover:bg-[#c2185b]"
              >
                Book
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
