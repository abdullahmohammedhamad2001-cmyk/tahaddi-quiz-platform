import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { Query } from "node-appwrite";
import { createSessionClient } from "./appwrite/server";
import { isPhoneEmail } from "./identity";
import { DATABASE_ID, SCHOOL_ROLES, SUPER_ADMIN_LABEL, TABLES } from "./appwrite/ids";
import { schoolApproved, type CurrentUser, type School } from "./types";

/** The signed-in user, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await createSessionClient();
  if (!session) return null;
  try {
    const u = await session.account.get();
    return {
      id: u.$id,
      name: u.name,
      email: u.email,
      isSuperAdmin: u.labels.includes(SUPER_ADMIN_LABEL),
      needsEmailCode: Boolean(u.email) && !u.emailVerification && !isPhoneEmail(u.email),
    };
  } catch {
    return null;
  }
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.needsEmailCode) redirect("/verify-email");
  return user;
}

export type SchoolContext = {
  user: CurrentUser;
  school: School | null;
  roles: string[];
  isSchoolAdmin: boolean;
  isTeacher: boolean;
  /** A school still waiting for (or refused by) the platform review: its members can't use it yet. */
  pendingSchool: School | null;
};

/**
 * The user's school (one Appwrite Team per school) and their role in it.
 * Reads go through the user's own session, so Appwrite only returns rows
 * this user is allowed to see.
 */
export const getSchoolContext = cache(async (): Promise<SchoolContext> => {
  const user = await requireUser();
  const session = (await createSessionClient())!;

  const { teams } = await session.teams.list({ queries: [Query.limit(25)] });
  for (const team of teams) {
    const { rows } = await session.db.listRows<School>({
      databaseId: DATABASE_ID,
      tableId: TABLES.schools,
      queries: [Query.equal("teamId", team.$id), Query.limit(1)],
    });
    const school = rows[0];
    if (!school) continue;

    const { memberships } = await session.teams.listMemberships({
      teamId: team.$id,
      queries: [Query.equal("userId", user.id), Query.limit(1)],
    });
    const roles = memberships[0]?.roles ?? [];
    const isSchoolAdmin = roles.includes(SCHOOL_ROLES.admin) || roles.includes("owner");
    // Until the platform owner approves it, the school counts as not there:
    // every page and action that needs a school is closed to it.
    if (!schoolApproved(school) && !user.isSuperAdmin) {
      return { user, school: null, roles: [], isSchoolAdmin: false, isTeacher: false, pendingSchool: school };
    }
    return {
      user,
      school,
      roles,
      isSchoolAdmin,
      isTeacher: isSchoolAdmin || roles.includes(SCHOOL_ROLES.teacher),
      pendingSchool: null,
    };
  }
  return { user, school: null, roles: [], isSchoolAdmin: false, isTeacher: false, pendingSchool: null };
});

export async function requireSchool() {
  const ctx = await getSchoolContext();
  if (!ctx.school) redirect("/dashboard");
  return ctx as SchoolContext & { school: School };
}

export async function requireSchoolAdmin() {
  const ctx = await requireSchool();
  if (!ctx.isSchoolAdmin) redirect("/dashboard");
  return ctx;
}

/** The question bank: a school's teachers and admins, and the platform owner. */
export async function requireQuestionAccess() {
  const ctx = await getSchoolContext();
  if (!((ctx.school && ctx.isTeacher) || ctx.user.isSuperAdmin)) redirect("/dashboard");
  return {
    ctx,
    who: { schoolId: ctx.school?.$id ?? null, isTeacher: ctx.isTeacher, isSuperAdmin: ctx.user.isSuperAdmin },
  };
}
