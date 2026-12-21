"use client";
// What the projector shows. The stage picks the scene for the current phase
// and passes sound cues up through `onCue`; it never plays audio itself.
// Sizes use container units (cqw) so the same stage fills the projector
// window and fits the small preview on the host screen.
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { parseLive, type LiveState } from "@/lib/competition/engine";
import type { LiveRow } from "@/lib/competition/live";
import { useTicker } from "@/lib/competition/use-live";
import { asset } from "@/lib/asset";
import type { Cue } from "@/lib/audio/cues";
import type { Team } from "@/lib/types";
import { CHALLENGE_INTRO_MS, ChallengeIntro } from "./scenes/challenge-intro";
import { Leaderboard } from "./scenes/leaderboard";
import { QuestionCard } from "./scenes/question-card";
import { RoundTitle } from "./scenes/round-title";
import { ScoreGain } from "./scenes/score-gain";
import { CountUp, Shield, teamName, teamOf, type StageInfo } from "./scenes/shared";
import { VersusIntro } from "./scenes/versus-intro";
import { WinnerCelebration } from "./scenes/winner-celebration";

export type { StageInfo };

/**
 * Browsers before Chrome/Edge 105 and Safari 16 have no container units, so
 * the build adds a var(--cqw) copy of every cqw size (scripts/postcss/cqw-fallback.cjs).
 * Here the stage sets --cqw to 1% of its own width, which is what 1cqw means,
 * and its 16:9 height where aspect-ratio is missing too (before Chrome/Edge 88).
 */
function useCqwFallback() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof CSS === "undefined" || CSS.supports("width", "1cqw")) return;
    const noAspect = !CSS.supports("aspect-ratio", "16 / 9");
    const set = () => {
      el.style.setProperty("--cqw", `${el.clientWidth / 100}px`);
      if (noAspect) el.style.height = `${(el.clientWidth * 9) / 16}px`;
    };
    set();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", set);
      return () => window.removeEventListener("resize", set);
    }
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return ref;
}

function ScoreBar({ info, row, live, delayCount }: { info: StageInfo; row: LiveRow; live: LiveState | null; delayCount: boolean }) {
  const side = (t: Team) => {
    const s = teamOf(info, t);
    const active = live?.answering === t;
    return (
      <motion.div
        animate={{ scale: active ? 1.06 : 1 }}
        className={`flex items-center gap-[1cqw] rounded-[1cqw] border px-[1.2cqw] py-[0.6cqw] transition-colors ${active ? "border-gold bg-gold/15" : "border-white/10 bg-white/5"}`}
        style={{ boxShadow: active ? `0 0 3cqw -0.5cqw ${s.color}` : undefined }}
      >
        <Shield section={s} gradeName={info.gradeName} className="w-[3.4cqw]" />
        <span className="text-[1.6cqw] font-bold">{teamName(s)}</span>
        <CountUp value={t === "A" ? row.scoreA : row.scoreB} delay={delayCount ? 0.85 : 0} className="font-display text-[3cqw] leading-none tabular-nums" style={{ color: s.color }} />
      </motion.div>
    );
  };
  return (
    <div className="relative z-10 flex items-center justify-between gap-[2cqw]">
      {side("A")}
      <div className="text-center">
        <p className="font-display text-[1.8cqw] gold-text leading-none">{info.name}</p>
        {live && live.round > 0 && (
          <p className="mt-[0.3cqw] text-[1.1cqw] text-white/60">
            {live.tieBreaker ? "سؤال الحسم" : `الجولة ${live.round} من ${live.rounds}`}
            {live.question && !live.tieBreaker ? ` · السؤال ${live.inRound} من ${live.roundSize}` : ""}
          </p>
        )}
      </div>
      {side("B")}
    </div>
  );
}

/** Shows the challenge intro once, only while the question is fresh (not after a reload mid-question). */
function ChallengeGate({ live, now, onCue }: { live: LiveState; now: number; onCue?: (c: Cue) => void }) {
  const t = live.timer;
  const [show, setShow] = useState(() => !t || (t.remainingMs === t.durationMs && now - t.at < CHALLENGE_INTRO_MS));
  return <AnimatePresence>{show && <ChallengeIntro onCue={onCue} onComplete={() => setShow(false)} />}</AnimatePresence>;
}

