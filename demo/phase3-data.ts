// Phase 3 demo tables: competitions, their questions, answer events and section
// totals. The game itself runs through the same engine as the real server.
import type { StageInfo } from "@/components/competition/stage";
import { apply, parseStored, winnerTeam, type Command, type FullQuestion, type Game } from "@/lib/competition/engine";
import { selectQuestions } from "@/lib/competition/select";
import { competitionInputSchema, DEFAULT_INPUT, parseSettings, toSettings } from "@/lib/competition/settings";
import type { Competition, CompetitionEvent, CompetitionQuestion, CompetitionSettings, Grade, Question, SectionStat, Subject } from "@/lib/types";
import { buildPhase2, demoQuestions, demoSubjects } from "./phase2-data";
import { addSeed, getState, newId, row, type DemoState } from "./store";

export const demoCompetitions = (s: DemoState = getState()) => (s.competitions as Competition[] | undefined) ?? [];
export const demoLinks = (s: DemoState = getState()) => (s.competitionQuestions as CompetitionQuestion[] | undefined) ?? [];
export const demoEvents = (s: DemoState = getState()) => (s.competitionEvents as CompetitionEvent[] | undefined) ?? [];
export const demoStats = (s: DemoState = getState()) => (s.sectionStats as SectionStat[] | undefined) ?? [];

/** The competition's questions in play order, like loadCompetitionQuestions. */
export function fullQuestions(competitionId: string, links: CompetitionQuestion[], questions: Question[], subjects: Subject[]): FullQuestion[] {
  const byId = new Map(questions.map((q) => [q.$id, q]));
  return links
    .filter((l) => l.competitionId === competitionId)
    .sort((a, b) => a.order - b.order)
    .flatMap((l) => {
      const q = byId.get(l.questionId);
      if (!q) return [];
      const subject = q.subjectId ? (subjects.find((x) => x.$id === q.subjectId)?.name ?? null) : null;
      return [{ $id: q.$id, text: q.text, options: q.options, correctIndex: q.correctIndex, mediaFileId: q.mediaFileId, type: q.type, category: q.category, difficulty: q.difficulty, timeLimit: q.timeLimit, points: q.points, subject, round: l.round }];
    });
}

export function demoGame(id: string, s: DemoState = getState()) {
  const competition = demoCompetitions(s).find((c) => c.$id === id);
  const settings = competition && parseSettings(competition.settings);
  if (!competition || !settings) return null;
  return { competition, settings, questions: fullQuestions(id, demoLinks(s), demoQuestions(s), demoSubjects(s)) };
}

export function demoStageInfo(c: Competition, s: DemoState = getState()): StageInfo | null {
  const teamA = s.sections.find((x) => x.$id === c.teamASectionId);
  const teamB = s.sections.find((x) => x.$id === c.teamBSectionId);
  const grade = s.grades.find((g) => g.$id === c.gradeId);
  if (!teamA || !teamB || !grade || !s.school) return null;
  return { name: c.name, schoolName: s.school.name, schoolLogoUrl: null, gradeName: grade.name, teamA, teamB };
}

export const toGame = (c: Competition, live: Game["live"]): Game => ({
  status: c.status,
  phase: c.phase,
  currentRound: c.currentRound,
  currentQuestionIndex: c.currentQuestionIndex,
  scoreA: c.scoreA,
  scoreB: c.scoreB,
  live,
});

/** Adds a finished game to both sections' totals. */
export function addToStats(stats: SectionStat[], c: Competition, g: Game) {
  const winner = winnerTeam(g);
  let out = [...stats];
  for (const team of ["A", "B"] as const) {
    const sectionId = team === "A" ? c.teamASectionId : c.teamBSectionId;
    const points = team === "A" ? g.scoreA : g.scoreB;
    const won = winner === team ? 1 : 0;
    const lost = winner && winner !== team ? 1 : 0;
    const cur = out.find((x) => x.sectionId === sectionId);
    out = cur
      ? out.map((x) => (x === cur ? { ...x, totalPoints: x.totalPoints + points, wins: x.wins + won, losses: x.losses + lost, played: x.played + 1 } : x))
      : [...out, row({ sectionId, schoolId: c.schoolId, gradeId: c.gradeId, totalPoints: points, wins: won, losses: lost, played: 1 }) as SectionStat];
  }
  return out;
}

// ---- seed: one draft ready to start and one finished game ----

function seeded(n: number) {
  return () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
}

