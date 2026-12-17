"use client";
// Standings: bars grow on a spring, swap places if the order changed, and a
// crown drops onto the leader.
import { LayoutGroup, motion } from "motion/react";
import { useState } from "react";
import type { Team } from "@/lib/types";
import { Crown, CountUp, Shield, teamName, teamOf, useTimeline, type SceneProps, type StageInfo } from "./shared";

export function Leaderboard({ info, title, scoreA, scoreB, onCue, onComplete }: SceneProps & { info: StageInfo; title: string; scoreA: number; scoreB: number }) {
  const [sorted, setSorted] = useState(false);
  useTimeline([
    [0, () => onCue?.("round")],
    [450, () => onCue?.("say:scores")],
    [800, () => setSorted(true)],
    [1500, () => scoreA !== scoreB && onCue?.("points")],
    [2200, () => onComplete?.()],
  ]);
  const score = (t: Team) => (t === "A" ? scoreA : scoreB);
  const leader: Team | null = scoreA === scoreB ? null : scoreA > scoreB ? "A" : "B";
  const order: Team[] = sorted && scoreB > scoreA ? ["B", "A"] : ["A", "B"];
  const max = Math.max(scoreA, scoreB, 1);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[3cqw]">
      <motion.h1 className="font-display text-[5cqw] gold-text" initial={{ opacity: 0, y: "-2cqw" }} animate={{ opacity: 1, y: 0 }}>
        {title}
      </motion.h1>
      <LayoutGroup>
        <div className="flex w-[70cqw] flex-col gap-[2cqw]">
          {order.map((t, rank) => {
            const s = teamOf(info, t);
            return (
              <motion.div key={t} layout transition={{ type: "spring", stiffness: 180, damping: 20 }} className="relative flex items-center gap-[1.5cqw]">
                <span className="w-[3cqw] text-center font-display text-[3cqw] text-white/60">{sorted ? rank + 1 : ""}</span>
                <div className="relative">
                  <Shield section={s} gradeName={info.gradeName} className="w-[8cqw]" />
                  {leader === t && sorted && (
                    <motion.div className="absolute -top-[4.5cqw] left-1/2 w-[6cqw] -translate-x-1/2" initial={{ y: "-25cqw", opacity: 0, rotate: -20 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12, delay: 0.5 }}>
                      <Crown className="w-full drop-shadow-[0_0_1.5cqw_rgba(245,183,0,.7)]" />
                    </motion.div>
                  )}
                </div>
                <div className="relative h-[6cqw] flex-1 overflow-hidden rounded-[1cqw] bg-white/[.06]">
                  <motion.div
                    className="absolute inset-0 origin-right rounded-[1cqw]"
                    style={{ background: `linear-gradient(to left, ${s.color}, color-mix(in srgb, ${s.color} 55%, transparent))` }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: Math.max(score(t) / max, 0.02) }}
                    transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.2 + rank * 0.1 }}
                  />
                  <span className="absolute inset-y-0 right-[1.5cqw] flex items-center text-[2.4cqw] font-bold drop-shadow">{teamName(s)}</span>
                </div>
                <CountUp value={score(t)} delay={0.2} className="w-[9cqw] text-center font-display text-[4.5cqw] leading-none tabular-nums" style={{ color: s.color }} />
              </motion.div>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}
