import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Query } from "node-appwrite";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { AdminView } from "./admin-view";
import type { Competition, DemoRequest, Grade, School, Section, SectionStat, Subject } from "@/lib/types";
import type { AdminCompetitionRow } from "./competitions-manager";
import { standings } from "@/lib/stats";

export const metadata: Metadata = { title: "إدارة المنصة" };

export default async function AdminPage() {
  const user = await requireUser();
  if (!user.isSuperAdmin) redirect("/dashboard");

  // Platform owner only: read across all schools with the server key.
  const { db } = await createAdminClient();
  const [{ rows: schools, total }, grades, sections, questions, { rows: subjects }] = await Promise.all([
    db.listRows<School>({ databaseId: DATABASE_ID, tableId: TABLES.schools, queries: [Query.orderDesc("$createdAt"), Query.limit(200)] }),
    db.listRows({ databaseId: DATABASE_ID, tableId: TABLES.grades, queries: [Query.limit(1)] }),
    db.listRows({ databaseId: DATABASE_ID, tableId: TABLES.sections, queries: [Query.limit(1)] }),
    db.listRows({ databaseId: DATABASE_ID, tableId: TABLES.questions, queries: [Query.limit(1)] }),
    db.listRows<Subject>({ databaseId: DATABASE_ID, tableId: TABLES.subjects, queries: [Query.limit(500)] }),
  ]);

  // Platform-wide standings: the best sections across every school.
  const { rows: stats } = await db.listRows<SectionStat>({
    databaseId: DATABASE_ID,
    tableId: TABLES.sectionStats,
    queries: [Query.orderDesc("totalPoints"), Query.limit(30)],
  });
  const sectionIds = stats.map((s) => s.sectionId);
  const gradeIds = [...new Set(stats.map((s) => s.gradeId))];
  const [{ rows: topSections }, { rows: topGrades }] = sectionIds.length
    ? await Promise.all([
        db.listRows<Section>({ databaseId: DATABASE_ID, tableId: TABLES.sections, queries: [Query.equal("$id", sectionIds), Query.limit(100)] }),
        db.listRows<Grade>({ databaseId: DATABASE_ID, tableId: TABLES.grades, queries: [Query.equal("$id", gradeIds), Query.limit(100)] }),
      ])
    : [{ rows: [] as Section[] }, { rows: [] as Grade[] }];
  // Landing page requests. The table is new in phase 5: until setup is re-run it is missing.
  const requests = await db
    .listRows<DemoRequest>({ databaseId: DATABASE_ID, tableId: TABLES.demoRequests, queries: [Query.orderDesc("$createdAt"), Query.limit(30)] })
    .then((r) => r.rows)
    .catch(() => [] as DemoRequest[]);
  const schoolName = new Map(schools.map((s) => [s.$id, s.name]));

  // Competitions that started (drafts have no result yet), newest first.
  const { rows: games } = await db.listRows<Competition>({
    databaseId: DATABASE_ID,
    tableId: TABLES.competitions,
    queries: [
      Query.notEqual("status", "draft"),
      Query.orderDesc("$createdAt"),
      Query.limit(500),
      Query.select(["$id", "$createdAt", "name", "schoolId", "gradeId", "teamASectionId", "teamBSectionId", "scoreA", "scoreB", "status", "finishedAt", "startedAt"]),
    ],
  });
  const gameSectionIds = [...new Set(games.flatMap((g) => [g.teamASectionId, g.teamBSectionId]))];
  const gameGradeIds = [...new Set(games.map((g) => g.gradeId))];
  const byChunks = async <T extends { $id: string }>(tableId: string, ids: string[]) => {
    const out: T[] = [];
    for (let i = 0; i < ids.length; i += 100) {
      const { rows } = await db.listRows<T & import("node-appwrite").Models.Row>({
        databaseId: DATABASE_ID,
        tableId,
        queries: [Query.equal("$id", ids.slice(i, i + 100)), Query.limit(100)],
      });
      out.push(...rows);
    }
    return out;
  };
  const [gameSections, gameGrades] = await Promise.all([
    byChunks<Section>(TABLES.sections, gameSectionIds),
    byChunks<Grade>(TABLES.grades, gameGradeIds),
  ]);
  const sectionName = new Map(gameSections.map((s) => [s.$id, s.displayName || s.letter]));
  const gradeName = new Map(gameGrades.map((g) => [g.$id, g.name]));
  const competitionRows: AdminCompetitionRow[] = games.map((g) => ({
    id: g.$id,
    name: g.name,
    schoolId: g.schoolId,
    schoolName: schoolName.get(g.schoolId) ?? "—",
    gradeName: gradeName.get(g.gradeId) ?? "—",
    teamA: sectionName.get(g.teamASectionId) ?? "—",
    teamB: sectionName.get(g.teamBSectionId) ?? "—",
    scoreA: g.scoreA,
    scoreB: g.scoreB,
    status: g.status as AdminCompetitionRow["status"],
    date: g.finishedAt || g.startedAt || g.$createdAt,
  }));
  const platform = standings(stats, topSections, topGrades).map((r) => ({ ...r, schoolName: schoolName.get(r.section.schoolId) ?? "" }));

  return <AdminView platform={platform} requests={requests} schools={schools} counts={{ schools: total, grades: grades.total, sections: sections.total, questions: questions.total }} subjects={subjects} competitions={competitionRows} />;
}
