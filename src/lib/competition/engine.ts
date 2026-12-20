// The live competition as a pure state machine. The host's server action runs
// it and saves the result in the competition row; the display only reads that
// row. Nothing here touches Appwrite, so the demo runs the same rules.
import { CHALLENGE_MULTIPLIER, DEFAULT_POINTS, EXTRA_TIME_SECONDS, HOST_EXTRA_SECONDS, TURN_SECONDS } from "../constants";
import type { Category, CompetitionPhase, CompetitionSettings, CompetitionStatus, Difficulty, LifelineKind, Question, QuestionType, Team } from "../types";

/** A question as the display may see it: no correct answer. */
export type LiveQuestion = {
  id: string;
  text: string;
  options: string[];
  mediaFileId: string | null;
  type: QuestionType;
  category: Category | null;
  subject: string | null;
  difficulty: Difficulty | null;
  points: number;
  seconds: number;
};

export type Timer = {
  durationMs: number;
  /** what was left at `at` */
  remainingMs: number;
  running: boolean;
  /** server time (ms) when remainingMs was measured */
  at: number;
};

export type LiveState = {
  v: number;
  rounds: number;
  /** 1-based; rounds + 1 while the tie-breaker runs */
  round: number;
  /** index into the ordered questions, -1 before the first */
  index: number;
  /** 1-based position inside the round, and the round's size */
  inRound: number;
  roundSize: number;
  total: number;
  question: LiveQuestion | null;
  /** set only once the answer is revealed */
  correctIndex: number | null;
  timer: Timer | null;
  answering: Team | null;
  /** teams that already answered this question wrong */
  attempts: Team[];
  hidden: number[];
  /** timeout: the team's time ran out and the host ended their turn */
  lastResult: { team: Team | null; correct: boolean; points: number; timeout?: boolean } | null;
  used: Record<Team, Record<LifelineKind, number>>;
  /** lifelines used on the current question, by team */
  usedNow: Partial<Record<Team, LifelineKind[]>>;
  lastLifeline: { team: Team; kind: LifelineKind; at: number } | null;
  challenge: boolean;
  tieBreaker: boolean;
  tieBreakerDone: boolean;
  /** the timer was running when the host paused */
  pausedRunning: boolean;
};

/** The competition row's moving parts. */
export type Game = {
  status: CompetitionStatus;
  phase: CompetitionPhase;
  currentRound: number;
  currentQuestionIndex: number;
  scoreA: number;
  scoreB: number;
  live: LiveState;
};

type Snapshot = Omit<Game, "live"> & { live: Omit<LiveState, "question">; events: string[] };
export type Stored = { live: LiveState; undo: Snapshot[] };

export type FullQuestion = Pick<Question, "$id" | "text" | "options" | "correctIndex" | "mediaFileId" | "type" | "category" | "difficulty" | "timeLimit" | "points"> & {
  subject?: string | null;
  round: number;
};

export type NewEvent = {
  id: string;
  questionId: string;
  team: Team;
  isCorrect: boolean;
  points: number;
  responseTimeMs: number;
  lifelineUsed: string | null;
};

export type Command =
  | { type: "start" }
  | { type: "next" }
  | { type: "team"; team: Team }
  | { type: "judge"; correct: boolean }
  /** more time for the team that is answering */
  | { type: "extend" }
  /** the answering team's time is over: the other team gets its turn, or nobody answered */
  | { type: "timeout" }
  | { type: "lifeline"; kind: LifelineKind; team: Team }
  | { type: "pause" }
  | { type: "undo" }
  | { type: "finish" };

export type Ctx = {
  settings: CompetitionSettings;
  /** competition questions in play order; the reserve (round = rounds + 1) last */
  questions: FullQuestion[];
  now: number;
  newId: () => string;
  random?: () => number;
};

export type Result =
  | { ok: true; game: Game; undo: Snapshot[]; events: NewEvent[]; removeEvents: string[]; finished: boolean }
  | { ok: false; error: string };

