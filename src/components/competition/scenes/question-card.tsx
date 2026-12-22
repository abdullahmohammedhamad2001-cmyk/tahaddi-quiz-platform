"use client";
/* eslint-disable @next/next/no-img-element */
// The question on the projector: the card flips in, the words appear one by
// one, the four options slide in. The ring waits full until the host picks
// the team that answers, then counts down that team's turn; the last five
// seconds pulse red. Judging and the answer reveal play on the same card.
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useRef, useState } from "react";
import { CATEGORY_LABELS, OPTION_LETTERS, QUESTION_TYPE_LABELS } from "@/lib/constants";
import { remainingMs, type LiveState } from "@/lib/competition/engine";
import { fileUrl } from "@/lib/files";
import { AnswerOption } from "./answer-reveal";
import { LifelineFiftyFifty, LifelineBanner } from "./lifeline-fifty-fifty";
import { teamName, teamOf, type SceneProps, type StageInfo } from "./shared";

export function TimerRing({ live, now }: { live: LiveState; now: number }) {
  const t = live.timer;
  if (!t) return null;
  const left = remainingMs(t, now);
  const frac = t.durationMs ? left / t.durationMs : 0;
  const secs = Math.ceil(left / 1000);
  const hurry = secs <= 5 && secs > 0 && t.running;
  const r = 44;
  const c = 2 * Math.PI * r;
  const color = frac > 0.5 ? "var(--color-gold)" : frac > 0.2 ? "#ff9800" : "#e53935";
  return (
    <motion.div className="relative w-[9cqw] shrink-0" animate={hurry ? { scale: [1, 1.12, 1] } : { scale: 1 }} transition={hurry ? { duration: 0.6, repeat: Infinity } : { duration: 0.2 }}>
      <svg viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="rgb(11 16 38 / .75)" stroke="rgb(255 255 255 / .12)" strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} style={{ transition: "stroke-dashoffset .25s linear, stroke .3s" }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-[3.6cqw] tabular-nums" style={{ color }}>
        {secs}
      </span>
    </motion.div>
  );
}

type Props = SceneProps & { info: StageInfo; live: LiveState; now: number; revealed: boolean };

