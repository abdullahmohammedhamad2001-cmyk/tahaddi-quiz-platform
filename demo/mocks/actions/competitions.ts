// In-browser stand-ins for the competition server actions. The game moves
// through the same engine; the rows live in the demo store.
import { apply, parseStored, winnerTeam, type Command } from "@/lib/competition/engine";
import { toLiveRow, type HostResult, type LiveRow, type RealtimeConfig } from "@/lib/competition/live";
import { selectQuestions } from "@/lib/competition/select";
import { competitionInputSchema, parseSettings, toSettings, type CompetitionInput } from "@/lib/competition/settings";
import type { Competition, CompetitionEvent, CompetitionQuestion, CompetitionSettings } from "@/lib/types";
import { demoQuestions } from "../../phase2-data";
import { addToStats, demoCompetitions, demoEvents, demoGame, demoLinks, demoStats, toGame } from "../../phase3-data";
import { getState, newId, pause, row, setState } from "../../store";

type CreateResult = { ok?: boolean; id?: string; error?: string; fieldErrors?: Record<string, string[] | undefined> };

function pick(competitionId: string, gradeId: string, sectionIds: string[], settings: CompetitionSettings) {
  const s = getState();
  const grade = s.grades.find((g) => g.$id === gradeId)!;
  const seen = new Set(demoEvents(s).filter((e) => e.sectionId && sectionIds.includes(e.sectionId)).flatMap((e) => (e.questionId ? [e.questionId] : [])));
  const picked = selectQuestions(demoQuestions(s), grade, settings, seen);
  if (!picked.ok) {
    return {
      error:
        picked.available === 0
          ? "لا توجد أسئلة تطابق هذه الاختيارات. وسّع الاختيارات أو أضف أسئلة لبنك الأسئلة."
          : `المتوفر ${picked.available} سؤالاً فقط لهذه الاختيارات. قلّل العدد أو وسّع الاختيارات.`,
    } as const;
  }
  return { links: picked.picks.map((p) => row({ competitionId, ...p }) as CompetitionQuestion) } as const;
}

export async function createCompetition(input: CompetitionInput): Promise<CreateResult> {
  const parsed = competitionInputSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) (fieldErrors[String(issue.path[0] ?? "form")] ??= []).push(issue.message);
    return { fieldErrors, error: "راجع الحقول المؤشرة" };
  }
  const v = parsed.data;
  const s = getState();
  const grade = s.grades.find((g) => g.$id === v.gradeId);
  const inGrade = (id: string) => s.sections.some((x) => x.$id === id && x.gradeId === v.gradeId);
  if (!grade) return { error: "هذا الصف لا يتبع مدرستك" };
  if (!inGrade(v.teamASectionId) || !inGrade(v.teamBSectionId)) return { error: "الشعبتان يجب أن تكونا من نفس الصف" };
  const settings = toSettings(v);
  const id = newId();
  const result = pick(id, v.gradeId, [v.teamASectionId, v.teamBSectionId], settings);
  if ("error" in result) {
    const msg = String(result.error);
    return { error: msg, fieldErrors: { count: [msg] } };
  }
  await pause(500);
  const competition = row(
    {
      schoolId: s.school!.$id,
      name: v.name,
      gradeId: v.gradeId,
      teamASectionId: v.teamASectionId,
      teamBSectionId: v.teamBSectionId,
      settings: JSON.stringify(settings),
      status: "draft",
      phase: "intro",
      currentRound: 0,
      currentQuestionIndex: 0,
      hostUserId: s.user.id,
      scoreA: 0,
      scoreB: 0,
      liveState: null,
      winnerSectionId: null,
      startedAt: null,
      finishedAt: null,
    },
    id,
  ) as Competition;
  setState((st) => ({ competitions: [competition, ...demoCompetitions(st)], competitionQuestions: [...demoLinks(st), ...result.links] }));
  return { ok: true, id };
}

export async function reshuffleCompetition(competitionId: string): Promise<CreateResult> {
  const c = demoCompetitions().find((x) => x.$id === competitionId);
  const settings = c && parseSettings(c.settings);
  if (!c || !settings) return { error: "المسابقة غير موجودة" };
  if (c.status !== "draft") return { error: "تغيير الأسئلة قبل بدء المسابقة فقط" };
  const result = pick(c.$id, c.gradeId, [c.teamASectionId, c.teamBSectionId], settings);
  if ("error" in result) return { error: result.error };
  await pause();
  setState((st) => ({ competitionQuestions: [...demoLinks(st).filter((l) => l.competitionId !== c.$id), ...result.links] }));
  return { ok: true, id: c.$id };
}