const UNDO_LIMIT = 5;
const other = (t: Team): Team => (t === "A" ? "B" : "A");

export function initialLive(settings: CompetitionSettings, questions: FullQuestion[]): LiveState {
  const total = questions.filter((q) => q.round <= settings.rounds).length;
  return {
    v: 0,
    rounds: settings.rounds,
    round: 0,
    index: -1,
    inRound: 0,
    roundSize: 0,
    total,
    question: null,
    correctIndex: null,
    timer: null,
    answering: null,
    attempts: [],
    hidden: [],
    lastResult: null,
    used: { A: { fiftyFifty: 0, extraTime: 0 }, B: { fiftyFifty: 0, extraTime: 0 } },
    usedNow: {},
    lastLifeline: null,
    challenge: false,
    tieBreaker: false,
    tieBreakerDone: false,
    pausedRunning: false,
  };
}

export function parseStored(json: string | null | undefined, settings: CompetitionSettings, questions: FullQuestion[]): Stored {
  try {
    const s = JSON.parse(json || "null") as Stored | null;
    if (s?.live) return { live: s.live, undo: s.undo ?? [] };
  } catch {
    /* fall through */
  }
  return { live: initialLive(settings, questions), undo: [] };
}

/** Only the live part: what the display reads. */
export function parseLive(json: string | null | undefined): LiveState | null {
  try {
    return (JSON.parse(json || "null") as Stored | null)?.live ?? null;
  } catch {
    return null;
  }
}

export const pointsOf = (q: Pick<FullQuestion, "points">, s: CompetitionSettings) => s.points ?? q.points ?? DEFAULT_POINTS;
/** Seconds each team gets to answer once the host picks it (the wizard's time, or 60). */
export const secondsOf = (_q: Pick<FullQuestion, "timeLimit">, s: CompetitionSettings) => s.timer ?? TURN_SECONDS;

export function toLiveQuestion(q: FullQuestion, s: CompetitionSettings): LiveQuestion {
  return {
    id: q.$id,
    text: q.text,
    options: [...q.options],
    mediaFileId: q.mediaFileId,
    type: q.type,
    category: q.category,
    subject: q.subject ?? null,
    difficulty: q.difficulty,
    points: pointsOf(q, s),
    seconds: secondsOf(q, s),
  };
}

/** Time left on the timer at `now` (server clock). */
export function remainingMs(t: Timer | null, now: number) {
  if (!t) return 0;
  return Math.max(0, t.running ? t.remainingMs - (now - t.at) : t.remainingMs);
}

const freeze = (t: Timer | null, now: number): Timer | null => (t ? { ...t, remainingMs: remainingMs(t, now), running: false, at: now } : t);
const resume = (t: Timer | null, now: number): Timer | null => (t ? { ...t, running: true, at: now } : t);

/** Round sizes and where each round starts in the ordered list. */
function layout(ctx: Ctx) {
  const play = ctx.questions.filter((q) => q.round <= ctx.settings.rounds);
  const reserve = ctx.questions.find((q) => q.round > ctx.settings.rounds) ?? null;
  return { play, reserve };
}

function showQuestion(g: Game, ctx: Ctx, index: number, tieBreaker: boolean): Game {
  const { play, reserve } = layout(ctx);
  const q = tieBreaker ? reserve! : play[index];
  const inRoundList = play.filter((x) => x.round === q.round);
  const last = play[play.length - 1];
  const seconds = secondsOf(q, ctx.settings);
  return {
    ...g,
    phase: "question",
    currentQuestionIndex: tieBreaker ? play.length : index,
    live: {
      ...g.live,
      index: tieBreaker ? play.length : index,
      inRound: tieBreaker ? 1 : inRoundList.findIndex((x) => x.$id === q.$id) + 1,
      roundSize: tieBreaker ? 1 : inRoundList.length,
      question: toLiveQuestion(q, ctx.settings),
      correctIndex: null,
      // the clock waits, full, until the host picks the team that answers
      timer: { durationMs: seconds * 1000, remainingMs: seconds * 1000, running: false, at: ctx.now },
      answering: null,
      attempts: [],
      hidden: [],
      lastResult: null,
      usedNow: {},
      lastLifeline: null,
      challenge: !tieBreaker && ctx.settings.challenge && q.$id === last.$id && play.length > 1,
    },
  };
}

