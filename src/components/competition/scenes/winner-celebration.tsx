"use client";
 
// The end: a spotlight, the trophy rises, confetti and a fireworks loop for
// the winner; the other team is shown with respect ("أحسنتم"). A tie gets
// both teams side by side.
import confetti from "canvas-confetti";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { asset } from "@/lib/asset";
import type { Team } from "@/lib/types";
import { CountUp, Shield, teamName, teamOf, useTimeline, type SceneProps, type StageInfo } from "./shared";

export function WinnerCelebration({ info, scoreA, scoreB, quiet = false, onCue, onComplete }: SceneProps & { info: StageInfo; scoreA: number; scoreB: number; quiet?: boolean }) {
  const reduce = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const winnerTeam: Team | null = scoreA === scoreB ? null : scoreA > scoreB ? "A" : "B";
  const winner = winnerTeam && teamOf(info, winnerTeam);
  const loser = winnerTeam && teamOf(info, winnerTeam === "A" ? "B" : "A");

  useTimeline([
    [0, () => onCue?.("drumroll")],
    [1700, () => onCue?.("crowd-cheer")],
    [4000, () => onComplete?.()],
  ]);

  // confetti, then fireworks every so often while the scene is up
  useEffect(() => {
    if (quiet || reduce || !canvas.current) return;
    const fire = confetti.create(canvas.current, { resize: true, useWorker: false });
    const colors = ["#f5b700", "#ffd54a", "#ffffff", winner?.color ?? info.teamA.color, loser?.color ?? info.teamB.color];
    const timers: ReturnType<typeof setTimeout>[] = [];
    let loop: ReturnType<typeof setInterval> | undefined;
    timers.push(
      setTimeout(() => {
        void fire({ particleCount: 160, spread: 100, startVelocity: 55, origin: { y: 0.7 }, colors });
        void fire({ particleCount: 80, angle: 60, spread: 70, origin: { x: 0, y: 0.8 }, colors });
        void fire({ particleCount: 80, angle: 120, spread: 70, origin: { x: 1, y: 0.8 }, colors });
        loop = setInterval(() => {
          const x = 0.15 + Math.random() * 0.7;
          void fire({ particleCount: 70, spread: 360, startVelocity: 28, ticks: 70, gravity: 0.6, origin: { x, y: 0.15 + Math.random() * 0.3 }, colors, scalar: 0.9 });
        }, 1300);
      }, 1700),
    );
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(loop);
      fire.reset();
    };
  }, [quiet, reduce, winner, loser, info]);

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-[1.4cqw] text-center">
      {/* spotlight */}
      <motion.div
        className="pointer-events-none absolute -top-[10cqw] left-1/2 h-[70cqw] w-[60cqw] -translate-x-1/2"
        style={{ background: "radial-gradient(ellipse 50% 60% at 50% 30%, rgb(255 236 170 / .35), transparent 70%)" }}
        initial={{ opacity: 0, scaleY: 0.3 }}
        animate={{ opacity: 1, scaleY: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
      <canvas ref={canvas} className="pointer-events-none absolute -inset-[3cqw] h-[calc(100%+6cqw)] w-[calc(100%+6cqw)]" />
      {winner ? (
        <>
          <motion.p className="relative text-[2.2cqw] text-white/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
            الفائز
          </motion.p>
          <div className="relative flex items-end gap-[2cqw]">
            <motion.img
              src={asset("/assets/img/trophy.webp")}
              alt="كأس الفائز"
              className="w-[11cqw] drop-shadow-[0_0_3cqw_rgba(245,183,0,.6)]"
              initial={reduce ? { opacity: 0 } : { y: "30cqw", opacity: 0, scale: 0.6 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 70, damping: 12, delay: 0.6 }}
            />
            <motion.div initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 14, delay: 1.5 }}>
              <Shield section={winner} gradeName={info.gradeName} className="w-[16cqw] drop-shadow-[0_0_4cqw_rgba(245,183,0,.6)]" />
            </motion.div>
          </div>
          <motion.h1 className="relative font-display text-[7cqw] leading-none gold-text" initial={{ opacity: 0, y: "2cqw" }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.7 }}>
            {teamName(winner)}
          </motion.h1>
          <motion.p className="relative font-display text-[3cqw] tabular-nums" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 }}>
            <CountUp value={Math.max(scoreA, scoreB)} delay={1.9} /> - {Math.min(scoreA, scoreB)}
          </motion.p>
          {loser && (
            <motion.div className="relative mt-[0.6cqw] flex items-center gap-[1cqw] rounded-full bg-white/[.06] px-[1.6cqw] py-[0.6cqw]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.6 }}>
              <Shield section={loser} gradeName={info.gradeName} className="w-[4cqw]" />
              <span className="text-[1.8cqw]">
                {teamName(loser)}: <span className="font-bold text-gold">أحسنتم</span>، منافسة رائعة
              </span>
            </motion.div>
          )}
        </>
      ) : (
        <>
          <motion.h1 className="relative font-display text-[7cqw] gold-text" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", delay: 0.6 }}>
            تعادل!
          </motion.h1>
          <div className="relative flex items-center gap-[6cqw]">
            {(["A", "B"] as Team[]).map((t, i) => (
              <motion.div key={t} className="flex flex-col items-center gap-[1cqw]" initial={{ y: "10cqw", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1 + i * 0.2 }}>
                <Shield section={teamOf(info, t)} gradeName={info.gradeName} className="w-[14cqw]" />
                <p className="text-[2.2cqw] font-bold">{teamName(teamOf(info, t))}</p>
                <p className="font-display text-[5cqw] leading-none" style={{ color: teamOf(info, t).color }}>
                  {t === "A" ? scoreA : scoreB}
                </p>
              </motion.div>
            ))}
          </div>
        </>
      )}
      <motion.p className="relative text-[1.8cqw] text-white/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3 }}>
        مبروك للجميع على المنافسة الجميلة
      </motion.p>
    </div>
  );
}
