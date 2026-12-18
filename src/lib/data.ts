import "server-only";
import { Query } from "node-appwrite";
import { createAdminClient, createSessionClient } from "./appwrite/server";
import { DATABASE_ID, TABLES } from "./appwrite/ids";
import { QUESTIONS_PER_PAGE } from "./constants";
import type { QuestionFilters } from "./questions";
import type { Grade, Member, Question, Section, Subject } from "./types";

export type { Member };

// All reads use the signed-in user's session: Appwrite returns only rows
// whose permissions include this user's team, so one school never sees another.

export async function listGrades(schoolId: string) {
  const s = (await createSessionClient())!;
  const { rows } = await s.db.listRows<Grade>({
    databaseId: DATABASE_ID,
    tableId: TABLES.grades,
    queries: [Query.equal("schoolId", schoolId), Query.orderAsc("level"), Query.limit(200)],
  });
  return rows;
}

export async function listSections(schoolId: string) {
  const s = (await createSessionClient())!;
  const { rows } = await s.db.listRows<Section>({
    databaseId: DATABASE_ID,
    tableId: TABLES.sections,
    queries: [Query.equal("schoolId", schoolId), Query.orderAsc("letter"), Query.limit(500)],
  });
  return rows;
}


export async function listMembers(teamId: string): Promise<Member[]> {
  // The session call proves the caller belongs to this team. Appwrite hides
  // other members' names and emails from a session, so fill them in with the
  // admin client for exactly these members.
  const s = (await createSessionClient())!;
  const { memberships } = await s.teams.listMemberships({ teamId, queries: [Query.limit(200)] });
  const { users } = await createAdminClient();
  return Promise.all(
    memberships.map(async (m) => {
      let name = m.userName;
      let email = m.userEmail;
      if (!name || !email) {
        try {
          const u = await users.get({ userId: m.userId });
          name = name || u.name;
          email = email || u.email;
        } catch {
          // keep what the membership gave
        }
      }
      return {
        membershipId: m.$id,
        userId: m.userId,
        name,
        email,
        roles: m.roles,
        confirmed: m.confirm,
      };
    }),
  );
}

export async function listSubjects() {
  const s = (await createSessionClient())!;
  const { rows } = await s.db.listRows<Subject>({
    databaseId: DATABASE_ID,
    tableId: TABLES.subjects,
    queries: [Query.orderAsc("level"), Query.orderAsc("name"), Query.limit(500)],
  });
  return rows;
}

/**
 * One page of questions this user can see: the school's own bank plus the
 * shared bank (schoolId = null), narrowed by the filters.
 */
export async function listQuestions(schoolId: string | null, f: QuestionFilters) {
  const s = (await createSessionClient())!;
  const q: string[] = [];
  if (schoolId && f.bank === "school") q.push(Query.equal("schoolId", schoolId));
  else if (!schoolId || f.bank === "global") q.push(Query.isNull("schoolId"));
  else q.push(Query.or([Query.equal("schoolId", schoolId), Query.isNull("schoolId")]));
  if (f.type) q.push(Query.equal("type", f.type));
  if (f.subjectId) q.push(Query.equal("subjectId", f.subjectId));
  if (f.chapter) q.push(Query.equal("chapter", f.chapter));
  if (f.category) q.push(Query.equal("category", f.category));
  if (f.level) q.push(Query.equal("level", f.level));
  if (f.stream) q.push(Query.equal("stream", f.stream));
  if (f.difficulty) q.push(Query.equal("difficulty", f.difficulty));
  if (f.q) q.push(Query.contains("text", f.q));
  q.push(Query.orderDesc("$createdAt"), Query.limit(QUESTIONS_PER_PAGE), Query.offset((f.page - 1) * QUESTIONS_PER_PAGE));
  const { rows, total } = await s.db.listRows<Question>({ databaseId: DATABASE_ID, tableId: TABLES.questions, queries: q });
  return { rows, total };
}

export async function getQuestion(id: string) {
  const s = (await createSessionClient())!;
  try {
    return await s.db.getRow<Question>({ databaseId: DATABASE_ID, tableId: TABLES.questions, rowId: id });
  } catch {
    return null;
  }
}
