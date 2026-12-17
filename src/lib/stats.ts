// Numbers for the leaderboards, a section's history and the competition
// report. Pure functions, shared by the server pages and the offline demo.
import type { FullQuestion } from "./competition/engine";
import type { Competition, CompetitionEvent, Grade, LifelineKind, Section, SectionStat, Team } from "./types";

export type SortKey = "points" | "wins" | "rate";
export const SORT_LABELS: Record<SortKey, string> = { points: "النقاط", wins: "الانتصارات", rate: "نسبة الفوز" };
export const isSortKey = (v: unknown): v is SortKey => v === "points" || v === "wins" || v === "rate";

export type Standing = {
  section: Section;
  gradeName: string;
  points: number;
  wins: number;
  losses: number;
  draws: number;
  played: number;
  /** 0 to 100 */
  rate: number;
};

export const winRate = (wins: number, played: number) => (played ? Math.round((wins / played) * 100) : 0);

/** One row per section that played at least once, best first. */
export function standings(stats: SectionStat[], sections: Section[], grades: Grade[], opts: { gradeId?: string | null; sort?: SortKey } = {}): Standing[] {
  const sort = opts.sort ?? "points";
  const bySection = new Map(sections.map((s) => [s.$id, s]));
  const gradeName = new Map(grades.map((g) => [g.$id, g.name]));
  const rows: Standing[] = [];
  for (const st of stats) {
    const section = bySection.get(st.sectionId);
    if (!section || !st.played) continue;
    if (opts.gradeId && section.gradeId !== opts.gradeId) continue;
    rows.push({
      section,
      gradeName: gradeName.get(section.gradeId) ?? "",
      points: st.totalPoints,
      wins: st.wins,
      losses: st.losses,
      draws: Math.max(0, st.played - st.wins - st.losses),
      played: st.played,
      rate: winRate(st.wins, st.played),
    });
  }
  const key = (r: Standing) => (sort === "wins" ? [r.wins, r.rate, r.points] : sort === "rate" ? [r.rate, r.wins, r.points] : [r.points, r.wins, r.rate]);
  return rows.sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < ka.length; i++) if (kb[i] !== ka[i]) return kb[i] - ka[i];
    return a.section.letter.localeCompare(b.section.letter, "ar");
  });
}

export type HistoryEntry = {
  competition: Competition;
  opponent: Section | null;
  mine: number;
  theirs: number;
  result: "win" | "loss" | "draw" | "open";
};

/** A section's competitions, newest first. */
export function sectionHistory(sectionId: string, competitions: Competition[], sections: Section[]): HistoryEntry[] {
  const bySection = new Map(sections.map((s) => [s.$id, s]));
  return competitions
    .filter((c) => c.teamASectionId === sectionId || c.teamBSectionId === sectionId)
    .sort((a, b) => (b.finishedAt ?? b.$createdAt).localeCompare(a.finishedAt ?? a.$createdAt))
    .map((c) => {
      const isA = c.teamASectionId === sectionId;
      const mine = isA ? c.scoreA : c.scoreB;
      const theirs = isA ? c.scoreB : c.scoreA;
      const result = c.status !== "finished" ? "open" : !c.winnerSectionId ? "draw" : c.winnerSectionId === sectionId ? "win" : "loss";
      return { competition: c, opponent: bySection.get(isA ? c.teamBSectionId : c.teamASectionId) ?? null, mine, theirs, result };
    });
}

export type TeamReport = {
  points: number;
  correct: number;
  wrong: number;
  lifelines: Record<LifelineKind, number>;
  /** average time to answer, in seconds, or null */
  avgSeconds: number | null;
  fastestSeconds: number | null;
};

export type QuestionReport = {
  n: number;
  round: number;
  tieBreaker: boolean;
  question: FullQuestion;
  answers: { team: Team; correct: boolean; points: number; seconds: number | null }[];
  lifelines: { team: Team; kind: LifelineKind }[];
};

export type CompetitionReport = { teams: Record<Team, TeamReport>; questions: QuestionReport[]; rounds: number };

