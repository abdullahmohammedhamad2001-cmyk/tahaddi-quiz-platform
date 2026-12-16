"use client";
/* eslint-disable @next/next/no-img-element */
// What the projector shows. Sizes use container units (cqw) so the same stage
// fills the projector window and fits the small preview on the host screen.
import type { CSSProperties, ReactNode } from "react";
import { SectionLogo } from "@/components/section-logo";
import { CATEGORY_LABELS, LIFELINE_LABELS, OPTION_LETTERS, QUESTION_TYPE_LABELS } from "@/lib/constants";
import { parseLive, remainingMs, type LiveState } from "@/lib/competition/engine";
import type { LiveRow } from "@/lib/competition/live";
import { useTicker } from "@/lib/competition/use-live";
import { asset } from "@/lib/asset";
import { fileUrl } from "@/lib/files";
import type { Section, Team } from "@/lib/types";

export type StageInfo = {
  name: string;
  schoolName: string;
  schoolLogoUrl: string | null;
  gradeName: string;
  teamA: Section;
  teamB: Section;
};

const teamOf = (info: StageInfo, t: Team) => (t === "A" ? info.teamA : info.teamB);
const teamName = (s: Section) => `شعبة ${s.letter}`;

function Shield({ section, gradeName, className = "" }: { section: Section; gradeName: string; className?: string }) {
  return (
    <div className={className}>
      <SectionLogo section={section} gradeName={gradeName} />
    </div>
  );
}

