"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { sendDirectEmail } from "@/lib/direct-email";
import { emailHtml } from "@/lib/notify";
import { SITE } from "@/lib/site";
import { fieldErrors } from "@/lib/validation";
import type { ActionState, DemoRequest } from "@/lib/types";

const replySchema = z.object({
  body: z.string().trim().min(2, "اكتب نص الرد").max(5000, "النص طويل"),
});

/** Platform owner only: emails a reply to whoever sent a demo request, from the platform's domain. */
export async function replyToDemoRequest(requestId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireUser();
  if (!me.isSuperAdmin) return { error: "ليست لديك صلاحية لهذا الإجراء" };
  const parsed = replySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const { db } = await createAdminClient();
  let request: DemoRequest;
  try {
    request = await db.getRow<DemoRequest>({ databaseId: DATABASE_ID, tableId: TABLES.demoRequests, rowId: requestId });
  } catch {
    return { error: "ما لقيت هذا الطلب" };
  }
  if (!request.email) return { error: "صاحب الطلب ما كتب بريده، تواصل معه على الهاتف" };

  const first = request.name.split(" ")[0] || request.name;
  try {
    const sent = await sendDirectEmail(
      request.email,
      `رد على طلب العرض التجريبي، ${SITE.name}`,
      emailHtml(`أهلاً ${first}`, parsed.data.body),
    );
    if (!sent) return { error: "الإرسال للزوار ما تفعّل بعد على الموقع" };
  } catch {
    return { error: "تعذّر إرسال الرد الآن، حاول بعد قليل" };
  }

  await db
    .updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.demoRequests,
      rowId: requestId,
      data: { status: "replied", replyText: parsed.data.body, repliedAt: new Date().toISOString() },
    })
    .catch(() => undefined); // the email went; a missing column must not hide that
  revalidatePath("/admin");
  return { ok: true, message: `انرسل الرد إلى ${request.email}` };
}
