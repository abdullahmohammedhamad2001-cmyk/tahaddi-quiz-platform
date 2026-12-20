import "server-only";
import { redirect } from "next/navigation";
import { Query } from "node-appwrite";
import { createAdminClient, createSessionClient } from "../appwrite/server";
import { DATABASE_ID, TABLES } from "../appwrite/ids";
import { getSchoolContext, type SchoolContext } from "../auth";
import { fileUrl } from "../files";
import type { Competition, CompetitionQuestion, Grade, Question, School, Section, Subject } from "../types";
import type { FullQuestion } from "./engine";
import { META_FIELDS, type QuestionMeta } from "./select";
import { parseSettings } from "./settings";

export type TeacherContext = SchoolContext & { school: School };

/** Competitions belong to a school; any of its teachers can create and run them. */
export async function requireTeacher(): Promise<TeacherContext> {
  const ctx = await getSchoolContext();
  if (!ctx.school || !ctx.isTeacher) redirect("/dashboard");
  return ctx as TeacherContext;
}

/** Same check for server actions: returns null instead of redirecting. */
export async function teacherOrNull(): Promise<TeacherContext | null> {
  const ctx = await getSchoolContext();
  return ctx.school && ctx.isTeacher ? (ctx as TeacherContext) : null;
}

export const validId = (id: unknown): id is string => typeof id === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id);

export async function listCompetitions(schoolId: string) {
  const s = (await createSessionClient())!;
  const { rows } = await s.db.listRows<Competition>({
    databaseId: DATABASE_ID,
    tableId: TABLES.competitions,
    queries: [Query.equal("schoolId", schoolId), Query.orderDesc("$createdAt"), Query.limit(100)],
  });
  return rows;
}

/** A competition of this school, or null. Read with the admin key after checking the school. */
export async function getOwnCompetition(id: unknown, schoolId: string) {
  if (!validId(id)) return null;
  try {
    const { db } = await createAdminClient();
    const c = await db.getRow<Competition>({ databaseId: DATABASE_ID, tableId: TABLES.competitions, rowId: id });
    return c.schoolId === schoolId ? c : null;
  } catch {
    return null;
  }
}

/** The competition's questions in play order, with the correct answers (host only). */
export async function loadCompetitionQuestions(competitionId: string): Promise<FullQuestion[]> {
  const { db } = await createAdminClient();
  const { rows: links } = await db.listRows<CompetitionQuestion>({
    databaseId: DATABASE_ID,
    tableId: TABLES.competitionQuestions,
    queries: [Query.equal("competitionId", competitionId), Query.orderAsc("order"), Query.limit(200)],
  });
  if (!links.length) return [];
  const ids = links.map((l) => l.questionId);
  const questions: Question[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const { rows } = await db.listRows<Question>({
      databaseId: DATABASE_ID,
      tableId: TABLES.questions,
      queries: [Query.equal("$id", ids.slice(i, i + 100)), Query.limit(100)],
    });
    questions.push(...rows);
  }
  const subjectIds = [...new Set(questions.map((q) => q.subjectId).filter((x): x is string => !!x))];
  const subjects = new Map<string, string>();
  if (subjectIds.length) {
    const { rows } = await db.listRows<Subject>({
      databaseId: DATABASE_ID,
      tableId: TABLES.subjects,
      queries: [Query.equal("$id", subjectIds), Query.limit(100)],
    });
    rows.forEach((s) => subjects.set(s.$id, s.name));
  }
  const byId = new Map(questions.map((q) => [q.$id, q]));
  return links.flatMap((l) => {
    const q = byId.get(l.questionId);
    if (!q) return []; // deleted from the bank since
    return [
      {
        $id: q.$id,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        mediaFileId: q.mediaFileId,
        type: q.type,
        category: q.category,
        difficulty: q.difficulty,
        timeLimit: q.timeLimit,
        points: q.points,
        subject: q.subjectId ? (subjects.get(q.subjectId) ?? null) : null,
        round: l.round,
      },
    ];
  });
}

/** Everything the host needs, after checking this teacher's school owns it. */
export async function loadHostGame(id: unknown, ctx: TeacherContext) {
  const competition = await getOwnCompetition(id, ctx.school.$id);
  if (!competition) return null;
  const settings = parseSettings(competition.settings);
  if (!settings) return null;
  const questions = await loadCompetitionQuestions(competition.$id);
  return { competition, settings, questions };
}