function ScoreBar({ info, row, live }: { info: StageInfo; row: LiveRow; live: LiveState | null }) {
  const side = (t: Team) => {
    const s = teamOf(info, t);
    const active = live?.answering === t;
    return (
      <div
        className={`flex items-center gap-[1cqw] rounded-[1cqw] border px-[1.2cqw] py-[0.6cqw] transition ${active ? "scale-105 border-gold bg-gold/15" : "border-white/10 bg-white/5"}`}
        style={{ boxShadow: active ? `0 0 3cqw -0.5cqw ${s.color}` : undefined }}
      >
        <Shield section={s} gradeName={info.gradeName} className="w-[3.4cqw]" />
        <span className="text-[1.6cqw] font-bold">{teamName(s)}</span>
        <span className="font-display text-[3cqw] leading-none tabular-nums" style={{ color: s.color }}>
          {t === "A" ? row.scoreA : row.scoreB}
        </span>
      </div>
    );
  };
  return (
    <div className="flex items-center justify-between gap-[2cqw]">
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

function TimerRing({ live, now }: { live: LiveState; now: number }) {
  const t = live.timer;
  if (!t) return null;
  const left = remainingMs(t, now);
  const frac = t.durationMs ? left / t.durationMs : 0;
  const secs = Math.ceil(left / 1000);
  const r = 44;
  const c = 2 * Math.PI * r;
  const color = frac > 0.5 ? "var(--color-gold)" : frac > 0.2 ? "#ff9800" : "#e53935";
  return (
    <div className="relative w-[9cqw] shrink-0">
      <svg viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="rgb(11 16 38 / .7)" stroke="rgb(255 255 255 / .12)" strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-[3.6cqw] tabular-nums" style={{ color }}>
        {secs}
      </span>
    </div>
  );
}

function QuestionScene({ info, live, now, revealed }: { info: StageInfo; live: LiveState; now: number; revealed: boolean }) {
  const q = live.question;
  if (!q) return null;
  const label = q.type === "general" && q.category ? CATEGORY_LABELS[q.category] : q.subject || QUESTION_TYPE_LABELS[q.type];
  const res = live.lastResult;
  return (
    <div className="flex flex-1 flex-col gap-[1.6cqw]">
      <div className="flex items-start gap-[2cqw]">
        <div className="flex-1">
          <div className="mb-[0.8cqw] flex flex-wrap gap-[0.6cqw] text-[1.1cqw]">
            <span className="rounded-full bg-white/10 px-[1cqw] py-[0.2cqw]">{label}</span>
            <span className="rounded-full bg-gold/15 px-[1cqw] py-[0.2cqw] text-gold">{q.points * (live.challenge ? 2 : 1)} نقطة</span>
            {live.challenge && <span className="rounded-full bg-red-500/20 px-[1cqw] py-[0.2cqw] font-bold text-red-300">سؤال التحدي × 2</span>}
            {live.tieBreaker && <span className="rounded-full bg-red-500/20 px-[1cqw] py-[0.2cqw] font-bold text-red-300">أول إجابة صحيحة تحسم</span>}
          </div>
          <p className="text-[2.8cqw] font-bold leading-snug">{q.text}</p>
        </div>
        {!revealed && <TimerRing live={live} now={now} />}
      </div>
      {q.mediaFileId && (
        <img src={fileUrl("question-media", q.mediaFileId)} alt="" className="mx-auto max-h-[18cqw] rounded-[1cqw] object-contain" />
      )}
      <div className="grid grid-cols-2 gap-[1.2cqw]">
        {q.options.map((opt, i) => {
          const hidden = live.hidden.includes(i);
          const correct = revealed && live.correctIndex === i;
          const dim = revealed && !correct;
          return (
            <div
              key={i}
              className={`flex items-center gap-[1cqw] rounded-[1.2cqw] border px-[1.4cqw] py-[1.1cqw] text-[2cqw] font-bold transition duration-500 ${
                correct ? "scale-[1.03] border-emerald-400 bg-emerald-500/25" : "border-white/15 bg-white/[.06]"
              } ${hidden ? "opacity-15" : dim ? "opacity-45" : ""}`}
            >
              <span className={`flex h-[3.4cqw] w-[3.4cqw] shrink-0 items-center justify-center rounded-full font-display text-[1.8cqw] ${correct ? "bg-emerald-400 text-navy" : "bg-gold text-navy"}`}>
                {OPTION_LETTERS[i]}
              </span>
              <span className={hidden ? "line-through" : ""}>{opt}</span>
            </div>
          );
        })}
      </div>
      <div className="min-h-[4cqw] text-center text-[2cqw] font-bold">
        {!revealed && live.answering && (
          <span className="animate-pulse" style={{ color: teamOf(info, live.answering).color }}>
            {teamName(teamOf(info, live.answering))} تجيب الآن…
          </span>
        )}
        {!revealed && !live.answering && res && !res.correct && res.team && (
          <span className="text-red-300">إجابة {teamName(teamOf(info, res.team))} خاطئة. الفرصة للفريق الآخر!</span>
        )}
        {!revealed && !live.answering && !res && live.timer && remainingMs(live.timer, now) === 0 && <span className="text-red-300">انتهى الوقت</span>}
        {revealed && res?.correct && res.team && (
          <span className="text-emerald-300">
            إجابة صحيحة! +{res.points} لـ{teamName(teamOf(info, res.team))}
          </span>
        )}
        {revealed && (!res || !res.correct) && <span className="text-white/70">الإجابة الصحيحة: {live.correctIndex !== null ? OPTION_LETTERS[live.correctIndex] : ""}</span>}
      </div>
      {live.lastLifeline && now - live.lastLifeline.at < 4000 && (
        <div className="pointer-events-none absolute inset-x-0 top-[40%] text-center">
          <span className="rise inline-block rounded-[1cqw] bg-gold px-[2cqw] py-[1cqw] font-display text-[3cqw] text-navy shadow-2xl">
            {LIFELINE_LABELS[live.lastLifeline.kind]}: {teamName(teamOf(info, live.lastLifeline.team))}
          </span>
        </div>
      )}
    </div>
  );
}

function Center({ children }: { children: ReactNode }) {
  return <div className="rise flex flex-1 flex-col items-center justify-center gap-[2cqw] text-center">{children}</div>;
}

function Versus({ info, row, showScores }: { info: StageInfo; row: LiveRow; showScores?: boolean }) {
  const lead = row.scoreA === row.scoreB ? null : row.scoreA > row.scoreB ? "A" : "B";
  const side = (t: Team) => {
    const s = teamOf(info, t);
    return (
      <div className={`flex flex-col items-center gap-[1cqw] transition ${showScores && lead === t ? "scale-110" : ""}`}>
        <Shield section={s} gradeName={info.gradeName} className="w-[16cqw] drop-shadow-2xl" />
        <p className="text-[2.4cqw] font-bold">{teamName(s)}</p>
        {showScores && (
          <p className="font-display text-[6cqw] leading-none tabular-nums" style={{ color: s.color }}>
            {t === "A" ? row.scoreA : row.scoreB}
          </p>
        )}
      </div>
    );
  };
  return (
    <div className="flex items-center justify-center gap-[6cqw]">
      {side("A")}
      <span className="font-display text-[6cqw] gold-text">VS</span>
      {side("B")}
    </div>
  );
}

export function Stage({ info, row, serverNow, className = "" }: { info: StageInfo; row: LiveRow; serverNow: () => number; className?: string }) {
  const live = parseLive(row.liveState);
  const now = serverNow();
  const running = !!live?.timer?.running && row.status === "live";
  useTicker(running || (!!live?.lastLifeline && now - live.lastLifeline.at < 4500), 200);
  const style = { "--team-a": info.teamA.color, "--team-b": info.teamB.color, containerType: "inline-size" } as CSSProperties;

  let body: ReactNode;
  if (row.status === "draft" || row.phase === "intro") {
    body = (
      <Center>
        {info.schoolLogoUrl ? (
          <img src={info.schoolLogoUrl} alt="" className="h-[8cqw] w-[8cqw] rounded-[1.5cqw] object-cover" />
        ) : (
          <img src={asset("/assets/img/logo.png")} alt="" className="h-[8cqw] w-[8cqw] rounded-[1.5cqw]" />
        )}
        <p className="text-[1.8cqw] text-white/70">{info.schoolName}</p>
        <h1 className="font-display text-[5.5cqw] leading-tight gold-text">{info.name}</h1>
        <Versus info={info} row={row} />
        <p className="text-[1.6cqw] text-white/60">{info.gradeName}{row.status === "draft" ? " · استعدوا، ستبدأ المسابقة قريباً" : ""}</p>
      </Center>
    );
  } else if (row.phase === "round_title" && live) {
    body = (
      <Center>
        <p className="text-[2cqw] text-white/60">{live.tieBreaker ? "تعادل!" : `من ${live.rounds} جولات`}</p>
        <h1 className="font-display text-[10cqw] leading-none gold-text">{live.tieBreaker ? "سؤال الحسم" : `الجولة ${live.round}`}</h1>
        <p className="text-[2cqw] text-white/70">
          {live.tieBreaker ? "أول فريق يجيب إجابة صحيحة يفوز" : `${teamName(info.teamA)} ${row.scoreA} · ${row.scoreB} ${teamName(info.teamB)}`}
        </p>
      </Center>
    );
  } else if ((row.phase === "question" || row.phase === "reveal") && live) {
    body = <QuestionScene info={info} live={live} now={now} revealed={row.phase === "reveal"} />;
  } else if (row.phase === "leaderboard" && live) {
    body = (
      <Center>
        <h1 className="font-display text-[5cqw] gold-text">
          {live.tieBreaker ? "بعد سؤال الحسم" : live.round >= live.rounds ? "النتيجة النهائية" : `نهاية الجولة ${live.round}`}
        </h1>
        <Versus info={info} row={row} showScores />
      </Center>
    );
  } else {
    const winner = row.scoreA === row.scoreB ? null : row.scoreA > row.scoreB ? info.teamA : info.teamB;
    body = (
      <Center>
        {winner ? (
          <>
            <p className="text-[2.4cqw] text-white/70">الفائز</p>
            <Shield section={winner} gradeName={info.gradeName} className="w-[18cqw] drop-shadow-[0_0_4cqw_rgba(245,183,0,.6)]" />
            <h1 className="font-display text-[7cqw] leading-none gold-text">{teamName(winner)}</h1>
            <p className="font-display text-[3cqw] tabular-nums">
              {Math.max(row.scoreA, row.scoreB)} - {Math.min(row.scoreA, row.scoreB)}
            </p>
          </>
        ) : (
          <>
            <h1 className="font-display text-[7cqw] gold-text">تعادل!</h1>
            <Versus info={info} row={row} showScores />
          </>
        )}
        <p className="text-[1.8cqw] text-white/60">مبروك للجميع على المنافسة الجميلة</p>
      </Center>
    );
  }

  return (
    <div
      dir="rtl"
      style={style}
      className={`relative flex aspect-video w-full flex-col overflow-hidden bg-navy bg-cover bg-center p-[2.5cqw] text-white ${className}`}
    >
      <div className="absolute inset-0 bg-cover bg-center opacity-35" style={{ backgroundImage: `url(${asset("/assets/img/display-bg.jpg")})` }} />
      <div className="absolute inset-0 bg-gradient-to-b from-navy/40 via-navy/70 to-navy" />
      <div className="relative flex flex-1 flex-col gap-[2cqw]">
        {row.status !== "draft" && row.phase !== "intro" && row.phase !== "winner" && <ScoreBar info={info} row={row} live={live} />}
        {body}
      </div>
      {row.status === "paused" && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy/80 backdrop-blur">
          <p className="font-display text-[6cqw] gold-text">توقف مؤقت</p>
        </div>
      )}
    </div>
  );
}
