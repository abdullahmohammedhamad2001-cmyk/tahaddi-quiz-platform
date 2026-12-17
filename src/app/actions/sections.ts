"use server";

import { revalidatePath } from "next/cache";
import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { createAdminClient } from "@/lib/appwrite/server";
import { BUCKETS, DATABASE_ID, FUNCTIONS, TABLES } from "@/lib/appwrite/ids";
import { schoolFilePermissions, schoolScopedPermissions } from "@/lib/appwrite/permissions";
import { getSchoolContext } from "@/lib/auth";
import { arabicError } from "@/lib/errors";
import { fieldErrors, readImageFile, sectionSchema, sectionUpdateSchema } from "@/lib/validation";
import type { ActionState, Grade, Section } from "@/lib/types";
import { cleanParticipants, MAX_PARTICIPANTS } from "@/lib/participants";

async function adminContext() {
  const ctx = await getSchoolContext();
  if (!ctx.school || !ctx.isSchoolAdmin) return null;
  return ctx as typeof ctx & { school: NonNullable<typeof ctx.school> };
}

async function getOwnSection(sectionId: string, schoolId: string) {
  const { db } = await createAdminClient();
  const section = await db.getRow<Section>({ databaseId: DATABASE_ID, tableId: TABLES.sections, rowId: sectionId });
  if (section.schoolId !== schoolId) throw new Error("NOT_OWN");
  return section;
}

/** Runs the Appwrite Function that renders the tinted shield and stores it. */
async function runLogoFunction(sectionId: string): Promise<string | null> {
  const { functions } = await createAdminClient();
  const exec = await functions.createExecution({
    functionId: FUNCTIONS.generateSectionLogo,
    body: JSON.stringify({ sectionId }),
    async: false,
  });
  if (exec.responseStatusCode !== 200) return null;
  try {
    const body = JSON.parse(exec.responseBody) as { ok?: boolean; fileId?: string };
    return body.ok && body.fileId ? body.fileId : null;
  } catch {
    return null;
  }
}

export async function createSection(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return { error: "إضافة الشعب لمدير المدرسة فقط" };

  const parsed = sectionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const { db } = await createAdminClient();
  let sectionId: string;
  try {
    const grade = await db.getRow<Grade>({ databaseId: DATABASE_ID, tableId: TABLES.grades, rowId: parsed.data.gradeId });
    if (grade.schoolId !== ctx.school.$id) return { error: "هذا الصف لا يتبع مدرستك" };

    const displayName = parsed.data.displayName || `${grade.name} - شعبة ${parsed.data.letter}`;
    const row = await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.sections,
      rowId: ID.unique(),
      data: {
        schoolId: ctx.school.$id,
        gradeId: grade.$id,
        letter: parsed.data.letter,
        color: parsed.data.color,
        displayName,
      },
      permissions: schoolScopedPermissions(ctx.school.teamId),
    });
    sectionId = row.$id;
  } catch (e) {
    return { error: arabicError(e, "تعذر إضافة الشعبة (ربما الحرف مستخدم في هذا الصف)") };
  }

  revalidatePath("/dashboard", "layout");
  try {
    const fileId = await runLogoFunction(sectionId);
    if (!fileId) return { ok: true, message: "أُضيفت الشعبة، لكن توليد الشعار لم ينجح. جرّب زر إعادة التوليد." };
  } catch (e) {
    return { ok: true, message: `أُضيفت الشعبة. ${arabicError(e, "توليد الشعار لم ينجح، جرّب زر إعادة التوليد.")}` };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "أُضيفت الشعبة وتم توليد شعارها" };
}

export async function updateSection(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return { error: "تعديل الشعب لمدير المدرسة فقط" };
  const parsed = sectionUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const { db } = await createAdminClient();
  try {
    const section = await getOwnSection(parsed.data.sectionId, ctx.school.$id);
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.sections,
      rowId: section.$id,
      data: { color: parsed.data.color, displayName: parsed.data.displayName },
    });
  } catch (e) {
    return { error: arabicError(e, "تعذر حفظ الشعبة") };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "تم الحفظ. اضغط إعادة التوليد إذا غيّرت اللون." };
}

export async function regenerateSectionLogo(sectionId: string): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return { error: "لمدير المدرسة فقط" };
  try {
    await getOwnSection(sectionId, ctx.school.$id);
    const fileId = await runLogoFunction(sectionId);
    if (!fileId) return { error: "توليد الشعار لم ينجح. راجع سجل الدالة في Appwrite." };
  } catch (e) {
    return { error: arabicError(e, "تعذر توليد الشعار") };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "تم توليد الشعار" };
}

export async function replaceSectionLogo(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return { error: "لمدير المدرسة فقط" };
  const sectionId = String(formData.get("sectionId") || "");
  const logo = readImageFile(formData.get("logo"));
  if (logo.error) return { error: logo.error };
  if (!logo.file) return { error: "اختر صورة الشعار" };

  const { db, storage } = await createAdminClient();
  try {
    const section = await getOwnSection(sectionId, ctx.school.$id);
    const file = await storage.createFile({
      bucketId: BUCKETS.sectionLogos,
      fileId: ID.unique(),
      file: InputFile.fromBuffer(Buffer.from(await logo.file.arrayBuffer()), logo.file.name || "logo.png"),
      permissions: schoolFilePermissions(ctx.school.teamId),
    });
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.sections,
      rowId: section.$id,
      data: { logoFileId: file.$id, logoSource: "manual" },
    });
    if (section.logoFileId) {
      await storage.deleteFile({ bucketId: BUCKETS.sectionLogos, fileId: section.logoFileId }).catch(() => {});
    }
  } catch (e) {
    return { error: arabicError(e, "تعذر رفع الشعار") };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "تم استبدال الشعار" };
}

export async function deleteSection(sectionId: string): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return { error: "لمدير المدرسة فقط" };
  const { db, storage } = await createAdminClient();
  try {
    const section = await getOwnSection(sectionId, ctx.school.$id);
    await db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.sections, rowId: section.$id });
    if (section.logoFileId) {
      await storage.deleteFile({ bucketId: BUCKETS.sectionLogos, fileId: section.logoFileId }).catch(() => {});
    }
  } catch (e) {
    return { error: arabicError(e, "تعذر حذف الشعبة") };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "تم حذف الشعبة" };
}

/** Saves the list of students who play for a section (names and boy/girl). */
export async function saveParticipants(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return { error: "تعديل المشاركين لمدير المدرسة فقط" };
  const sectionId = String(formData.get("sectionId") || "");
  let list;
  try {
    list = cleanParticipants(JSON.parse(String(formData.get("participants") || "[]")));
  } catch {
    return { error: "تعذر قراءة الأسماء" };
  }
  if (list.length > MAX_PARTICIPANTS) return { error: `الحد الأعلى ${MAX_PARTICIPANTS} مشاركاً` };

  const { db } = await createAdminClient();
  try {
    const section = await getOwnSection(sectionId, ctx.school.$id);
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.sections,
      rowId: section.$id,
      data: { participants: JSON.stringify(list) },
    });
  } catch (e) {
    return { error: arabicError(e, "تعذر حفظ المشاركين") };
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath("/");
  return { ok: true, message: list.length ? `تم حفظ ${list.length} مشاركين` : "تم مسح قائمة المشاركين" };
}
