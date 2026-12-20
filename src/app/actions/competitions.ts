"use server";

import { revalidatePath } from "next/cache";
import { ID, Query } from "node-appwrite";
import { appwriteEnv, createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { schoolScopedPermissions } from "@/lib/appwrite/permissions";
import { arabicError } from "@/lib/errors";
import { apply, parseStored, winnerTeam, type Command, type Game } from "@/lib/competition/engine";
import { toLiveRow, type HostResult, type LiveRow, type RealtimeConfig } from "@/lib/competition/live";
import { selectQuestions } from "@/lib/competition/select";
import { competitionInputSchema, parseSettings, toSettings, type CompetitionInput } from "@/lib/competition/settings";
import { getOwnCompetition, listQuestionMeta, loadHostGame, seenQuestionIds, teacherOrNull, validId, type TeacherContext } from "@/lib/competition/server";
import type { Competition, CompetitionSettings, Grade, Section, SectionStat } from "@/lib/types";

type CreateResult = { ok?: boolean; id?: string; error?: string; fieldErrors?: Record<string, string[] | undefined> };

/** Picks the questions and writes them as the competition's rows. */
async function addQuestions(ctx: TeacherContext, competitionId: string, grade: Grade, sectionIds: string[], settings: CompetitionSettings) {
  const [pool, seen] = await Promise.all([listQuestionMeta(ctx.school.$id, [grade.level]), seenQuestionIds(sectionIds)]);
  const picked = selectQuestions(pool, grade, settings, seen);
  if (!picked.ok) {
    return picked.available === 0
      ? "لا توجد أسئلة تطابق هذه الاختيارات. وسّع الاختيارات أو أضف أسئلة لبنك الأسئلة."
      : `المتوفر ${picked.available} سؤالاً فقط لهذه الاختيارات. قلّل العدد أو وسّع الاختيارات.`;
  }
  const { db } = await createAdminClient();
  const perms = schoolScopedPermissions(ctx.school.teamId);
  const rows = picked.picks.map((p) => ({ $id: ID.unique(), $permissions: perms, competitionId, ...p }));
  for (let i = 0; i < rows.length; i += 100) {
    await db.createRows({ databaseId: DATABASE_ID, tableId: TABLES.competitionQuestions, rows: rows.slice(i, i + 100) });
  }
  return null;
}

async function checkTeams(schoolId: string, gradeId: string, a: string, b: string) {
  const { db } = await createAdminClient();
  const grade = await db.getRow<Grade>({ databaseId: DATABASE_ID, tableId: TABLES.grades, rowId: gradeId });
  if (grade.schoolId !== schoolId) return { error: "هذا الصف لا يتبع مدرستك" } as const;
  const [sa, sb] = await Promise.all(
    [a, b].map((id) => db.getRow<Section>({ databaseId: DATABASE_ID, tableId: TABLES.sections, rowId: id })),
  );
  if (sa.gradeId !== grade.$id || sb.gradeId !== grade.$id) return { error: "الشعبتان يجب أن تكونا من نفس الصف" } as const;
  return { grade } as const;
}

async function removeQuestions(competitionId: string) {
  if (!validId(competitionId)) return;
  const { db } = await createAdminClient();
  await db.deleteRows({ databaseId: DATABASE_ID, tableId: TABLES.competitionQuestions, queries: [Query.equal("competitionId", competitionId)] });
}

export async function createCompetition(input: CompetitionInput): Promise<CreateResult> {
  const ctx = await teacherOrNull();
  if (!ctx) return { error: "إنشاء المسابقات لمعلمي المدرسة ومديرها" };
  const parsed = competitionInputSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) (fieldErrors[String(issue.path[0] ?? "form")] ??= []).push(issue.message);
    return { fieldErrors, error: "راجع الحقول المؤشرة" };
  }
  const v = parsed.data;
  const settings = toSettings(v);
  const { db } = await createAdminClient();
  let id: string | null = null;
  try {
    const check = await checkTeams(ctx.school.$id, v.gradeId, v.teamASectionId, v.teamBSectionId);
    if ("error" in check) return { error: check.error };
    const row = await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.competitions,
      rowId: ID.unique(),
      data: {
        schoolId: ctx.school.$id,
        name: v.name,
        gradeId: v.gradeId,
        teamASectionId: v.teamASectionId,
        teamBSectionId: v.teamBSectionId,
        settings: JSON.stringify(settings),
        status: "draft",
        phase: "intro",
        hostUserId: ctx.user.id,
      },
      permissions: schoolScopedPermissions(ctx.school.teamId),
    });
    id = row.$id;
    const problem = await addQuestions(ctx, row.$id, check.grade, [v.teamASectionId, v.teamBSectionId], settings);
    if (problem) {
      await db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.competitions, rowId: row.$id });
      return { error: problem, fieldErrors: { count: [problem] } };
    }
  } catch (e) {
    if (id) {
      await removeQuestions(id).catch(() => {});
      await db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.competitions, rowId: id }).catch(() => {});
    }
    return { error: arabicError(e, "تعذر إنشاء المسابقة") };
  }
  revalidatePath("/dashboard/competitions");
  return { ok: true, id };
}