function seedCompetition(
  id: string,
  name: string,
  grade: Grade,
  a: string,
  b: string,
  settings: CompetitionSettings,
  questions: Question[],
  random: () => number,
) {
  const pool = questions.map((q) => ({ $id: q.$id, type: q.type, subjectId: q.subjectId, chapter: q.chapter, category: q.category, level: q.level, stream: q.stream, difficulty: q.difficulty }));
  const picked = selectQuestions(pool, grade, settings, new Set(), random);
  if (!picked.ok) return null;
  const competition = row(
    {
      schoolId: "demo-school",
      name,
      gradeId: grade.$id,
      teamASectionId: a,
      teamBSectionId: b,
      settings: JSON.stringify(settings),
      status: "draft",
      phase: "intro",
      currentRound: 0,
      currentQuestionIndex: 0,
      hostUserId: "u-admin",
      scoreA: 0,
      scoreB: 0,
      liveState: null,
      winnerSectionId: null,
      startedAt: null,
      finishedAt: null,
    },
    id,
  ) as Competition;
  const links = picked.picks.map((p) => row({ competitionId: id, ...p }) as CompetitionQuestion);
  return { competition, links };
}

/** Plays a whole game with the engine, the way a teacher would on the host screen. */
function playThrough(c: Competition, settings: CompetitionSettings, questions: FullQuestion[]) {
  let game = toGame(c, parseStored(null, settings, questions).live);
  let undo: ReturnType<typeof parseStored>["undo"] = [];
  const events: CompetitionEvent[] = [];
  let now = Date.parse("2026-12-14T09:00:00Z");
  let turn = 0;
  const run = (cmd: Command) => {
    now += cmd.type === "judge" ? 9000 : 2500;
    const r = apply(game, undo, cmd, { settings, questions, now, newId, random: seeded(7) }, game.live.v);
    if (!r.ok) return false;
    game = r.game;
    undo = r.undo;
    for (const e of r.events) {
      events.push(
        row(
          {
            competitionId: c.$id,
            schoolId: c.schoolId,
            questionId: e.questionId,
            sectionId: e.team === "A" ? c.teamASectionId : c.teamBSectionId,
            isCorrect: e.isCorrect,
            points: e.points,
            responseTimeMs: e.responseTimeMs,
            lifelineUsed: e.lifelineUsed,
          },
          e.id,
        ) as CompetitionEvent,
      );
    }
    return true;
  };
  run({ type: "start" });
  for (let guard = 0; guard < 400 && game.status !== "finished"; guard++) {
    if (game.phase === "question" && !game.live.answering) {
      const team = turn++ % 2 === 0 ? "A" : "B";
      run({ type: "team", team });
      // section A answers a little better, so the demo has a winner
      run({ type: "judge", correct: (turn * 7) % (team === "A" ? 4 : 3) !== 0 });
    } else if (game.phase === "question") {
      run({ type: "judge", correct: true });
    } else run({ type: "next" });
  }
  const winner = winnerTeam(game);
  const finished: Competition = {
    ...c,
    status: game.status,
    phase: game.phase,
    currentRound: game.currentRound,
    currentQuestionIndex: Math.max(0, game.currentQuestionIndex),
    scoreA: game.scoreA,
    scoreB: game.scoreB,
    liveState: JSON.stringify({ live: game.live, undo }),
    startedAt: "2026-12-14T09:00:00.000Z",
    finishedAt: new Date(now).toISOString(),
    winnerSectionId: winner === "A" ? c.teamASectionId : winner === "B" ? c.teamBSectionId : null,
    $createdAt: "2026-12-13T18:00:00.000Z",
    $updatedAt: new Date(now).toISOString(),
  };
  return { competition: finished, events, game };
}

addSeed(() => {
  const { subjects, questions } = buildPhase2();
  const grade = row({ schoolId: "demo-school", name: "السادس العلمي", stream: "scientific", level: 6 }, "g2") as Grade;
  const settings = toSettings(competitionInputSchema.parse({ ...DEFAULT_INPUT, name: "مسابقة", gradeId: "g2", teamASectionId: "s21", teamBSectionId: "s22" }));
  const draft = seedCompetition("c-draft", "مسابقة الجمعة: السادس العلمي", grade, "s21", "s22", settings, questions, seeded(11));
  const old = seedCompetition("c-done", "تصفيات الأسبوع الماضي", grade, "s23", "s24", { ...settings, count: 9 }, questions, seeded(23));
  if (!draft || !old) return {};
  const played = playThrough(old.competition, { ...settings, count: 9 }, fullQuestions("c-done", old.links, questions, subjects));
  return {
    competitions: [draft.competition, played.competition],
    competitionQuestions: [...draft.links, ...old.links],
    competitionEvents: played.events,
    sectionStats: addToStats([], played.competition, played.game),
  };
});
