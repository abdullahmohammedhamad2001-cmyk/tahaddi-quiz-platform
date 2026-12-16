"use server";

import { revalidatePath } from "next/cache";
import { ID, Query } from "node-appwrite";
import { createAdminClient } from "@/lib/appwrite/server";
import { getSchoolContext } from "@/lib/auth";
import { arabicError } from "@/lib/errors";
import { fieldErrors, teacherSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

/**
 * The school admin adds a teacher with a starting password and hands it over
 * in person. No invitation email is needed, and the teacher can sign in at once.
 */
export async function addTeacher(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await getSchoolContext();
  if (!ctx.school || !ctx.isSchoolAdmin) return { error: "إضافة المعلمين لمدير المدرسة فقط" };

  const parsed = teacherSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { name, email, password, role } = parsed.data;

  const { users, teams } = await createAdminClient();
  try {
    const { users: found } = await users.list({ queries: [Query.equal("email", email), Query.limit(1)] });
    let userId = found[0]?.$id;
    if (!userId) {
      const u = await users.create({ userId: ID.unique(), email, password, name });
      userId = u.$id;
    }
    await teams.createMembership({ teamId: ctx.school.teamId, roles: [role], userId });
  } catch (e) {
    return { error: arabicError(e, "تعذر إضافة المعلم") };
  }
  revalidatePath("/dashboard/teachers");
  return {
    ok: true,
    message: found(email, role),
  };
}

function found(email: string, role: string) {
  return role === "admin"
    ? `تمت إضافة ${email} كمدير مدرسة`
    : `تمت إضافة ${email}. إذا كان الحساب جديداً فكلمة المرور هي التي كتبتها.`;
}

export async function removeMember(membershipId: string): Promise<ActionState> {
  const ctx = await getSchoolContext();
  if (!ctx.school || !ctx.isSchoolAdmin) return { error: "لمدير المدرسة فقط" };

  const { teams } = await createAdminClient();
  try {
    const m = await teams.getMembership({ teamId: ctx.school.teamId, membershipId });
    if (m.userId === ctx.user.id) return { error: "لا تستطيع حذف نفسك" };
    if (m.roles.includes("owner")) return { error: "لا يمكن حذف مالك المدرسة" };
    await teams.deleteMembership({ teamId: ctx.school.teamId, membershipId });
  } catch (e) {
    return { error: arabicError(e, "تعذر الحذف") };
  }
  revalidatePath("/dashboard/teachers");
  return { ok: true, message: "تم حذف العضو من المدرسة" };
}