type StageProps = {
  info: StageInfo;
  row: LiveRow;
  serverNow: () => number;
  className?: string;
  /** receives sound cues; leave out for a silent stage (the host preview) */
  onCue?: (cue: Cue) => void;
  /** no confetti (the small preview) */
  quiet?: boolean;
};

export function Stage({ info, row, serverNow, className = "", onCue, quiet = false }: StageProps) {
  const live = parseLive(row.liveState);
  const now = serverNow();
  const running = !!live?.timer?.running && row.status === "live";
  useTicker(running || (!!live?.lastLifeline && now - live.lastLifeline.at < 4500), 200);
  const stageRef = useCqwFallback();
  const style = { "--team-a": info.teamA.color, "--team-b": info.teamB.color, containerType: "inline-size" } as CSSProperties;
  const revealed = row.phase === "reveal";
  const gain = revealed && live?.lastResult?.correct && live.lastResult.team ? live.lastResult : null;

  let key: string;
  let body: ReactNode;
  if (row.status === "draft" || row.phase === "intro") {
    const still = row.status === "draft";
    key = still ? "intro-still" : "intro";
    body = <VersusIntro info={info} still={still} subtitle={still ? "استعدوا، ستبدأ المسابقة قريباً" : undefined} onCue={onCue} />;
  } else if (row.phase === "round_title" && live) {
    key = `round-${live.round}-${live.tieBreaker}`;
    body = live.tieBreaker ? (
      <RoundTitle title="سؤال الحسم" kicker="تعادل!" footer="أول فريق يجيب إجابة صحيحة يفوز" voice="tiebreak" onCue={onCue} />
    ) : (
      <RoundTitle title={`الجولة ${live.round}`} kicker={`من ${live.rounds} جولات`} footer={`${teamName(info.teamA)} ${row.scoreA} · ${row.scoreB} ${teamName(info.teamB)}`} onCue={onCue} />
    );
  } else if ((row.phase === "question" || row.phase === "reveal") && live?.question) {
    key = `q-${live.index}-${live.tieBreaker}`;
    body = (
      <>
        <QuestionCard info={info} live={live} now={now} revealed={revealed} onCue={onCue} />
        {live.challenge && !revealed && <ChallengeGate live={live} now={now} onCue={onCue} />}
      </>
    );
  } else if (row.phase === "leaderboard" && live) {
    key = `lb-${live.round}-${live.tieBreaker}`;
    const title = live.tieBreaker ? "بعد سؤال الحسم" : live.round >= live.rounds ? "النتيجة النهائية" : `نهاية الجولة ${live.round}`;
    body = <Leaderboard info={info} title={title} scoreA={row.scoreA} scoreB={row.scoreB} onCue={onCue} />;
  } else {
    key = "winner";
    body = <WinnerCelebration info={info} scoreA={row.scoreA} scoreB={row.scoreB} quiet={quiet} onCue={onCue} />;
  }
  const showBar = row.status !== "draft" && row.phase !== "intro" && row.phase !== "winner" && row.phase !== "leaderboard";

  return (
    <MotionConfig reducedMotion="user">
      <div ref={stageRef} dir="rtl" style={style} className={`relative flex aspect-video w-full flex-col overflow-hidden bg-navy p-[2.5cqw] text-white ${className}`}>
        <div className="absolute inset-0 bg-cover bg-center opacity-45" style={{ backgroundImage: `url(${asset("/assets/img/stage-bg.jpg")})` }} />
        <div className="absolute inset-0 bg-gradient-to-b from-navy/30 via-navy/65 to-navy/95" />
        <div className="relative flex flex-1 flex-col gap-[2cqw]">
          {showBar && <ScoreBar info={info} row={row} live={live} delayCount={!!gain} />}
          <AnimatePresence mode="wait">
            <motion.div key={key} className="relative flex flex-1 flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              {body}
            </motion.div>
          </AnimatePresence>
        </div>
        <AnimatePresence>
          {gain && gain.team && (
            <ScoreGain key={`gain-${live?.index}-${gain.team}`} points={gain.points} team={gain.team} color={teamOf(info, gain.team).color} onCue={onCue} />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {row.status === "paused" && (
            <motion.div key="paused" className="absolute inset-0 z-40 flex items-center justify-center bg-navy/80 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <p className="font-display text-[6cqw] gold-text">توقف مؤقت</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
