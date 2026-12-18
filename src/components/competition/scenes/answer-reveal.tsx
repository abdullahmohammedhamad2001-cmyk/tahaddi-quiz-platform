"use client";
// One answer option and how it reveals: the right one glows green (with
// sparkles when a team got it), the others dim. Options removed by 50:50
// break like glass.
import { motion, useReducedMotion } from "motion/react";
import { Shards, Sparks } from "./shared";

type Props = {
  letter: string;
  text: string;
  index: number;
  enterDelay: number;
  hidden: boolean;
  shatter: boolean;
  revealed: boolean;
  correct: boolean;
  celebrate: boolean;
};

export function AnswerOption({ letter, text, index, enterDelay, hidden, shatter, revealed, correct, celebrate }: Props) {
  const reduce = useReducedMotion();
  const isRight = revealed && correct;
  const dim = revealed && !correct;
  const fromSide = index % 2 === 0 ? "6cqw" : "-6cqw"; // RTL: first column is on the right
  return (
    <motion.div
      className="relative"
      initial={reduce ? { opacity: 0 } : { opacity: 0, x: fromSide }}
      animate={{ opacity: hidden ? 0.12 : dim ? 0.4 : 1, x: 0, scale: isRight ? 1.04 : 1 }}
      transition={{ opacity: { duration: 0.4, delay: hidden || dim ? (shatter ? 0.9 : 0) : enterDelay }, x: { type: "spring", stiffness: 220, damping: 22, delay: enterDelay }, scale: { type: "spring", stiffness: 300, damping: 15 } }}
    >
      <div
        className={`flex items-center gap-[1cqw] rounded-[1.2cqw] border px-[1.4cqw] py-[1.1cqw] text-[2cqw] font-bold transition-colors duration-500 ${
          isRight ? "border-emerald-400 bg-emerald-500/25" : "border-white/15 bg-white/[.06]"
        }`}
      >
        <span className={`flex h-[3.4cqw] w-[3.4cqw] shrink-0 items-center justify-center rounded-full font-display text-[1.8cqw] transition-colors duration-500 ${isRight ? "bg-emerald-400 text-navy" : "bg-gold text-navy"}`}>
          {letter}
        </span>
        <span dir="auto" className={hidden ? "line-through" : ""}>{text}</span>
      </div>
      {isRight && (
        <motion.div
          className="pointer-events-none absolute -inset-[0.4cqw] rounded-[1.4cqw]"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.6, 1] }}
          transition={{ duration: 1.2 }}
          style={{ boxShadow: "0 0 3cqw 0.4cqw rgb(52 211 153 / .65)" }}
        />
      )}
      {isRight && celebrate && !reduce && <Sparks color="#a7f3d0" distance={18} count={18} />}
      {shatter && !reduce && <Shards delay={0.85} />}
    </motion.div>
  );
}