/** New questions for a draft. */
export async function reshuffleCompetition(competitionId: string): Promise<CreateResult> {
  const ctx = await teacherOrNull();
  if (!ctx) return { error: "غير مسموح" };
  const c = await getOwnCompetition(competitionId, ctx.school.$id);
  const settings = c && parseSettings(c.settings);
  if (!c || !settings) return { error: "المسابقة غير موجودة" };
  if (c.status !== "draft") return { error: "تغيير الأسئلة قبل بدء المسابقة فقط" };
  try {
    const { db } = await createAdminClient();
    const grade = await db.getRow<Grade>({ databaseId: DATABASE_ID, tableId: TABLES.grades, rowId: c.gradeId });
    await removeQuestions(c.$id);
    const problem = await addQuestions(ctx, c.$id, grade, [c.teamASectionId, c.teamBSectionId], settings);
    if (problem) return { error: problem };
  } catch (e) {
    return { error: arabicError(e, "تعذر تغيير الأسئلة") };
  }
  revalidatePath("/dashboard/competitions");
  return { ok: true, id: c.$id };
}

export async function deleteCompetition(competitionId: string): Promise<CreateResult> {
  const ctx = await teacherOrNull();
  if (!ctx) return { error: "غير مسموح" };
  const c = await getOwnCompetition(competitionId, ctx.school.$id);
  if (!c) return { error: "المسابقة غير موجودة" };
  if (c.status !== "draft") return { error: "حذف المسابقة قبل بدئها فقط. المسابقات المنتهية تبقى في السجل." };
  try {
    await removeQuestions(c.$id);
    await (await createAdminClient()).db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.competitions, rowId: c.$id });
  } catch (e) {
    return { error: arabicError(e, "تعذر حذف المسابقة") };
  }
  revalidatePath("/dashboard/competitions");
  return { ok: true };
}

/** Same sections and settings, new questions (unseen first). */
export async function rematchCompetition(competitionId: string): Promise<CreateResult> {
  const ctx = await teacherOrNull();
  if (!ctx) return { error: "غير مسموح" };
  const c = await getOwnCompetition(competitionId, ctx.school.$id);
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

/** Adds this competition's result to both sections' totals. */
async function updateSectionStats(c: Competition, game: Game, teamId: string) {
  const { db } = await createAdminClient();
  const winner = winnerTeam(game);
  for (const team of ["A", "B"] as const) {
    const sectionId = team === "A" ? c.teamASectionId : c.teamBSectionId;
    const points = team === "A" ? game.scoreA : game.scoreB;
    const won = winner === team ? 1 : 0;
    const lost = winner && winner !== team ? 1 : 0;
    const { rows } = await db.listRows<SectionStat>({
      databaseId: DATABASE_ID,
      tableId: TABLES.sectionStats,
      queries: [Query.equal("sectionId", sectionId), Query.limit(1)],
    });
    const current = rows[0];
    if (current) {
      await db.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.sectionStats,
        rowId: current.$id,
        data: { totalPoints: current.totalPoints + points, wins: current.wins + won, losses: current.losses + lost, played: current.played + 1 },
      });
    } else {
      await db.createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.sectionStats,
        rowId: ID.unique(),
        data: { sectionId, schoolId: c.schoolId, gradeId: c.gradeId, totalPoints: points, wins: won, losses: lost, played: 1 },
        permissions: schoolScopedPermissions(teamId),
      });
    }
  }
}

