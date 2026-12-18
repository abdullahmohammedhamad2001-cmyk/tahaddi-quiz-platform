"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { pendingSchoolPermissions, schoolScopedPermissions } from "@/lib/appwrite/permissions";
import { mailSchoolDecision } from "@/lib/school-review-mail";
import type { ActionState, School } from "@/lib/types";

/**
 * Platform owner only: approve or refuse a school that registered.
 * Approval gives the school's admins back the right to edit their row;
 * a refused school stays read-only and locked out.
 */
async function review(schoolId: string, approve: boolean): Promise<ActionState> {
  const me = await requireUser();
  if (!me.isSuperAdmin) return { error: "ليست لديك صلاحية لهذا الإجراء" };

  const { db } = await createAdminClient();
  let school: School;
  try {
    school = await db.getRow<School>({ databaseId: DATABASE_ID, tableId: TABLES.schools, rowId: schoolId });
  } catch {
    return { error: "ما لقيت هذه المدرسة" };
  }
  try {
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.schools,
      rowId: schoolId,
      data: { status: approve ? "approved" : "rejected", reviewedAt: new Date().toISOString() },
      permissions: approve ? schoolScopedPermissions(school.teamId) : pendingSchoolPermissions(school.teamId),
    });
  } catch {
    return { error: "تعذّر حفظ القرار، حاول مرة ثانية" };
  }
  await mailSchoolDecision(school, approve);
  revalidatePath("/admin");
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: approve ? `تمت الموافقة على ${school.name}` : `تم رفض ${school.name}` };
}

export async function approveSchool(schoolId: string): Promise<ActionState> {
  return review(schoolId, true);
}

export async function rejectSchool(schoolId: string): Promise<ActionState> {
  return review(schoolId, false);
}