const secs = (ms: number | null) => (ms === null || ms === undefined ? null : Math.round(ms / 100) / 10);

/** What happened in one competition, from its saved events. */
export function competitionReport(c: Competition, questions: FullQuestion[], events: CompetitionEvent[], rounds: number): CompetitionReport {
  const teamOf = (sectionId: string | null): Team | null => (sectionId === c.teamASectionId ? "A" : sectionId === c.teamBSectionId ? "B" : null);
  const empty = (): TeamReport => ({ points: 0, correct: 0, wrong: 0, lifelines: { fiftyFifty: 0, extraTime: 0 }, avgSeconds: null, fastestSeconds: null });
  const teams: Record<Team, TeamReport> = { A: empty(), B: empty() };
  const times: Record<Team, number[]> = { A: [], B: [] };
  const byQuestion = new Map<string, QuestionReport>();
  questions.forEach((q, i) => byQuestion.set(q.$id, { n: i + 1, round: q.round, tieBreaker: q.round > rounds, question: q, answers: [], lifelines: [] }));

  const ordered = [...events].sort((a, b) => a.$createdAt.localeCompare(b.$createdAt));
  for (const e of ordered) {
    const team = teamOf(e.sectionId);
    if (!team) continue;
    const qr = e.questionId ? byQuestion.get(e.questionId) : undefined;
    // lifelines used on this question are saved with the team's answer, comma separated
    for (const kind of (e.lifelineUsed ?? "").split(",").filter(Boolean) as LifelineKind[]) {
      if (!(kind in teams[team].lifelines)) continue;
      teams[team].lifelines[kind]++;
      qr?.lifelines.push({ team, kind });
    }
    if (e.isCorrect) teams[team].correct++;
    else teams[team].wrong++;
    teams[team].points += e.points;
    if (e.responseTimeMs !== null && e.responseTimeMs !== undefined) times[team].push(e.responseTimeMs);
    qr?.answers.push({ team, correct: e.isCorrect, points: e.points, seconds: secs(e.responseTimeMs) });
  }
  for (const t of ["A", "B"] as Team[]) {
    const list = times[t];
    if (list.length) {
      teams[t].avgSeconds = secs(list.reduce((a, b) => a + b, 0) / list.length);
      teams[t].fastestSeconds = secs(Math.min(...list));
    }
  }
  // the final score is the source of truth (it includes undo and any later fixes)
  teams.A.points = c.scoreA;
  teams.B.points = c.scoreB;
  const played = [...byQuestion.values()].filter((q) => !q.tieBreaker || q.answers.length || q.lifelines.length);
  return { teams, questions: played, rounds };
}

export type GradeBoard = { grade: Grade; rows: Standing[]; leader: Standing | null };

/**
 * One table per grade, every section of that grade in it (played or not),
 * best first: the "classico" between the sections of one grade.
 */
export function gradeBoards(stats: SectionStat[], sections: Section[], grades: Grade[]): GradeBoard[] {
  const statOf = new Map(stats.map((s) => [s.sectionId, s]));
  return grades
    .map((grade) => {
      const rows: Standing[] = sections
        .filter((s) => s.gradeId === grade.$id)
        .map((section) => {
          const st = statOf.get(section.$id);
          const played = st?.played ?? 0;
          const wins = st?.wins ?? 0;
          const losses = st?.losses ?? 0;
          return { section, gradeName: grade.name, points: st?.totalPoints ?? 0, wins, losses, draws: Math.max(0, played - wins - losses), played, rate: winRate(wins, played) };
        })
        .sort((a, b) => b.points - a.points || b.wins - a.wins || b.rate - a.rate || a.section.letter.localeCompare(b.section.letter, "ar"));
      const top = rows[0];
      // a leader needs at least one game and must not be tied on points with the next one
      const leader = top && top.played > 0 && (!rows[1] || rows[1].points < top.points || rows[1].wins < top.wins) ? top : null;
      return { grade, rows, leader };
    })
    .filter((b) => b.rows.length > 0);
}
