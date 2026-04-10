"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

const IDLE_WARN_MS = 12 * 60 * 1000;  // warn at 12 min
const IDLE_KICK_MS = 15 * 60 * 1000;  // kick at 15 min

const ACTIVITY_EVENTS = ["mousemove", "keydown", "pointerdown", "scroll", "touchstart"];

export default function SessionGuard() {
  const router = useRouter();
  const lastActivityRef = useRef(Date.now());
  const [showWarning, setShowWarning] = useState(false);

  const resetActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);
  }, []);

  useEffect(() => {
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, resetActivity, { passive: true }));
    return () => ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, resetActivity));
  }, [resetActivity]);

  useEffect(() => {
    const interval = setInterval(() => {
      const idle = Date.now() - lastActivityRef.current;
      if (idle >= IDLE_KICK_MS) {
        clearInterval(interval);
        router.push("/login?expired=1");
      } else if (idle >= IDLE_WARN_MS) {
        setShowWarning(true);
      }
    }, 30_000); // check every 30 seconds

    return () => clearInterval(interval);
  }, [router]);

  if (!showWarning) return null;

  const remaining = Math.ceil((IDLE_KICK_MS - (Date.now() - lastActivityRef.current)) / 60_000);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-3 text-3xl text-center">⏱️</div>
        <h2 className="text-center text-lg font-bold text-[#222222]">Session กำลังจะหมดอายุ</h2>
        <p className="mt-2 text-center text-sm text-[#6a6a6a]">
          คุณไม่มีการเคลื่อนไหวมาสักครู่ Session จะหมดอายุในอีก{" "}
          <strong className="text-[#e84393]">{remaining} นาที</strong>
        </p>
        <button
          onClick={resetActivity}
          className="mt-5 w-full rounded-lg bg-[#e84393] py-2.5 text-sm font-semibold text-white transition hover:bg-[#c2185b]"
        >
          ฉันยังอยู่ที่นี่ — ต่อ Session
        </button>
      </div>
    </div>
  );
}
