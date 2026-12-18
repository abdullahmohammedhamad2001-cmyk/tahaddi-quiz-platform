"use server";

import { revalidatePath } from "next/cache";
import { ID, Query } from "node-appwrite";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { schoolScopedPermissions } from "@/lib/appwrite/permissions";
import { validId } from "@/lib/competition/server";
import type { ActionState, Competition, School, SectionStat } from "@/lib/types";

type Db = Awaited<ReturnType<typeof createAdminClient>>["db"];

/**
 * Rebuilds one section's totals from the finished competitions that are left,
 * so the leaderboards drop a deleted competition's points, win or loss.
 */
async function rebuildSectionStats(db: Db, sectionId: string, schoolId: string, gradeId: string, teamId: string | null) {
  const { rows: games } = await db.listRows<Competition>({
    databaseId: DATABASE_ID,
    tableId: TABLES.competitions,
    queries: [
      Query.equal("status", "finished"),
      Query.or([Query.equal("teamASectionId", sectionId), Query.equal("teamBSectionId", sectionId)]),
      Query.limit(5000),
    ],
  });
  let totalPoints = 0;
  let wins = 0;
  let losses = 0;
  for (const g of games) {
    const isA = g.teamASectionId === sectionId;
    const mine = isA ? g.scoreA : g.scoreB;
    const theirs = isA ? g.scoreB : g.scoreA;
    totalPoints += mine;
    if (mine > theirs) wins++;
    else if (mine < theirs) losses++;
  }
  const data = { totalPoints, wins, losses, played: games.length };
  const { rows } = await db.listRows<SectionStat>({
    databaseId: DATABASE_ID,
    tableId: TABLES.sectionStats,
    queries: [Query.equal("sectionId", sectionId), Query.limit(1)],
  });
  if (rows[0]) {
    await db.updateRow({ databaseId: DATABASE_ID, tableId: TABLES.sectionStats, rowId: rows[0].$id, data });
  } else if (games.length && teamId) {
    await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.sectionStats,
      rowId: ID.unique(),
      data: { sectionId, schoolId, gradeId, ...data },
      permissions: schoolScopedPermissions(teamId),
    });
  }
}

/**
 * Platform owner only: deletes competitions with their questions and scored
 * answers, then rebuilds the totals of every section that played in them.
 * Schools then see them nowhere: not in a section's history, the reports,
 * the grade leaderboard or the public board.
 */
export async function deleteCompetitionsAsAdmin(ids: string[]): Promise<ActionState> {
  const me = await requireUser();
  if (!me.isSuperAdmin) return { error: "ليست لديك صلاحية لهذا الإجراء" };
  const list = [...new Set(ids)].filter(validId).slice(0, 100);
  if (!list.length) return { error: "اختر مسابقة واحدة على الأقل" };

  const { db } = await createAdminClient();
  const touched = new Map<string, { schoolId: string; gradeId: string }>();
  let deleted = 0;
  for (const id of list) {
    let c: Competition;
    try {
      c = await db.getRow<Competition>({ databaseId: DATABASE_ID, tableId: TABLES.competitions, rowId: id });
    } catch {
      continue;
    }
    try {
      await db.deleteRows({ databaseId: DATABASE_ID, tableId: TABLES.competitionEvents, queries: [Query.equal("competitionId", c.$id)] });
      await db.deleteRows({ databaseId: DATABASE_ID, tableId: TABLES.competitionQuestions, queries: [Query.equal("competitionId", c.$id)] });
      await db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.competitions, rowId: c.$id });
      deleted++;
    } catch {
      return { error: `تعذّر حذف «${c.name}»، حاول مرة ثانية` };
    }
    for (const sectionId of [c.teamASectionId, c.teamBSectionId]) {
      touched.set(sectionId, { schoolId: c.schoolId, gradeId: c.gradeId });
    }
  }

  const teamOf = new Map<string, string | null>();
  for (const [sectionId, { schoolId, gradeId }] of touched) {
    if (!teamOf.has(schoolId)) {
      const school = await db.getRow<School>({ databaseId: DATABASE_ID, tableId: TABLES.schools, rowId: schoolId }).catch(() => null);
      teamOf.set(schoolId, school?.teamId ?? null);
    }
    try {
      await rebuildSectionStats(db, sectionId, schoolId, gradeId, teamOf.get(schoolId) ?? null);
    } catch {
      // a section that was deleted since keeps no totals worth fixing
    }
  }

  revalidatePath("/", "layout");
  if (!deleted) return { error: "ما لقيت هذه المسابقات، يمكن انحذفت قبل" };
  return { ok: true, message: deleted === 1 ? "تم حذف المسابقة ونتائجها" : `تم حذف ${deleted} مسابقات ونتائجها` };
}
