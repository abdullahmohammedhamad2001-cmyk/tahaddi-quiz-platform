"use server";

import { ID } from "node-appwrite";
import { createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { demoRequestSchema, fieldErrors } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

/** Landing page form: saves a demo request for the platform owner to follow up. */
export async function requestDemo(_: ActionState, formData: FormData): Promise<ActionState> {
  // Bots fill every field, people never see this one.
  if (String(formData.get("website") ?? "").trim()) return { ok: true, message: "وصل طلبك، سنتواصل معك قريباً." };

  const parsed = demoRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  try {
    const { db } = await createAdminClient();
    await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.demoRequests,
      rowId: ID.unique(),
      data: { ...parsed.data, email: parsed.data.email || null, governorate: parsed.data.governorate || null, message: parsed.data.message || null, status: "new" },
    });
  } catch {
    return { error: "تعذّر إرسال الطلب الآن، حاول بعد قليل." };
  }
  return { ok: true, message: "وصل طلبك، سنتواصل معك قريباً." };
}
