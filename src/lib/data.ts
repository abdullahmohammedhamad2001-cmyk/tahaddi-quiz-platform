import "server-only";
import { Query } from "node-appwrite";
import { createSessionClient } from "./appwrite/server";
import { DATABASE_ID, TABLES } from "./appwrite/ids";
import type { Grade, Member, Section } from "./types";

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
  const s = (await createSessionClient())!;
  const { memberships } = await s.teams.listMemberships({ teamId, queries: [Query.limit(200)] });
  return memberships.map((m) => ({
    membershipId: m.$id,
    userId: m.userId,
    name: m.userName,
    email: m.userEmail,
    roles: m.roles,
    confirmed: m.confirm,
  }));
}
