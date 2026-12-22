"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const SRC = "/assets/video/intro.mp4";
const POSTER = "/assets/img/video-poster.jpg";

/**
 * The intro video. Put the file at public/assets/video/intro.mp4; until then
 * the poster shows with a "coming soon" note instead of a broken player.
 */
export function IntroVideo() {
  const [state, setState] = useState<"checking" | "ready" | "missing">("checking");

  useEffect(() => {
    let alive = true;
    fetch(SRC, { method: "HEAD" })
      .then((r) => alive && setState(r.ok && (r.headers.get("content-type") ?? "video").includes("video") ? "ready" : "missing"))
      .catch(() => alive && setState("missing"));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="glass relative aspect-video overflow-hidden p-0">
      {state === "ready" ? (
        <video controls preload="metadata" poster={POSTER} className="h-full w-full bg-black object-cover" onError={() => setState("missing")}>
          <source src={SRC} type="video/mp4" />
        </video>
      ) : (
        <>
          <Image src={POSTER} alt="فيديو تعريفي بمنصة تحدي للمسابقات المدرسية" fill sizes="(min-width: 896px) 896px, 100vw" className="object-cover opacity-60" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-navy/40 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full border-2 border-gold/70 bg-navy/60 text-3xl text-gold">▶</span>
            <p className="font-bold text-white/85">{state === "checking" ? "…" : "الفيديو التعريفي قريباً"}</p>
          </div>
        </>
      )}
    </div>
  );
}
