"use client";
// 50:50: a gold orb passes over the options; the two removed answers then
// break like glass (the shards are drawn by each option).
import { motion, useReducedMotion } from "motion/react";
import { EXTRA_TIME_SECONDS, LIFELINE_LABELS } from "@/lib/constants";
import type { LifelineKind } from "@/lib/types";
import { useTimeline, type SceneProps } from "./shared";

export function LifelineFiftyFifty({ onCue, onComplete }: SceneProps) {
  const reduce = useReducedMotion();
  useTimeline([
    [0, () => onCue?.("lifeline")],
    [850, () => onCue?.("glass-break")],
    [1800, () => onComplete?.()],
  ]);
  if (reduce) return null;
  return (
    <motion.div
      className="pointer-events-none absolute top-1/2 h-[9cqw] w-[9cqw] -translate-y-1/2 rounded-full"
      style={{ right: "-10cqw", background: "radial-gradient(circle at 35% 35%, #fff6cc, var(--color-gold) 45%, rgb(201 143 0 / 0) 70%)", boxShadow: "0 0 5cqw 1cqw rgb(245 183 0 / .55)" }}
      initial={{ x: 0, opacity: 0, scale: 0.6 }}
      animate={{ x: "-110cqw", opacity: [0, 1, 1, 0], scale: [0.6, 1.1, 1, 0.8] }}
      transition={{ duration: 1.2, ease: "easeInOut" }}
    />
  );
}

/** A short banner naming the lifeline and the team that used it. */
export function LifelineBanner({ kind, team, onCue }: SceneProps & { kind: LifelineKind; team: string }) {
  useTimeline(onCue ? [[0, () => onCue("lifeline")]] : []);
  return (
    <motion.div className="pointer-events-none absolute inset-x-0 top-[38%] text-center" initial={{ opacity: 0, y: "2cqw", scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: "-2cqw" }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
      <span className="inline-block rounded-[1cqw] bg-gold px-[2cqw] py-[1cqw] font-display text-[3cqw] text-navy shadow-2xl">
        {kind === "extraTime" ? `+${EXTRA_TIME_SECONDS} ثانية · ` : ""}
        {LIFELINE_LABELS[kind]}: {team}
      </span>
    </motion.div>
  );
}
