"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { updateMaxPhotographers } from "./actions";
import type { Model } from "@/lib/types";

export default function AdminForm({ models }: { models: Model[] }) {
  const [maxValues, setMaxValues] = useState<Record<string, number>>(
    Object.fromEntries(models.map((m) => [m.id, m.maxPhotographers]))
  );
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [isPending, startTransition] = useTransition();

  const handleSave = (modelId: string) => {
    startTransition(async () => {
      await updateMaxPhotographers(modelId, maxValues[modelId]);
      setSaved((prev) => ({ ...prev, [modelId]: true }));
      setTimeout(() => setSaved((prev) => ({ ...prev, [modelId]: false })), 2500);
    });
  };

  return (
    <div className="space-y-4">
      {models.map((row) => {
        const max = maxValues[row.id] ?? row.maxPhotographers;
        const current = row.currentBookings;
        const isFull = current >= max;
        const pct = max > 0 ? Math.min((current / max) * 100, 100) : 0;

        return (
          <div
            key={row.id}
            className="flex flex-wrap items-center gap-5 rounded-[20px] border border-[#ffe4f0] bg-white p-5 shadow-card"
          >
            {/* Avatar + name */}
            <div className="flex items-center gap-3 w-52 shrink-0">
              <Image
                src={row.avatar}
                alt={row.name}
                width={44}
                height={44}
                className="rounded-full object-cover shrink-0"
                unoptimized
              />
              <div>
                <p className="font-semibold text-[#222222] leading-tight">{row.name}</p>
                <p className="text-xs text-[#6a6a6a]">{row.location}</p>
              </div>
            </div>

            {/* Bookings progress */}
            <div className="flex-1 min-w-[180px]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-[#6a6a6a]">
                  Photographers booked:{" "}
                  <strong className="text-[#222222]">
                    {current} / {max}
                  </strong>
                </span>
                {isFull ? (
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#e84393]">Full</span>
                ) : (
                  <span className="text-[10px] font-medium text-[#34c759]">
                    {max - current} slot{max - current !== 1 ? "s" : ""} left
                  </span>
                )}
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#f2f2f2]">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${isFull ? "bg-[#e84393]" : "bg-[#34c759]"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {/* Max input + save */}
            <div className="flex items-center gap-2 shrink-0">
              <label className="text-xs font-semibold text-[#222222] whitespace-nowrap">
                Max photographers:
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={maxValues[row.id] ?? row.maxPhotographers}
                onChange={(e) =>
                  setMaxValues((prev) => ({ ...prev, [row.id]: Number(e.target.value) }))
                }
                className="w-16 rounded-lg border border-[#c1c1c1] px-2 py-1.5 text-sm text-center outline-none ring-[#e84393] focus:ring-2"
              />
              <button
                onClick={() => handleSave(row.id)}
                disabled={isPending}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold text-white transition ${
                  saved[row.id] ? "bg-[#34c759]" : "bg-[#e84393] hover:bg-[#c2185b] disabled:opacity-60"
                }`}
              >
                {saved[row.id] ? "Saved ✓" : "Save"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
