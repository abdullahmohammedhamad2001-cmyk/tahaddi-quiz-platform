/*
 * Demo data: one school, its admin account, grades and sections (with
 * generated shield logos), the shared subjects list and 100 sample questions
 * in the shared question bank. Safe to run again: it reuses what exists.
 *
 *   npm run seed
 *
 * Needs SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env.local (your choice).
 */
import { AppwriteException, Client, Functions, ID, Query, TablesDB, Teams, Users, type Models } from "node-appwrite";
import { DATABASE_ID, FUNCTIONS, SCHOOL_ROLES, TABLES } from "../src/lib/appwrite/ids";
import { globalQuestionPermissions, schoolScopedPermissions } from "../src/lib/appwrite/permissions";
import { gradeName } from "../src/lib/constants";
import { questionKey } from "../src/lib/questions";
import type { Stream } from "../src/lib/types";
import { SAMPLE_QUESTIONS, samplePoints, sampleTime } from "./data/sample-questions";
import { SUBJECTS } from "./data/subjects";

const ENDPOINT = process.env.APPWRITE_ENDPOINT || process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const PROJECT = process.env.APPWRITE_PROJECT_ID || process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
const KEY = process.env.APPWRITE_API_KEY;
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;

if (!ENDPOINT || !PROJECT || !KEY || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("✗ ناقص في .env.local: بيانات Appwrite و SEED_ADMIN_EMAIL و SEED_ADMIN_PASSWORD");
  process.exit(1);
}

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT).setKey(KEY);
const db = new TablesDB(client);
const users = new Users(client);
const teams = new Teams(client);
const functions = new Functions(client);

const SCHOOL = {
  name: "إعدادية تحدي النموذجية",
  governorate: "الأنبار",
  city: "الفلوجة",
  principal: "مدير تجريبي",
  phone: "",
  colorPrimary: "#0B1026",
  colorSecondary: "#F5B700",
};

const GRADES: { level: number; stream: Stream }[] = [
  { level: 5, stream: "scientific" },
  { level: 6, stream: "scientific" },
  { level: 5, stream: "literary" },
];

const SECTIONS = [
  { letter: "أ", color: "#1E88E5" },
  { letter: "ب", color: "#E53935" },
  { letter: "ج", color: "#43A047" },
  { letter: "د", color: "#8E24AA" },
];

async function findOne<T extends Record<string, unknown>>(tableId: string, queries: string[]) {
  const { rows } = await db.listRows({ databaseId: DATABASE_ID, tableId, queries: [...queries, Query.limit(1)] });
  return rows[0] as unknown as (T & { $id: string }) | undefined;
}

