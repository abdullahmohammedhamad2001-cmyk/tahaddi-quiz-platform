"use client";
// Before the double-points question: the screen goes dark, a red alarm light
// sweeps, "سؤال التحدي" lands and a gold "×2" slams in.
import { motion, useReducedMotion } from "motion/react";
import { CHALLENGE_MULTIPLIER } from "@/lib/constants";
import { useTimeline, type SceneProps } from "./shared";

export const CHALLENGE_INTRO_MS = 2800;

export function ChallengeIntro({ onCue, onComplete }: SceneProps) {
  const reduce = useReducedMotion();
  useTimeline([
    [0, () => onCue?.("challenge")],
    [CHALLENGE_INTRO_MS, () => onComplete?.()],
  ]);
  return (
    <motion.div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-[2cqw] overflow-hidden bg-black/90" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      {!reduce && (
        <motion.div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[160cqw] w-[160cqw] -translate-x-1/2 -translate-y-1/2"
          style={{ background: "conic-gradient(from 0deg, rgb(239 68 68 / .55), transparent 18%, transparent 50%, rgb(239 68 68 / .55) 68%, transparent 86%)" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
        />
      )}
      <motion.div className="pointer-events-none absolute inset-0 bg-red-700/30" animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.7, repeat: Infinity }} />
      <motion.h1 className="relative font-display text-[8cqw] leading-none text-red-400 drop-shadow-[0_0_3cqw_rgba(239,68,68,.8)]" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.3 }}>
        سؤال التحدي
      </motion.h1>
      <motion.p className="relative font-display text-[12cqw] leading-none gold-text drop-shadow-[0_0_3cqw_rgba(245,183,0,.7)]" initial={{ scale: 4, opacity: 0, rotate: -15 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18, delay: 1 }}>
        ×{CHALLENGE_MULTIPLIER}
      </motion.p>
    </motion.div>
  );
}