export function QuestionCard({ info, live, now, revealed, onCue }: Props) {
  const q = live.question!;
  const reduce = useReducedMotion();
  const [card, animateCard] = useAnimate();
  const label = q.type === "general" && q.category ? CATEGORY_LABELS[q.category] : q.subject || QUESTION_TYPE_LABELS[q.type];
  const res = live.lastResult;
  const left = live.timer ? remainingMs(live.timer, now) : null;
  const secs = left === null ? null : Math.ceil(left / 1000);
  const running = !!live.timer?.running;
  const timeUp = left === 0 && !revealed;
  const words = q.text.split(/\s+/);
  const wordDelay = Math.min(0.09, 1.4 / Math.max(words.length, 1));
  const optionsAt = 0.45 + words.length * wordDelay;

  // sound: new question, ticking, hurry, time up
  useEffect(() => onCue?.("question"), [onCue]);
  const lastSec = useRef(secs);
  useEffect(() => {
    const prev = lastSec.current;
    lastSec.current = secs;
    if (secs === null || prev === null || secs === prev || revealed) return;
    if (!running && secs !== 0) return;
    if (secs === 0) onCue?.("time-up");
    else if (secs === 5) onCue?.("hurry");
    else if (secs <= 10 && secs > 5) onCue?.("tick");
  }, [secs, running, revealed, onCue]);

  // time up: shake the card
  useEffect(() => {
    if (!timeUp || reduce || !card.current) return;
    const c = animateCard(card.current, { x: [0, -16, 14, -10, 6, 0] }, { duration: 0.5 });
    return () => c.stop();
  }, [timeUp, reduce, animateCard, card]);

  // a wrong answer: red shake of the options and the wrong sound
  const attempts = live.attempts.length;
  const prevAttempts = useRef(attempts);
  const [wrongFlash, setWrongFlash] = useState(0);
  useEffect(() => {
    const before = prevAttempts.current;
    prevAttempts.current = attempts;
    if (attempts > before && res && !res.correct && !res.timeout) {
      onCue?.("wrong");
       
      setWrongFlash((n) => n + 1);
    }
  }, [attempts, res, onCue]);

  // reveal: right answer sound
  const prevRevealed = useRef(revealed);
  useEffect(() => {
    const was = prevRevealed.current;
    prevRevealed.current = revealed;
    if (revealed && !was && res?.correct) onCue?.("correct");
  }, [revealed, res, onCue]);

  const fifty = live.lastLifeline?.kind === "fiftyFifty" && now - live.lastLifeline.at < 4000 ? live.lastLifeline.at : null;
  const extra = live.lastLifeline?.kind === "extraTime" && now - live.lastLifeline.at < 3000 ? live.lastLifeline : null;

  return (
    <div className="relative flex flex-1 flex-col gap-[1.6cqw]" style={{ perspective: "120cqw" }}>
      <motion.div
        ref={card}
        className="flex flex-col gap-[1.6cqw]"
        initial={reduce ? { opacity: 0 } : { rotateX: -80, opacity: 0, y: "-3cqw" }}
        animate={{ rotateX: 0, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 140, damping: 18 }}
        style={{ transformOrigin: "50% 0%" }}
      >
        <div className="flex items-start gap-[2cqw]">
          <div className="flex-1">
            <div className="mb-[0.8cqw] flex flex-wrap gap-[0.6cqw] text-[1.1cqw]">
              <span className="rounded-full bg-white/10 px-[1cqw] py-[0.2cqw]">{label}</span>
              <span className="rounded-full bg-gold/15 px-[1cqw] py-[0.2cqw] text-gold">{q.points * (live.challenge ? 2 : 1)} نقطة</span>
              {live.challenge && <span className="rounded-full bg-red-500/20 px-[1cqw] py-[0.2cqw] font-bold text-red-300">سؤال التحدي × 2</span>}
              {live.tieBreaker && <span className="rounded-full bg-red-500/20 px-[1cqw] py-[0.2cqw] font-bold text-red-300">أول إجابة صحيحة تحسم</span>}
            </div>
            {/* dir="auto": English/French questions read left to right, Arabic right to left.
                The space sits between the word boxes: inside an inline-block it would be dropped. */}
            <p dir="auto" className="text-[2.8cqw] font-bold leading-snug">
              {words.map((w, i) => (
                <Fragment key={i}>
                  <motion.span className="inline-block" initial={{ opacity: 0, y: "1cqw" }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + i * wordDelay, duration: 0.3 }}>
                    {w}
                  </motion.span>
                  {i < words.length - 1 ? " " : null}
                </Fragment>
              ))}
            </p>
          </div>
          {!revealed && <TimerRing live={live} now={now} />}
        </div>
        {q.mediaFileId && <img src={fileUrl("question-media", q.mediaFileId)} alt="صورة السؤال" className="mx-auto max-h-[18cqw] rounded-[1cqw] object-contain" />}
        <motion.div
          key={wrongFlash}
          className="relative grid grid-cols-2 gap-[1.2cqw]"
          animate={wrongFlash && !reduce ? { x: [0, -12, 10, -6, 0] } : undefined}
          transition={{ duration: 0.45 }}
        >
          {q.options.map((opt, i) => (
            <AnswerOption
              key={i}
              letter={OPTION_LETTERS[i]}
              text={opt}
              index={i}
              enterDelay={optionsAt + i * 0.12}
              hidden={live.hidden.includes(i)}
              shatter={fifty !== null && live.hidden.includes(i)}
              revealed={revealed}
              correct={live.correctIndex === i}
              celebrate={revealed && !!res?.correct}
            />
          ))}
          {wrongFlash > 0 && (
            <motion.div
              className="pointer-events-none absolute -inset-[0.6cqw] rounded-[1.6cqw] border-[0.3cqw] border-red-500 bg-red-600/20"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 1, delay: 0.2 }}
            />
          )}
          {fifty !== null && <LifelineFiftyFifty key={fifty} onCue={onCue} />}
        </motion.div>
      </motion.div>
      <div className="min-h-[4cqw] text-center text-[2cqw] font-bold">
        {!revealed && live.answering && res && !res.correct && res.team && res.team !== live.answering && (
          <span className="me-[1cqw] text-red-300">
            {res.timeout ? `انتهى وقت ${teamName(teamOf(info, res.team))}.` : `إجابة ${teamName(teamOf(info, res.team))} خاطئة.`} الفرصة للفريق الآخر!
          </span>
        )}
        {!revealed && live.answering && !timeUp && (
          <motion.span className="inline-block" animate={{ opacity: [1, 0.55, 1] }} transition={{ duration: 1.2, repeat: Infinity }} style={{ color: teamOf(info, live.answering).color }}>
            {teamName(teamOf(info, live.answering))} تجيب الآن…
          </motion.span>
        )}
        {!revealed && !live.answering && res && !res.correct && res.team && (
          <span className="text-red-300">إجابة {teamName(teamOf(info, res.team))} خاطئة. الفرصة للفريق الآخر!</span>
        )}
        {!revealed && !live.answering && !res && <span className="text-white/60">من يجيب؟</span>}
        {revealed && res && !res.correct && live.attempts.length >= 2 && <span className="me-[1cqw] text-red-300">لم يجب أي فريق إجابة صحيحة.</span>}
        {revealed && res?.correct && res.team && (
          <span className="text-emerald-300">
            إجابة صحيحة! +{res.points} لـ{teamName(teamOf(info, res.team))}
          </span>
        )}
        {revealed && (!res || !res.correct) && <span className="text-white/70">الإجابة الصحيحة: {live.correctIndex !== null ? OPTION_LETTERS[live.correctIndex] : ""}</span>}
      </div>
      {/* last five seconds: red vignette */}
      <AnimatePresence>
        {!revealed && running && secs !== null && secs <= 5 && secs > 0 && (
          <motion.div
            key="vignette"
            className="pointer-events-none absolute -inset-[12cqw]"
            style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgb(220 38 38 / .45) 100%)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.4, 1, 0.4] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, repeat: Infinity }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {timeUp && (
          <motion.div key="stamp" className="pointer-events-none absolute inset-0 flex items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.span
              className="rounded-[1.2cqw] border-[0.5cqw] border-red-500 bg-navy/80 px-[3cqw] py-[1cqw] font-display text-[6cqw] text-red-400 shadow-2xl"
              initial={reduce ? false : { scale: 2.6, rotate: -4 }}
              animate={{ scale: 1, rotate: -10 }}
              transition={{ type: "spring", stiffness: 500, damping: 20 }}
            >
              انتهى الوقت
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>{extra && <LifelineBanner key={extra.at} kind="extraTime" team={teamName(teamOf(info, extra.team))} onCue={onCue} />}</AnimatePresence>
      <AnimatePresence>{fifty !== null && live.lastLifeline && <LifelineBanner key={fifty} kind="fiftyFifty" team={teamName(teamOf(info, live.lastLifeline.team))} />}</AnimatePresence>
    </div>
  );
}