async function main() {
  // 1. admin user
  const { users: found } = await users.list({ queries: [Query.equal("email", ADMIN_EMAIL!)] });
  const admin = found[0] ?? (await users.create({ userId: ID.unique(), email: ADMIN_EMAIL!, password: ADMIN_PASSWORD!, name: "مدير المدرسة التجريبية" }));
  console.log(`• المستخدم: ${admin.email}`);

  // 2. school + team
  let school = await findOne<{ teamId: string }>(TABLES.schools, [Query.equal("name", SCHOOL.name)]);
  if (!school) {
    const team = await teams.create({ teamId: ID.unique(), name: SCHOOL.name });
    await teams.createMembership({ teamId: team.$id, roles: ["owner", SCHOOL_ROLES.admin], userId: admin.$id });
    const row = await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.schools,
      rowId: ID.unique(),
      data: { ...SCHOOL, teamId: team.$id, createdBy: admin.$id, logoFileId: null },
      permissions: schoolScopedPermissions(team.$id),
    });
    school = { $id: row.$id, teamId: team.$id };
    console.log(`✓ المدرسة: ${SCHOOL.name}`);
  } else {
    console.log(`• المدرسة موجودة: ${SCHOOL.name}`);
  }
  const perms = schoolScopedPermissions(school.teamId);

  // 3. grades + sections
  for (const g of GRADES) {
    const name = gradeName(g.level, g.stream);
    let grade = await findOne(TABLES.grades, [Query.equal("schoolId", school.$id), Query.equal("name", name)]);
    if (!grade) {
      grade = (await db.createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.grades,
        rowId: ID.unique(),
        data: { schoolId: school.$id, name, stream: g.stream, level: g.level },
        permissions: perms,
      })) as unknown as typeof grade;
      console.log(`✓ الصف: ${name}`);
    }
    for (const s of SECTIONS) {
      const exists = await findOne(TABLES.sections, [Query.equal("gradeId", grade!.$id), Query.equal("letter", s.letter)]);
      if (exists) continue;
      const section = await db.createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.sections,
        rowId: ID.unique(),
        data: { schoolId: school.$id, gradeId: grade!.$id, letter: s.letter, color: s.color, displayName: `${name} - شعبة ${s.letter}` },
        permissions: perms,
      });
      try {
        const exec = await functions.createExecution({
          functionId: FUNCTIONS.generateSectionLogo,
          body: JSON.stringify({ sectionId: section.$id }),
          async: false,
        });
        console.log(`  ✓ ${name} ${s.letter}${exec.responseStatusCode === 200 ? " + شعار" : " (الشعار لم يتولد)"}`);
      } catch {
        console.log(`  ✓ ${name} ${s.letter} (الدالة غير جاهزة، ولّد الشعار لاحقاً من اللوحة)`);
      }
    }
  }

  // 4. shared subjects
  for (const sub of SUBJECTS) {
    for (const level of sub.levels) {
      const exists = await findOne(TABLES.subjects, [Query.equal("name", sub.name), Query.equal("level", level), Query.equal("stream", sub.stream)]);
      if (exists) continue;
      await db.createRow({ databaseId: DATABASE_ID, tableId: TABLES.subjects, rowId: ID.unique(), data: { name: sub.name, level, stream: sub.stream } });
    }
  }
  console.log("✓ قائمة المواد");

  // 5. sample questions in the shared bank (schoolId = null)
  const { rows: allSubjects } = await db.listRows<{ $id: string; name: string; level: number; stream: Stream } & Models.Row>({
    databaseId: DATABASE_ID,
    tableId: TABLES.subjects,
    queries: [Query.limit(500)],
  });
  const existing = new Set<string>();
  let cursor: string | undefined;
  for (;;) {
    const { rows } = await db.listRows<{ text: string } & Models.Row>({
      databaseId: DATABASE_ID,
      tableId: TABLES.questions,
      queries: [Query.isNull("schoolId"), Query.select(["$id", "text"]), Query.limit(500), ...(cursor ? [Query.cursorAfter(cursor)] : [])],
    });
    rows.forEach((r) => existing.add(questionKey(r.text)));
    if (rows.length < 500) break;
    cursor = rows[rows.length - 1].$id;
  }
  let added = 0;
  for (const q of SAMPLE_QUESTIONS) {
    if (existing.has(questionKey(q.text))) continue;
    const subject = q.subject && allSubjects.find((s) => s.name === q.subject!.name && s.level === q.subject!.level && s.stream === q.subject!.stream);
    if (q.subject && !subject) {
      console.log(`  ! المادة ${q.subject.name} غير موجودة، تخطيت: ${q.text}`);
      continue;
    }
    await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.questions,
      rowId: ID.unique(),
      data: {
        type: q.type,
        subjectId: subject ? subject.$id : null,
        chapter: q.chapter ?? null,
        category: q.category ?? null,
        level: subject ? subject.level : null,
        stream: subject ? subject.stream : null,
        text: q.text,
        options: q.options,
        correctIndex: q.answer,
        difficulty: q.difficulty,
        timeLimit: sampleTime(q),
        points: samplePoints(q),
        mediaFileId: null,
        schoolId: null,
      },
      permissions: globalQuestionPermissions(),
    });
    added++;
  }
  console.log(`✓ الأسئلة النموذجية: أُضيف ${added} سؤال إلى البنك العام`);
  console.log(`\n✓ تمت البيانات التجريبية. ادخل بالبريد ${ADMIN_EMAIL}`);
}

main().catch((e) => {
  console.error("✗ فشل:", e instanceof AppwriteException ? `${e.code} ${e.type}: ${e.message}` : e);
  process.exit(1);
});
