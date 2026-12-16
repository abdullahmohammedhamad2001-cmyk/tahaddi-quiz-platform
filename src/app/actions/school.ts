"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { createAdminClient } from "@/lib/appwrite/server";
import { BUCKETS, DATABASE_ID, SCHOOL_ROLES, TABLES } from "@/lib/appwrite/ids";
import { schoolFilePermissions, schoolScopedPermissions } from "@/lib/appwrite/permissions";
import { getSchoolContext } from "@/lib/auth";
import { arabicError } from "@/lib/errors";
import { fieldErrors, readImageFile, schoolSchema } from "@/lib/validation";
import type { ActionState, School } from "@/lib/types";

async function uploadLogo(file: File, teamId: string) {
  const { storage } = await createAdminClient();
  const buf = Buffer.from(await file.arrayBuffer());
  const created = await storage.createFile({
    bucketId: BUCKETS.schoolLogos,
    fileId: ID.unique(),
    file: InputFile.fromBuffer(buf, file.name || "logo.png"),
    permissions: schoolFilePermissions(teamId),
  });
  return created.$id;
}

/** Onboarding: a signed-in user without a school creates one and becomes its admin. */
export async function createSchool(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await getSchoolContext();
  if (ctx.school) return { error: "لديك مدرسة مسجّلة من قبل" };

  const parsed = schoolSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const logo = readImageFile(formData.get("logo"));
  if (logo.error) return { fieldErrors: { logo: [logo.error] } };

  const { teams, db } = await createAdminClient();
  let teamId: string | null = null;
  try {
    const team = await teams.create({ teamId: ID.unique(), name: parsed.data.name });
    teamId = team.$id;
    // created with the API key, so the membership is confirmed right away
    await teams.createMembership({ teamId, roles: ["owner", SCHOOL_ROLES.admin], userId: ctx.user.id });

    const logoFileId = logo.file ? await uploadLogo(logo.file, teamId) : null;

    await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.schools,
      rowId: ID.unique(),
      data: { ...parsed.data, logoFileId, teamId, createdBy: ctx.user.id },
      permissions: schoolScopedPermissions(teamId),
    });
  } catch (e) {
    if (teamId) await teams.delete({ teamId }).catch(() => {});
    return { error: arabicError(e, "تعذر إنشاء المدرسة") };
  }
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/grades");
}

export async function updateSchool(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await getSchoolContext();
  if (!ctx.school || !ctx.isSchoolAdmin) return { error: "تعديل المدرسة لمدير المدرسة فقط" };
  const school: School = ctx.school;

  const parsed = schoolSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const logo = readImageFile(formData.get("logo"));
  if (logo.error) return { fieldErrors: { logo: [logo.error] } };

  const { db, storage, teams } = await createAdminClient();
  try {
    let logoFileId = school.logoFileId;
    if (logo.file) {
      logoFileId = await uploadLogo(logo.file, school.teamId);
      if (school.logoFileId) {
        await storage.deleteFile({ bucketId: BUCKETS.schoolLogos, fileId: school.logoFileId }).catch(() => {});
      }
    }
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.schools,
      rowId: school.$id,
      data: { ...parsed.data, logoFileId },
    });
    if (parsed.data.name !== school.name) {
      await teams.updateName({ teamId: school.teamId, name: parsed.data.name }).catch(() => {});
    }
  } catch (e) {
    return { error: arabicError(e, "تعذر حفظ بيانات المدرسة") };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "تم حفظ بيانات المدرسة" };
}
