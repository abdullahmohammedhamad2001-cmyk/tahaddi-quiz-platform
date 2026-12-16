"use client";
// The projector window: the stage, filling the screen, nothing else.
import { useEffect, useState } from "react";
import { Stage, type StageInfo } from "@/components/competition/stage";
import type { LiveRow } from "@/lib/competition/live";
import { useLiveCompetition } from "@/lib/competition/use-live";

export function DisplayView({ info, initial, serverNow: initialNow }: { info: StageInfo; initial: LiveRow; serverNow: number }) {
  const { row, serverNow, connection } = useLiveCompetition(initial, initialNow);
  const [idle, setIdle] = useState(false);

  // hide the cursor and the controls when the mouse rests
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => setIdle(true), 2500);
    };
    wake();
    addEventListener("mousemove", wake);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "f" || e.key === "F") toggleFullscreen();
    };
    addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      removeEventListener("mousemove", wake);
      removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <main className={`flex h-screen w-screen items-center justify-center overflow-hidden bg-black ${idle ? "cursor-none" : ""}`}>
      <div className="w-[min(100vw,177.78vh)]">
        <Stage info={info} row={row} serverNow={serverNow} />
      </div>
      <div className={`fixed left-3 top-3 flex items-center gap-2 transition-opacity ${idle ? "opacity-0" : "opacity-100"}`}>
        <button type="button" className="btn btn-ghost text-sm" onClick={toggleFullscreen}>
          ملء الشاشة (F)
        </button>
        <span
          title={connection === "live" ? "متصل مباشرة" : "تحديث دوري"}
          className={`h-3 w-3 rounded-full ${connection === "live" ? "bg-emerald-400" : connection === "polling" ? "bg-amber-400" : "bg-white/30"}`}
        />
      </div>
    </main>
  );
}

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.().catch(() => {});
}
