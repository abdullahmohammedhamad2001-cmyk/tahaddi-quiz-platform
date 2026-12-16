"use server";

import { revalidatePath } from "next/cache";
import { ID, Query, type Models } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { z } from "zod";
import { createAdminClient } from "@/lib/appwrite/server";
import { BUCKETS, DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { globalQuestionPermissions, questionFilePermissions, schoolQuestionPermissions } from "@/lib/appwrite/permissions";
import { getSchoolContext } from "@/lib/auth";
import { MAX_IMPORT_ROWS } from "@/lib/constants";
import { arabicError } from "@/lib/errors";
import {
  IMPORT_FIELDS,
  canEditQuestion,
  importRowToQuestion,
  pickBank,
  questionFromForm,
  questionKey,
  questionSchema,
  type ImportRow,
} from "@/lib/questions";
import { fieldErrors, readImageFile } from "@/lib/validation";
import type { ActionState, ImportReport, Question, Subject } from "@/lib/types";

async function who() {
  const ctx = await getSchoolContext();
  return {
    ctx,
    who: { schoolId: ctx.school?.$id ?? null, isTeacher: ctx.isTeacher, isSuperAdmin: ctx.user.isSuperAdmin },
  };
}

async function allSubjects() {
  const { db } = await createAdminClient();
  const { rows } = await db.listRows<Subject>({ databaseId: DATABASE_ID, tableId: TABLES.subjects, queries: [Query.limit(500)] });
  return rows;
}

async function uploadMedia(file: File, teamId: string | null) {
  const { storage } = await createAdminClient();
  const stored = await storage.createFile({
    bucketId: BUCKETS.questionMedia,
    fileId: ID.unique(),
    file: InputFile.fromBuffer(Buffer.from(await file.arrayBuffer()), file.name || "image.png"),
    permissions: questionFilePermissions(teamId),
  });
  return stored.$id;
}

const done = () => revalidatePath("/dashboard/questions", "layout");

export async function createQuestion(_: ActionState, formData: FormData): Promise<ActionState> {
  const { ctx, who: w } = await who();
  const bank = pickBank(formData.get("bank"), w);
  if (!bank) return { error: "إضافة الأسئلة للمعلمين ومدير المدرسة فقط" };

  const parsed = questionSchema(await allSubjects()).safeParse(questionFromForm(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const media = readImageFile(formData.get("media"));
  if (media.error) return { fieldErrors: { media: [media.error] } };

  const teamId = bank === "school" ? ctx.school!.teamId : null;
  try {
    const mediaFileId = media.file ? await uploadMedia(media.file, teamId) : null;
    const { db } = await createAdminClient();
    await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.questions,
      rowId: ID.unique(),
      data: { ...parsed.data, mediaFileId, schoolId: bank === "school" ? ctx.school!.$id : null },
      permissions: teamId ? schoolQuestionPermissions(teamId) : globalQuestionPermissions(),
    });
  } catch (e) {
    return { error: arabicError(e, "تعذر حفظ السؤال") };
  }
  done();
  return { ok: true, message: bank === "global" ? "أُضيف السؤال إلى البنك العام" : "أُضيف السؤال إلى بنك المدرسة" };
}

export async function updateQuestion(_: ActionState, formData: FormData): Promise<ActionState> {
  const { ctx, who: w } = await who();
  const id = String(formData.get("questionId") || "");
  const { db, storage } = await createAdminClient();
  let question: Question;
  try {
    question = await db.getRow<Question>({ databaseId: DATABASE_ID, tableId: TABLES.questions, rowId: id });
  } catch (e) {
    return { error: arabicError(e, "السؤال غير موجود") };
  }
  if (!canEditQuestion(question, w)) return { error: "ليست لديك صلاحية على هذا السؤال" };

  const parsed = questionSchema(await allSubjects()).safeParse(questionFromForm(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const media = readImageFile(formData.get("media"));
  if (media.error) return { fieldErrors: { media: [media.error] } };
  const removeMedia = formData.get("removeMedia") === "on";

  try {
    let mediaFileId = question.mediaFileId;
    if (media.file || removeMedia) {
      mediaFileId = media.file ? await uploadMedia(media.file, question.schoolId ? (ctx.school?.teamId ?? null) : null) : null;
      if (question.mediaFileId) await storage.deleteFile({ bucketId: BUCKETS.questionMedia, fileId: question.mediaFileId }).catch(() => {});
    }
    await db.updateRow({ databaseId: DATABASE_ID, tableId: TABLES.questions, rowId: id, data: { ...parsed.data, mediaFileId } });
  } catch (e) {
    return { error: arabicError(e, "تعذر حفظ السؤال") };
  }
  done();
  return { ok: true, message: "تم حفظ التعديل" };
}

export async function deleteQuestion(id: string): Promise<ActionState> {
  const { who: w } = await who();
  const { db, storage } = await createAdminClient();
  try {
    const question = await db.getRow<Question>({ databaseId: DATABASE_ID, tableId: TABLES.questions, rowId: id });
    if (!canEditQuestion(question, w)) return { error: "ليست لديك صلاحية على هذا السؤال" };
    await db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.questions, rowId: id });
    if (question.mediaFileId) await storage.deleteFile({ bucketId: BUCKETS.questionMedia, fileId: question.mediaFileId }).catch(() => {});
  } catch (e) {
    return { error: arabicError(e, "تعذر حذف السؤال") };
  }
  done();
  return { ok: true, message: "تم حذف السؤال" };
}

const importPayload = z.object({
  bank: z.enum(["school", "global"]).optional(),
  rows: z
    .array(
      z.object({
        row: z.number().int().min(1).max(100000),
        values: z.partialRecord(z.enum(IMPORT_FIELDS), z.string().max(2000)),
      }),
    )
    .max(MAX_IMPORT_ROWS),
});

/** Existing question texts in one bank, for skipping duplicates. */
async function existingKeys(schoolId: string | null) {
  const { db } = await createAdminClient();
  const keys = new Set<string>();
  let cursor: string | undefined;
  for (let i = 0; i < 40; i++) {
    const { rows } = await db.listRows<Models.Row & { text: string }>({
      databaseId: DATABASE_ID,
      tableId: TABLES.questions,
      queries: [
        schoolId ? Query.equal("schoolId", schoolId) : Query.isNull("schoolId"),
        Query.select(["$id", "text"]),
        Query.limit(500),
        ...(cursor ? [Query.cursorAfter(cursor)] : []),
      ],
    });
    rows.forEach((r) => keys.add(questionKey(r.text)));
    if (rows.length < 500) break;
    cursor = rows[rows.length - 1].$id;
  }
  return keys;
}

/**
 * Stores the valid rows of an Excel/CSV file. Every row is checked again here
 * (the browser check is only a preview); bad rows and duplicates are reported.
 */
export async function importQuestions(payload: { bank?: "school" | "global"; rows: ImportRow[] }): Promise<ImportReport> {
  const empty: ImportReport = { imported: 0, duplicates: [], errors: [] };
  const input = importPayload.safeParse(payload);
  if (!input.success) return { ...empty, error: `الملف أكبر من المسموح (${MAX_IMPORT_ROWS} سؤال كحد أعلى) أو تالف` };

  const { ctx, who: w } = await who();
  const bank = pickBank(input.data.bank, w);
  if (!bank) return { ...empty, error: "استيراد الأسئلة للمعلمين ومدير المدرسة فقط" };
  const schoolId = bank === "school" ? ctx.school!.$id : null;
  const teamId = bank === "school" ? ctx.school!.teamId : null;

  const report: ImportReport = { ...empty };
  try {
    const subjects = await allSubjects();
    const seen = await existingKeys(schoolId);
    const toCreate: object[] = [];
    for (const row of input.data.rows as ImportRow[]) {
      const result = importRowToQuestion(row, subjects);
      if (!result.ok) {
        report.errors.push({ row: row.row, messages: result.messages });
        continue;
      }
      const key = questionKey(result.data.text);
      if (seen.has(key)) {
        report.duplicates.push(row.row);
        continue;
      }
      seen.add(key);
      toCreate.push({
        $id: ID.unique(),
        $permissions: teamId ? schoolQuestionPermissions(teamId) : globalQuestionPermissions(),
        ...result.data,
        mediaFileId: null,
        schoolId,
      });
    }
    const { db } = await createAdminClient();
    for (let i = 0; i < toCreate.length; i += 100) {
      const chunk = toCreate.slice(i, i + 100);
      await db.createRows({ databaseId: DATABASE_ID, tableId: TABLES.questions, rows: chunk });
      report.imported += chunk.length;
    }
  } catch (e) {
    done();
    return { ...report, error: `${report.imported > 0 ? `حُفظ ${report.imported} سؤال ثم توقف الاستيراد. ` : ""}${arabicError(e, "تعذر حفظ الأسئلة")}` };
  }
  done();
  return { ...report, ok: true };
}