export async function deleteCompetition(competitionId: string): Promise<CreateResult> {
  const c = demoCompetitions().find((x) => x.$id === competitionId);
  if (!c) return { error: "المسابقة غير موجودة" };
  if (c.status !== "draft") return { error: "حذف المسابقة قبل بدئها فقط. المسابقات المنتهية تبقى في السجل." };
  await pause();
  setState((st) => ({
    competitions: demoCompetitions(st).filter((x) => x.$id !== c.$id),
    competitionQuestions: demoLinks(st).filter((l) => l.competitionId !== c.$id),
  }));
  return { ok: true };
}

export async function rematchCompetition(competitionId: string): Promise<CreateResult> {
  const c = demoCompetitions().find((x) => x.$id === competitionId);
  const settings = c && parseSettings(c.settings);
  if (!c || !settings) return { error: "المسابقة غير موجودة" };
  return createCompetition({
    name: c.name.includes("(إعادة)") ? c.name : `${c.name} (إعادة)`.slice(0, 128),
    gradeId: c.gradeId,
    teamASectionId: c.teamASectionId,
    teamBSectionId: c.teamBSectionId,
    questionTypes: settings.questionTypes,
    subjectIds: settings.subjectIds,
    chapters: settings.chapters,
    categories: settings.categories,
    count: settings.count,
    rounds: settings.rounds,
    timer: settings.timer,
    points: settings.points,
    fiftyFifty: settings.lifelines.fiftyFifty,
    extraTime: settings.lifelines.extraTime,
    challenge: settings.challenge,
    allowSteal: settings.allowSteal,
  });
}

export async function hostCommand(competitionId: string, cmd: Command, v?: number): Promise<HostResult> {
  const game = demoGame(competitionId);
  if (!game) return { ok: false, error: "المسابقة غير موجودة" };
  const { competition: c, settings, questions } = game;
  if (!questions.length) return { ok: false, error: "لا توجد أسئلة في هذه المسابقة" };
  const stored = parseStored(c.liveState, settings, questions);
  const now = Date.now();
  const result = apply(toGame(c, stored.live), stored.undo, cmd, { settings, questions, now, newId }, v);
  if (!result.ok) return { ok: false, error: result.error, row: toLiveRow(c), serverNow: now };
  const g = result.game;
  const winner = result.finished ? winnerTeam(g) : null;
  const updated: Competition = {
    ...c,
    status: g.status,
    phase: g.phase,
    currentRound: g.currentRound,
    currentQuestionIndex: Math.max(0, g.currentQuestionIndex),
    scoreA: g.scoreA,
    scoreB: g.scoreB,
    liveState: JSON.stringify({ live: g.live, undo: result.undo }),
    $updatedAt: new Date(now).toISOString(),
    ...(cmd.type === "start" ? { startedAt: new Date(now).toISOString() } : {}),
    ...(result.finished
      ? { finishedAt: new Date(now).toISOString(), winnerSectionId: winner === "A" ? c.teamASectionId : winner === "B" ? c.teamBSectionId : null }
      : {}),
  };
  const events: CompetitionEvent[] = result.events.map(
    (e) =>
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
  setState((st) => ({
    competitions: demoCompetitions(st).map((x) => (x.$id === c.$id ? updated : x)),
    competitionEvents: [...demoEvents(st).filter((e) => !result.removeEvents.includes(e.$id)), ...events],
    ...(result.finished ? { sectionStats: addToStats(demoStats(st), updated, g) } : {}),
  }));
  return { ok: true, row: toLiveRow(updated), serverNow: Date.now() };
}

export async function pollCompetition(competitionId: string): Promise<{ row: LiveRow | null; serverNow: number }> {
  const c = demoCompetitions().find((x) => x.$id === competitionId);
  return { row: c ? toLiveRow(c) : null, serverNow: Date.now() };
}

export async function realtimeToken(): Promise<RealtimeConfig> {
  return null;
}