/**
 * Questions this school may use (its own and the shared bank), only the columns selection needs.
 * Pass `levels` (the grades' levels) to load only questions for those levels plus the ones tied to
 * no level, so the pool stays small as the bank grows. All pages are read: a cap here used to cut
 * the list (ordered by id) at 5000 rows, which hid whole subjects from the wizard.
 */
export async function listQuestionMeta(schoolId: string, levels?: number[]): Promise<QuestionMeta[]> {
  const s = (await createSessionClient())!;
  const out: QuestionMeta[] = [];
  const levelFilter = levels && levels.length ? [Query.or([Query.isNull("level"), Query.equal("level", [...new Set(levels)])])] : [];
  let cursor: string | undefined;
  // safety stop only (200 pages = 100,000 rows)
  for (let page = 0; page < 200; page++) {
    const { rows } = await s.db.listRows<Question>({
      databaseId: DATABASE_ID,
      tableId: TABLES.questions,
      queries: [
        Query.or([Query.equal("schoolId", schoolId), Query.isNull("schoolId")]),
        ...levelFilter,
        Query.select([...META_FIELDS]),
        Query.orderAsc("$id"),
        Query.limit(500),
        ...(cursor ? [Query.cursorAfter(cursor)] : []),
      ],
      total: false,
    });
    out.push(...rows.map((r) => ({ $id: r.$id, type: r.type, subjectId: r.subjectId, chapter: r.chapter, category: r.category, level: r.level, stream: r.stream, difficulty: r.difficulty })));
    if (rows.length < 500) break;
    cursor = rows[rows.length - 1].$id;
  }
  return out;
}

/** Questions either section has already been asked, so new ones come first. */
export async function seenQuestionIds(sectionIds: string[]) {
  const { db } = await createAdminClient();
  const seen = new Set<string>();
  let cursor: string | undefined;
  for (let page = 0; page < 20; page++) {
    const { rows } = await db.listRows<{ questionId: string | null } & import("node-appwrite").Models.Row>({
      databaseId: DATABASE_ID,
      tableId: TABLES.competitionEvents,
      queries: [Query.equal("sectionId", sectionIds), Query.select(["$id", "questionId"]), Query.limit(500), ...(cursor ? [Query.cursorAfter(cursor)] : [])],
    });
    rows.forEach((r) => r.questionId && seen.add(r.questionId));
    if (rows.length < 500) break;
    cursor = rows[rows.length - 1].$id;
  }
  return seen;
}

/** Names, colors and shields for the stage. */
export async function loadStageInfo(c: Competition, school: School): Promise<import("@/components/competition/stage").StageInfo | null> {
  const { db } = await createAdminClient();
  try {
    const [teamA, teamB, grade] = await Promise.all([
      db.getRow<Section>({ databaseId: DATABASE_ID, tableId: TABLES.sections, rowId: c.teamASectionId }),
      db.getRow<Section>({ databaseId: DATABASE_ID, tableId: TABLES.sections, rowId: c.teamBSectionId }),
      db.getRow<Grade>({ databaseId: DATABASE_ID, tableId: TABLES.grades, rowId: c.gradeId }),
    ]);
    return {
      name: c.name,
      schoolName: school.name,
      schoolLogoUrl: school.logoFileId ? fileUrl("school-logos", school.logoFileId) : null,
      gradeName: grade.name,
      teamA,
      teamB,
    };
  } catch {
    return null;
  }
}

/** Server clock in ms, passed to the browser so its countdown matches. */
export const serverClock = () => Date.now();

/** Everything that was scored in one competition, oldest first. */
export async function loadCompetitionEvents(competitionId: string) {
  const { db } = await createAdminClient();
  const { rows } = await db.listRows<import("../types").CompetitionEvent>({
    databaseId: DATABASE_ID,
    tableId: TABLES.competitionEvents,
    queries: [Query.equal("competitionId", competitionId), Query.orderAsc("$createdAt"), Query.limit(500)],
  });
  return rows;
}

/** Totals of every section of a school. */
export async function listSectionStats(schoolId: string) {
  const { db } = await createAdminClient();
  const { rows } = await db.listRows<import("../types").SectionStat>({
    databaseId: DATABASE_ID,
    tableId: TABLES.sectionStats,
    queries: [Query.equal("schoolId", schoolId), Query.limit(1000)],
  });
  return rows;
}