/** A fresh turn: the team answers and its own clock starts from the full time. */
function turnOf(g: Game, ctx: Ctx, team: Team): LiveState {
  const q = currentFull(g, ctx);
  const ms = (q ? secondsOf(q, ctx.settings) : TURN_SECONDS) * 1000;
  return { ...g.live, answering: team, timer: { durationMs: ms, remainingMs: ms, running: true, at: ctx.now } };
}

/** After a team failed (wrong or out of time): the other team's turn, or the answer if both failed. */
function afterMiss(g: Game, ctx: Ctx, team: Team, pass: boolean): Game {
  const attempts = g.live.attempts.includes(team) ? g.live.attempts : [...g.live.attempts, team];
  const next: Game = { ...g, live: { ...g.live, attempts, answering: null } };
  const rival = other(team);
  if (pass && !attempts.includes(rival)) return { ...next, live: turnOf(next, ctx, rival) };
  return reveal(next, ctx);
}

function currentFull(g: Game, ctx: Ctx): FullQuestion | null {
  const { play, reserve } = layout(ctx);
  return g.live.tieBreaker ? reserve : (play[g.live.index] ?? null);
}

function reveal(g: Game, ctx: Ctx): Game {
  const q = currentFull(g, ctx);
  return { ...g, phase: "reveal", live: { ...g.live, correctIndex: q ? q.correctIndex : null, answering: null, timer: freeze(g.live.timer, ctx.now) } };
}

function finish(g: Game, ctx: Ctx): Game {
  return { ...g, phase: "winner", status: "finished", live: { ...g.live, timer: freeze(g.live.timer, ctx.now), answering: null } };
}