/** One key press on the host screen. `v` is the state version the host was looking at. */
export async function hostCommand(competitionId: string, cmd: Command, v?: number): Promise<HostResult> {
  const ctx = await teacherOrNull();
  if (!ctx) return { ok: false, error: "تحكم المسابقة لمعلمي المدرسة" };
  const game = await loadHostGame(competitionId, ctx);
  if (!game) return { ok: false, error: "المسابقة غير موجودة" };
  const { competition: c, settings, questions } = game;
  if (!questions.length) return { ok: false, error: "لا توجد أسئلة في هذه المسابقة" };
  const stored = parseStored(c.liveState, settings, questions);
  const now = Date.now();
  const before: Game = { status: c.status, phase: c.phase, currentRound: c.currentRound, currentQuestionIndex: c.currentQuestionIndex, scoreA: c.scoreA, scoreB: c.scoreB, live: stored.live };
  const result = apply(before, stored.undo, cmd, { settings, questions, now, newId: () => ID.unique() }, v);
  if (!result.ok) return { ok: false, error: result.error, row: toLiveRow(c), serverNow: now };

  const { db } = await createAdminClient();
  const g = result.game;
  const winner = result.finished ? winnerTeam(g) : null;
  try {
    const updated = await db.updateRow<Competition>({
      databaseId: DATABASE_ID,
      tableId: TABLES.competitions,
      rowId: c.$id,
      data: {
        status: g.status,
        phase: g.phase,
        currentRound: g.currentRound,
        currentQuestionIndex: Math.max(0, g.currentQuestionIndex),
        scoreA: g.scoreA,
        scoreB: g.scoreB,
        liveState: JSON.stringify({ live: g.live, undo: result.undo }),
        ...(cmd.type === "start" ? { startedAt: new Date(now).toISOString(), hostUserId: ctx.user.id } : {}),
        ...(result.finished
          ? { finishedAt: new Date(now).toISOString(), winnerSectionId: winner === "A" ? c.teamASectionId : winner === "B" ? c.teamBSectionId : null }
          : {}),
      },
    });
    const perms = schoolScopedPermissions(ctx.school.teamId);
    for (const e of result.events) {
      await db.createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.competitionEvents,
        rowId: e.id,
        data: {
          competitionId: c.$id,
          schoolId: c.schoolId,
          questionId: e.questionId,
          sectionId: e.team === "A" ? c.teamASectionId : c.teamBSectionId,
          isCorrect: e.isCorrect,
          points: e.points,
          responseTimeMs: e.responseTimeMs,
          lifelineUsed: e.lifelineUsed,
        },
        permissions: perms,
      });
    }
    for (const id of result.removeEvents) {
      await db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.competitionEvents, rowId: id }).catch(() => {});
    }
    if (result.finished) {
      await updateSectionStats(c, g, ctx.school.teamId);
      revalidatePath("/dashboard/competitions");
    }
    return { ok: true, row: toLiveRow(updated), serverNow: Date.now() };
  } catch (e) {
    return { ok: false, error: arabicError(e, "تعذر حفظ الخطوة"), row: toLiveRow(c), serverNow: now };
  }
}

/** The latest state, for the display and host when realtime is slow or reconnecting. */
export async function pollCompetition(competitionId: string): Promise<{ row: LiveRow | null; serverNow: number }> {
  const ctx = await teacherOrNull();
  const c = ctx ? await getOwnCompetition(competitionId, ctx.school.$id) : null;
  return { row: c ? toLiveRow(c) : null, serverNow: Date.now() };
}

/** A short-lived token so the browser can listen to this competition's row over Appwrite Realtime. */
export async function realtimeToken(competitionId: string): Promise<RealtimeConfig> {
  const ctx = await teacherOrNull();
  if (!ctx || !(await getOwnCompetition(competitionId, ctx.school.$id))) return null;
  const { endpoint, project } = appwriteEnv();
  if (!endpoint || !project) return null;
  try {
    const { jwt } = await (await createAdminClient()).users.createJWT({ userId: ctx.user.id, duration: 3600 });
    return { endpoint, project, databaseId: DATABASE_ID, tableId: TABLES.competitions, jwt };
  } catch {
    return null;
  }
}
