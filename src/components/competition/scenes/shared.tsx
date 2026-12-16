"use client";
// Pieces every scene uses. Sizes are container units (cqw) so a scene fits both
// the projector and the small preview on the host screen.
import { useEffect, useRef } from "react";
import { animate, motion, useMotionValue, useTransform, useReducedMotion } from "motion/react";
import { SectionLogo } from "@/components/section-logo";
import type { SfxCue } from "@/lib/audio/cues";
import type { Section, Team } from "@/lib/types";

export type StageInfo = {
  name: string;
  schoolName: string;
  schoolLogoUrl: string | null;
  gradeName: string;
  teamA: Section;
  teamB: Section;
};

/** Every scene takes these: it announces sound cues and says when it is done. Scenes never play audio. */
export type SceneProps = {
  onCue?: (cue: SfxCue) => void;
  onComplete?: () => void;
};

export const teamOf = (info: StageInfo, t: Team) => (t === "A" ? info.teamA : info.teamB);
export const teamName = (s: Section) => `شعبة ${s.letter}`;

export function Shield({ section, gradeName, className = "" }: { section: Section; gradeName: string; className?: string }) {
  return (
    <div className={className}>
      <SectionLogo section={section} gradeName={gradeName} />
    </div>
  );
}

/** Fires cues (and onComplete) at set times after the scene appears. */
export function useTimeline(steps: [ms: number, fn: () => void][], deps: unknown[] = []) {
  const ref = useRef(steps);
  useEffect(() => {
    ref.current = steps;
  });
  useEffect(() => {
    const timers = ref.current.map(([ms], i) => setTimeout(() => ref.current[i]?.[1](), ms));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when the caller's keys change
  }, deps);
}

/** A number that counts up (or down) to its new value. */
export function CountUp({ value, delay = 0, className, style }: { value: number; delay?: number; className?: string; style?: React.CSSProperties }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => String(Math.round(v)));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return void mv.set(value);
    const c = animate(mv, value, { duration: 0.9, delay, ease: "easeOut" });
    return () => c.stop();
  }, [value, delay, mv, reduce]);
  return (
    <motion.span className={className} style={style}>
      {text}
    </motion.span>
  );
}

/** Small gold sparks bursting from the centre of the parent. */
export function Sparks({ count = 14, color = "var(--color-gold-2)", size = 0.7, distance = 12, delay = 0 }: { count?: number; color?: string; size?: number; distance?: number; delay?: number }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const d = distance * (0.7 + ((i * 37) % 10) / 20);
        return (
          <motion.span
            key={i}
            className="absolute rounded-full"
            style={{ width: `${size}cqw`, height: `${size}cqw`, background: color, boxShadow: `0 0 1cqw ${color}` }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
            animate={{ x: `${Math.cos(a) * d}cqw`, y: `${Math.sin(a) * d}cqw`, opacity: [0, 1, 0], scale: [0.4, 1, 0.2] }}
            transition={{ duration: 0.9, delay, ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}

/**
 * Reveals text from the right edge in steps, like typing. Arabic letters stay
 * joined because the text is never split.
 */
export function TypeIn({ text, delay = 0, duration = 0.8, className }: { text: string; delay?: number; duration?: number; className?: string }) {
  const steps = Math.max(4, [...text].length);
  return (
    <motion.span
      className={`inline-block ${className ?? ""}`}
      initial={{ clipPath: "inset(0 0 0 100%)" }}
      animate={{ clipPath: "inset(0 0 0 0%)" }}
      transition={{ duration, delay, ease: (t: number) => Math.ceil(t * steps) / steps }}
    >
      {text}
    </motion.span>
  );
}

/** Pieces of glass that fly apart; the parent must be `relative`. */
export function Shards({ pieces = 9, delay = 0 }: { pieces?: number; delay?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      {Array.from({ length: pieces }, (_, i) => {
        const x0 = (i % 3) * 33;
        const y0 = Math.floor(i / 3) * 33;
        const poly = i % 2 ? `${x0}% ${y0}%, ${x0 + 34}% ${y0 + 8}%, ${x0 + 12}% ${y0 + 36}%` : `${x0 + 30}% ${y0}%, ${x0 + 34}% ${y0 + 34}%, ${x0}% ${y0 + 26}%`;
        const dx = (x0 - 33) / 4;
        const dy = (y0 - 33) / 6 + 3;
        return (
          <motion.span
            key={i}
            className="absolute inset-0 border border-white/40 bg-gradient-to-br from-white/50 to-sky-200/10"
            style={{ clipPath: `polygon(${poly})` }}
            initial={{ opacity: 0.9, x: 0, y: 0, rotate: 0 }}
            animate={{ opacity: 0, x: `${dx}cqw`, y: `${dy}cqw`, rotate: (i % 2 ? 1 : -1) * (20 + i * 7) }}
            transition={{ duration: 0.9, delay, ease: "easeIn" }}
          />
        );
      })}
    </div>
  );
}

/** A simple gold crown. */
export function Crown({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 44" className={className} aria-hidden>
      <defs>
        <linearGradient id="crown-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe07a" />
          <stop offset="1" stopColor="#c98f00" />
        </linearGradient>
      </defs>
      <path d="M4 40 L8 12 L22 26 L32 4 L42 26 L56 12 L60 40 Z" fill="url(#crown-gold)" stroke="#8a6200" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="8" cy="11" r="3.5" fill="#ffe07a" />
      <circle cx="32" cy="4" r="3.5" fill="#ffe07a" />
      <circle cx="56" cy="11" r="3.5" fill="#ffe07a" />
    </svg>
  );
}
