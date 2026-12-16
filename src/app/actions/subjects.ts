"use server";

import { revalidatePath } from "next/cache";
import { ID, Query } from "node-appwrite";
import { createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { getCurrentUser } from "@/lib/auth";
import { arabicError } from "@/lib/errors";
import { fieldErrors, subjectSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

// The subjects list is shared by every school, so only the platform owner edits it.

export async function createSubject(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user?.isSuperAdmin) return { error: "تعديل قائمة المواد لصاحب المنصة فقط" };
  const parsed = subjectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { db } = await createAdminClient();
  try {
    const { total } = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.subjects,
      queries: [Query.equal("name", parsed.data.name), Query.equal("level", parsed.data.level), Query.equal("stream", parsed.data.stream), Query.limit(1)],
    });
    if (total > 0) return { error: "هذه المادة موجودة لهذا الصف والفرع" };
    await db.createRow({ databaseId: DATABASE_ID, tableId: TABLES.subjects, rowId: ID.unique(), data: parsed.data });
  } catch (e) {
    return { error: arabicError(e, "تعذر إضافة المادة") };
  }
  revalidatePath("/admin");
  revalidatePath("/dashboard/questions", "layout");
  return { ok: true, message: "أُضيفت المادة" };
}

export async function deleteSubject(subjectId: string): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user?.isSuperAdmin) return { error: "لصاحب المنصة فقط" };
  const { db } = await createAdminClient();
  try {
    const { total } = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.questions,
      queries: [Query.equal("subjectId", subjectId), Query.limit(1)],
    });
    if (total > 0) return { error: `المادة مستخدمة في ${total} سؤال، احذفها أو انقلها أولاً` };
    await db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.subjects, rowId: subjectId });
  } catch (e) {
    return { error: arabicError(e, "تعذر حذف المادة") };
  }
  revalidatePath("/admin");
  return { ok: true, message: "حُذفت المادة" };
}
