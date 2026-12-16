"use client";
// "+points" flies in an arc from the middle of the stage to the team's score
// box, which then counts up (the count-up lives in the score bar).
import { motion, useReducedMotion } from "motion/react";
import type { Team } from "@/lib/types";
import { useTimeline, type SceneProps } from "./shared";

export function ScoreGain({ points, team, color, onCue, onComplete }: SceneProps & { points: number; team: Team; color: string }) {
  const reduce = useReducedMotion();
  useTimeline([
    [850, () => onCue?.("points")],
    [1300, () => onComplete?.()],
  ]);
  // RTL: team A's box is at the top right, team B's at the top left
  const dx = team === "A" ? 38 : -38;
  return (
    <motion.div
      className="pointer-events-none absolute left-1/2 top-[55%] z-20 -translate-x-1/2 font-display text-[6cqw] leading-none drop-shadow-[0_0_2cqw_rgba(0,0,0,.6)]"
      style={{ color }}
      initial={{ opacity: 0, scale: 0.4, x: 0, y: 0 }}
      animate={
        reduce
          ? { opacity: [0, 1, 0], scale: 1 }
          : { opacity: [0, 1, 1, 0], scale: [0.4, 1.4, 1, 0.4], x: ["0cqw", `${dx * 0.35}cqw`, `${dx * 0.8}cqw`, `${dx}cqw`], y: ["0cqw", "-16cqw", "-26cqw", "-27cqw"] }
      }
      transition={{ duration: 1.05, times: [0, 0.3, 0.75, 1], ease: "easeInOut" }}
    >
      +{points}
    </motion.div>
  );
}
