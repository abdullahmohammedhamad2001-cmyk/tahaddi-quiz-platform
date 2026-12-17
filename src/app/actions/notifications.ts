"use server";

import { revalidatePath } from "next/cache";
import { ID, Query } from "node-appwrite";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/appwrite/server";
import { arabicError } from "@/lib/errors";
import { isPhoneEmail } from "@/lib/identity";
import { emailableUserIds, emailHtml, emailProviderReady } from "@/lib/notify";
import { fieldErrors } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const notificationSchema = z
  .object({
    subject: z.string().trim().min(2, "اكتب عنوان الرسالة").max(120, "العنوان طويل"),
    body: z.string().trim().min(2, "اكتب نص الرسالة").max(5000, "النص طويل"),
    audience: z.enum(["all", "one"]),
    email: z.string().trim().toLowerCase().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.audience === "one" && !z.email().safeParse(v.email ?? "").success) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "اكتب بريد المستخدم" });
    }
  });

const BATCH = 100;

/** Platform owner only: emails a notice to every user, or to one user, through Appwrite Messaging. */
export async function sendNotification(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireUser();
  if (!me.isSuperAdmin) return { error: "ليست لديك صلاحية لهذا الإجراء" };
  const parsed = notificationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { subject, body, audience, email } = parsed.data;

  if (!(await emailProviderReady())) {
    return { error: "ما في مزوّد بريد مفعّل بعد. أضف Resend من Messaging ثم Providers في Appwrite." };
  }
  try {
    const { messaging, users } = await createAdminClient();
    let recipients: string[];
    if (audience === "one") {
      const { users: found } = await users.list({ queries: [Query.equal("email", email!), Query.limit(1)] });
      const user = found[0];
      if (!user || isPhoneEmail(user.email)) return { fieldErrors: { email: ["ما في مستخدم بهذا البريد"] } };
      recipients = [user.$id];
    } else {
      recipients = await emailableUserIds();
      if (recipients.length === 0) return { error: "ما في مستخدمين عندهم بريد بعد" };
    }
    const content = emailHtml(subject, body);
    for (let i = 0; i < recipients.length; i += BATCH) {
      await messaging.createEmail({
        messageId: ID.unique(),
        subject,
        content,
        users: recipients.slice(i, i + BATCH),
        html: true,
      });
    }
    revalidatePath("/admin/notifications");
    return { ok: true, message: `انرسل الإشعار إلى ${recipients.length} ${recipients.length === 1 ? "مستخدم" : "مستخدمين"}` };
  } catch (e) {
    return { error: arabicError(e) };
  }
}
