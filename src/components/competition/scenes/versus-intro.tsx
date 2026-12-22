"use client";
/* eslint-disable @next/next/no-img-element */
// Opening: a gold sweep, both shields slam in with a screen shake, "VS" bursts
// with sparks over a diagonal split of the two team colours, the names type
// in, then everything settles into the scoreboard layout.
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useEffect } from "react";
import { asset } from "@/lib/asset";
import type { Team } from "@/lib/types";
import { Shield, Sparks, TypeIn, teamName, teamOf, useTimeline, type SceneProps, type StageInfo } from "./shared";

export function VersusIntro({ info, still = false, subtitle, onCue, onComplete }: SceneProps & { info: StageInfo; still?: boolean; subtitle?: string }) {
  const [scope, animate] = useAnimate();
  const reduce = useReducedMotion();
  const play = !still && !reduce;

  useTimeline(
    still
      ? []
      : [
          [0, () => onCue?.("intro")],
          [750, () => onCue?.("team-in")],
          [3600, () => onComplete?.()],
        ],
  );
  useEffect(() => {
    if (!play || !scope.current) return;
    const c = animate(scope.current, { x: [0, -14, 12, -8, 5, 0], y: [0, 6, -5, 3, 0] }, { delay: 0.85, duration: 0.45 });
    return () => c.stop();
  }, [play, animate, scope]);

  const d = (s: number) => (play ? s : 0);
  const side = (t: Team) => {
    const s = teamOf(info, t);
    const from = t === "A" ? 70 : -70; // RTL: team A sits on the right
    return (
      <div className="flex flex-col items-center gap-[1cqw]">
        <motion.div
          initial={play ? { x: `${from}cqw`, scale: 1.6, rotate: t === "A" ? 18 : -18 } : false}
          animate={{ x: 0, scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 22, delay: d(0.55) }}
        >
          <Shield section={s} gradeName={info.gradeName} className="w-[16cqw] drop-shadow-[0_1.5cqw_2cqw_rgba(0,0,0,.6)]" />
        </motion.div>
        <p className="min-h-[3.4cqw] text-[2.6cqw] font-bold" style={{ color: s.color }}>
          {play ? <TypeIn text={teamName(s)} delay={1.7} duration={0.7} /> : teamName(s)}
        </p>
      </div>
    );
  };

  return (
    <motion.div
      ref={scope}
      className="relative flex flex-1 flex-col items-center justify-center gap-[1.6cqw] text-center"
      initial={play ? { scale: 1.12 } : false}
      animate={{ scale: 1 }}
      transition={{ duration: 0.8, delay: d(2.8), ease: "easeInOut" }}
    >
      {/* diagonal colour split behind everything */}
      <motion.div
        className="pointer-events-none absolute -inset-[3cqw]"
        style={{ background: `linear-gradient(115deg, var(--team-b) 0 49.6%, var(--color-gold) 49.6% 50.4%, var(--team-a) 50.4% 100%)` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.16 }}
        transition={{ duration: 0.4, delay: d(1.1) }}
      />
      {/* gold sweep */}
      {play && (
        <motion.div
          className="pointer-events-none absolute inset-y-[40%] -left-[20%] w-[40%] -skew-x-12 bg-gradient-to-r from-transparent via-gold-2/80 to-transparent blur-[0.4cqw]"
          initial={{ x: "0%", opacity: 0 }}
          animate={{ x: "330%", opacity: [0, 1, 1, 0] }}
          transition={{ duration: 0.7, ease: "easeIn" }}
        />
      )}
      <motion.div className="relative flex flex-col items-center gap-[0.6cqw]" initial={play ? { opacity: 0, y: "-2cqw" } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: d(2.3), duration: 0.5 }}>
        <img src={info.schoolLogoUrl ?? asset("/assets/img/logo.png")} alt={`شعار ${info.schoolName}`} className="h-[6cqw] w-[6cqw] rounded-[1.2cqw] object-cover" />
        <p className="text-[1.5cqw] text-white/70">{info.schoolName}</p>
        <h1 className="font-display text-[4.6cqw] leading-tight gold-text">{info.name}</h1>
      </motion.div>
      <div className="relative flex items-center justify-center gap-[5cqw]">
        {side("A")}
        <div className="relative">
          <motion.span
            className="block font-display text-[7cqw] leading-none gold-text drop-shadow-[0_0_2cqw_rgba(245,183,0,.6)]"
            initial={play ? { scale: 3.5, opacity: 0, rotate: -12 } : false}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 18, delay: d(1.05) }}
          >
            VS
          </motion.span>
          {play && <Sparks delay={1.15} distance={14} />}
        </div>
        {side("B")}
      </div>
      <motion.p className="relative text-[1.6cqw] text-white/60" initial={play ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: d(2.6) }}>
        {info.gradeName}
        {subtitle ? ` · ${subtitle}` : ""}
      </motion.p>
    </motion.div>
  );
}
