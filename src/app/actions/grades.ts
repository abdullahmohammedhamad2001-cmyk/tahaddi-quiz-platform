"use server";

import { revalidatePath } from "next/cache";
import { ID, Query } from "node-appwrite";
import { createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { schoolScopedPermissions } from "@/lib/appwrite/permissions";
import { getSchoolContext } from "@/lib/auth";
import { arabicError } from "@/lib/errors";
import { fieldErrors, gradeSchema } from "@/lib/validation";
import type { ActionState, Grade } from "@/lib/types";

export async function createGrade(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await getSchoolContext();
  if (!ctx.school || !ctx.isSchoolAdmin) return { error: "إضافة الصفوف لمدير المدرسة فقط" };

  const parsed = gradeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  try {
    const { db } = await createAdminClient();
    await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.grades,
      rowId: ID.unique(),
      data: { ...parsed.data, schoolId: ctx.school.$id },
      permissions: schoolScopedPermissions(ctx.school.teamId),
    });
  } catch (e) {
    return { error: arabicError(e, "تعذر إضافة الصف") };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `تمت إضافة ${parsed.data.name}` };
}

export async function deleteGrade(gradeId: string): Promise<ActionState> {
  const ctx = await getSchoolContext();
  if (!ctx.school || !ctx.isSchoolAdmin) return { error: "حذف الصفوف لمدير المدرسة فقط" };

  const { db } = await createAdminClient();
  try {
    const grade = await db.getRow<Grade>({ databaseId: DATABASE_ID, tableId: TABLES.grades, rowId: gradeId });
    if (grade.schoolId !== ctx.school.$id) return { error: "هذا الصف لا يتبع مدرستك" };

    const { total } = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.sections,
      queries: [Query.equal("gradeId", gradeId), Query.limit(1)],
    });
    if (total > 0) return { error: "احذف شعب هذا الصف أولاً" };

    await db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.grades, rowId: gradeId });
  } catch (e) {
    return { error: arabicError(e, "تعذر حذف الصف") };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "تم حذف الصف" };
}