function step(g: Game, cmd: Exclude<Command, { type: "undo" }>, ctx: Ctx): { game: Game; events: NewEvent[] } | string {
  const live = g.live;
  const { play, reserve } = layout(ctx);
  if (g.status === "finished") return "انتهت المسابقة";
  if (cmd.type === "start") {
    if (g.status !== "draft") return "المسابقة بدأت من قبل";
    return { game: { ...g, status: "live", phase: "intro" }, events: [] };
  }
  if (g.status === "draft") return "ابدأ المسابقة أولاً";
  if (cmd.type === "pause") {
    if (g.status === "paused") {
      return { game: { ...g, status: "live", live: { ...live, timer: live.pausedRunning ? resume(live.timer, ctx.now) : live.timer, pausedRunning: false } }, events: [] };
    }
    return { game: { ...g, status: "paused", live: { ...live, pausedRunning: !!live.timer?.running, timer: freeze(live.timer, ctx.now) } }, events: [] };
  }
  if (g.status === "paused") return "المسابقة متوقفة مؤقتاً، اضغط P للمتابعة";
  if (cmd.type === "finish") return { game: finish(g, ctx), events: [] };

  switch (cmd.type) {
    case "next": {
      switch (g.phase) {
        case "intro":
          return { game: { ...g, phase: "round_title", currentRound: 1, live: { ...live, round: 1 } }, events: [] };
        case "round_title": {
          if (live.tieBreaker) return { game: showQuestion(g, ctx, play.length, true), events: [] };
          const first = play.findIndex((q) => q.round === live.round);
          if (first < 0) return { game: finish(g, ctx), events: [] };
          return { game: showQuestion(g, ctx, first, false), events: [] };
        }
        case "question":
          return { game: reveal(g, ctx), events: [] };
        case "reveal": {
          if (live.tieBreaker) return { game: { ...g, phase: "leaderboard", live: { ...live, tieBreakerDone: true } }, events: [] };
          const nextQ = play[live.index + 1];
          if (nextQ && nextQ.round === live.round) return { game: showQuestion(g, ctx, live.index + 1, false), events: [] };
          return { game: { ...g, phase: "leaderboard" }, events: [] };
        }
        case "leaderboard": {
          if (!live.tieBreaker && live.round < live.rounds) {
            const r = live.round + 1;
            return { game: { ...g, phase: "round_title", currentRound: r, live: { ...live, round: r, question: null, correctIndex: null, timer: null, lastResult: null, challenge: false } }, events: [] };
          }
          if (g.scoreA === g.scoreB && reserve && !live.tieBreaker) {
            const r = live.rounds + 1;
            return {
              game: { ...g, phase: "round_title", currentRound: r, live: { ...live, round: r, tieBreaker: true, question: null, correctIndex: null, timer: null, lastResult: null, challenge: false } },
              events: [],
            };
          }
          return { game: finish(g, ctx), events: [] };
        }
        case "winner":
          return "انتهت المسابقة";
      }
      break;
    }
    case "team": {
      if (g.phase !== "question") return "اختيار الفريق يكون أثناء السؤال";
      if (live.answering) return `الفريق ${live.answering === "A" ? "الأول" : "الثاني"} يجيب الآن`;
      if (live.attempts.includes(cmd.team)) return "هذا الفريق أجاب على هذا السؤال";
      return { game: { ...g, live: turnOf(g, ctx, cmd.team) }, events: [] };
    }
    case "judge": {
      if (g.phase !== "question" || !live.answering) return "اختر الفريق الذي أجاب أولاً (1 أو 2)";
      const q = currentFull(g, ctx)!;
      const team = live.answering;
      const base = pointsOf(q, ctx.settings);
      const points = cmd.correct ? base * (live.challenge ? CHALLENGE_MULTIPLIER : 1) : 0;
      const timer = live.timer!;
      const event: NewEvent = {
        id: ctx.newId(),
        questionId: q.$id,
        team,
        isCorrect: cmd.correct,
        points,
        responseTimeMs: Math.max(0, Math.round(timer.durationMs - remainingMs(timer, ctx.now))),
        lifelineUsed: live.usedNow[team]?.join(",").slice(0, 32) || null,
      };
      const scored: Game = {
        ...g,
        scoreA: g.scoreA + (team === "A" ? points : 0),
        scoreB: g.scoreB + (team === "B" ? points : 0),
        live: { ...live, lastResult: { team, correct: cmd.correct, points } },
      };
      if (cmd.correct) return { game: reveal(scored, ctx), events: [event] };
      // wrong: the other team gets its own full turn (if the steal option is on)
      return { game: afterMiss(scored, ctx, team, ctx.settings.allowSteal), events: [event] };
    }
    case "extend": {
      if (g.phase !== "question" || !live.answering || !live.timer) return "الوقت الإضافي يكون أثناء إجابة فريق";
      const t = live.timer;
      const add = HOST_EXTRA_SECONDS * 1000;
      const left = remainingMs(t, ctx.now);
      return { game: { ...g, live: { ...live, timer: { durationMs: Math.max(t.durationMs, left + add), remainingMs: left + add, running: true, at: ctx.now } } }, events: [] };
    }
    case "timeout": {
      if (g.phase !== "question" || !live.answering) return "لا يوجد فريق يجيب الآن";
      const team = live.answering;
      // no answer: nothing is recorded for the team, and the question passes on
      const missed: Game = { ...g, live: { ...live, lastResult: { team, correct: false, points: 0, timeout: true } } };
      return { game: afterMiss(missed, ctx, team, true), events: [] };
    }
    case "lifeline": {
      if (g.phase !== "question") return "وسائل المساعدة تُستخدم أثناء السؤال";
      const limit = ctx.settings.lifelines[cmd.kind];
      if (live.used[cmd.team][cmd.kind] >= limit) return "انتهت هذه المساعدة لهذا الفريق";
      if (live.attempts.includes(cmd.team)) return "هذا الفريق أجاب على هذا السؤال";
      if (cmd.kind === "extraTime" && live.answering !== cmd.team) return "الوقت الإضافي يُستخدم أثناء دور الفريق نفسه";
      let next: LiveState = {
        ...live,
        used: { ...live.used, [cmd.team]: { ...live.used[cmd.team], [cmd.kind]: live.used[cmd.team][cmd.kind] + 1 } },
        usedNow: { ...live.usedNow, [cmd.team]: [...(live.usedNow[cmd.team] ?? []), cmd.kind] },
        lastLifeline: { team: cmd.team, kind: cmd.kind, at: ctx.now },
      };
      if (cmd.kind === "fiftyFifty") {
        if (live.hidden.length) return "حُذفت إجابتان من هذا السؤال";
        const q = currentFull(g, ctx)!;
        const random = ctx.random ?? Math.random;
        const wrong = q.options.map((_, i) => i).filter((i) => i !== q.correctIndex);
        const keep = wrong[Math.floor(random() * wrong.length)];
        next = { ...next, hidden: wrong.filter((i) => i !== keep).slice(0, 2) };
      } else {
        const t = live.timer!;
        const add = EXTRA_TIME_SECONDS * 1000;
        next = { ...next, timer: { ...t, remainingMs: remainingMs(t, ctx.now) + add, durationMs: t.durationMs + add, at: ctx.now } };
      }
      return { game: { ...g, live: next }, events: [] };
    }
  }
  return "أمر غير معروف";
}

