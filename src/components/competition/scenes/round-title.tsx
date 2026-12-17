"use client";
// Round title: a gold bar sweeps across, the title appears letter by letter,
// and on the way out it shatters into pieces.
import { motion, useReducedMotion } from "motion/react";
import { TypeIn, useTimeline, type SceneProps } from "./shared";

const SLICES = 6;

export function RoundTitle({
  title,
  kicker,
  footer,
  voice = "round",
  onCue,
  onComplete,
}: SceneProps & { title: string; kicker?: string; footer?: string; voice?: "round" | "tiebreak" }) {
  const reduce = useReducedMotion();
  useTimeline([
    [0, () => onCue?.("round")],
    [350, () => onCue?.(`say:${voice}`)],
    [1800, () => onComplete?.()],
  ]);
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-[2cqw] text-center">
      <motion.div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[0.5cqw] -translate-y-1/2 origin-right bg-gradient-to-l from-transparent via-gold to-transparent"
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: 1, opacity: [1, 1, 0.35] }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      />
      {kicker && (
        <motion.p className="text-[2cqw] text-white/60" initial={{ opacity: 0, y: "-1cqw" }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          {kicker}
        </motion.p>
      )}
      {/* the title is drawn as stacked slices so it can break apart on exit */}
      <div className="relative">
        <h1 className="invisible font-display text-[10cqw] leading-none">{title}</h1>
        {Array.from({ length: SLICES }, (_, i) => (
          <motion.div
            key={i}
            aria-hidden={i > 0}
            className="absolute inset-0"
            style={{ clipPath: `inset(${(i * 100) / SLICES}% 0 ${100 - ((i + 1) * 100) / SLICES}% 0)` }}
            exit={reduce ? { opacity: 0 } : { x: `${(i % 2 ? 1 : -1) * (6 + i * 3)}cqw`, y: `${(i - SLICES / 2) * 3}cqw`, rotate: (i % 2 ? 1 : -1) * (8 + i * 4), opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeIn" }}
          >
            <h1 className="font-display text-[10cqw] leading-none gold-text">
              <TypeIn text={title} delay={0.35} duration={0.8} />
            </h1>
          </motion.div>
        ))}
      </div>
      {footer && (
        <motion.p className="text-[2cqw] text-white/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 1.2 }}>
          {footer}
        </motion.p>
      )}
    </div>
  );
}