const snapshot = (g: Game, events: string[]): Snapshot => {
  const { question: _q, ...live } = g.live;
  void _q;
  return { ...g, live, events };
};

/** Runs one host command. `v` is the state version the host saw; stale commands are refused. */
export function apply(g: Game, undo: Snapshot[], cmd: Command, ctx: Ctx, v?: number): Result {
  if (v !== undefined && v !== g.live.v) return { ok: false, error: "الحالة تغيّرت، حدّثنا الشاشة. أعد المحاولة." };
  if (cmd.type === "undo") {
    if (g.status === "finished") return { ok: false, error: "لا يمكن التراجع بعد انتهاء المسابقة" };
    const last = undo[undo.length - 1];
    if (!last) return { ok: false, error: "لا يوجد ما نتراجع عنه" };
    const { events, live, ...rest } = last;
    const { play, reserve } = layout(ctx);
    const q = live.tieBreaker ? reserve : play[live.index];
    const question = q && ["question", "reveal"].includes(rest.phase) ? toLiveQuestion(q, ctx.settings) : null;
    // a running clock restarts from where it stood
    const timer = live.timer?.running ? { ...live.timer, at: ctx.now } : live.timer;
    const game: Game = { ...rest, live: { ...live, question, timer, v: g.live.v + 1 } };
    return { ok: true, game, undo: undo.slice(0, -1), events: [], removeEvents: events, finished: false };
  }
  const out = step(g, cmd, ctx);
  if (typeof out === "string") return { ok: false, error: out };
  const game = { ...out.game, live: { ...out.game.live, v: g.live.v + 1 } };
  const keepHistory = cmd.type !== "pause" && cmd.type !== "start";
  const nextUndo = keepHistory ? [...undo, snapshot(g, out.events.map((e) => e.id))].slice(-UNDO_LIMIT) : undo;
  return { ok: true, game, undo: nextUndo, events: out.events, removeEvents: [], finished: game.status === "finished" && g.status !== "finished" };
}

/** Winner's team, or null for a draw. */
export const winnerTeam = (g: Pick<Game, "scoreA" | "scoreB">): Team | null => (g.scoreA === g.scoreB ? null : g.scoreA > g.scoreB ? "A" : "B");
export { other as otherTeam };
