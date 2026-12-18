import "server-only";
import { Query } from "node-appwrite";
import { createAdminClient } from "./appwrite/server";
import { SUPER_ADMIN_LABEL } from "./appwrite/ids";
import { sendDirectEmail } from "./direct-email";
import { isPhoneEmail } from "./identity";
import { emailHtml } from "./notify";
import { SITE } from "./site";
import type { School } from "./types";

/** Email addresses of the platform owners (users with the superadmin label). */
async function superAdminEmails(): Promise<string[]> {
  const { users } = await createAdminClient();
  const emails: string[] = [];
  let cursor: string | undefined;
  for (;;) {
    const queries = [Query.limit(100), Query.orderAsc("$createdAt")];
    if (cursor) queries.push(Query.cursorAfter(cursor));
    const page = await users.list({ queries });
    for (const u of page.users) {
      if (u.labels.includes(SUPER_ADMIN_LABEL) && u.email && !isPhoneEmail(u.email)) emails.push(u.email);
    }
    if (page.users.length < 100) break;
    cursor = page.users[page.users.length - 1].$id;
  }
  return emails;
}

/** Tells the platform owners a new school is waiting. Never throws. */
export async function mailNewSchoolRequest(school: Pick<School, "name" | "governorate" | "city" | "principal" | "phone">, requester: { name: string; email: string }) {
  try {
    const to = await superAdminEmails();
    const who = isPhoneEmail(requester.email) ? requester.name : `${requester.name} (${requester.email})`;
    const body = [
      `${who} سجّل مدرسة جديدة وتنتظر موافقتك:`,
      `${school.name}\n${school.governorate} · ${school.city}${school.principal ? `\nالمدير: ${school.principal}` : ""}${school.phone ? `\nالهاتف: ${school.phone}` : ""}`,
      `للقبول أو الرفض: ${SITE.url}/admin`,
    ].join("\n\n");
    await Promise.all(to.map((email) => sendDirectEmail(email, `طلب مدرسة جديدة، ${SITE.name}`, emailHtml("طلب مدرسة جديدة", body)).catch(() => false)));
  } catch {
    // best effort only
  }
}

/** Tells whoever registered the school what the platform decided. Never throws. */
export async function mailSchoolDecision(school: Pick<School, "name" | "createdBy">, approved: boolean) {
  try {
    if (!school.createdBy) return;
    const { users } = await createAdminClient();
    const user = await users.get({ userId: school.createdBy });
    if (!user.email || isPhoneEmail(user.email)) return;
    const first = user.name?.split(" ")[0] || "";
    const body = approved
      ? `وافقت إدارة ${SITE.name} على مدرستك «${school.name}».\n\nتقدر تدخل هسه وتضيف الصفوف والشعب والمعلمين والمدرسين وتبدأ المسابقات:\n${SITE.url}/dashboard`
      : `نعتذر، إدارة ${SITE.name} ما وافقت على طلب مدرستك «${school.name}».\n\nإذا تعتقد أكو خطأ تواصل ويانا من الصفحة الرئيسية:\n${SITE.url}`;
    await sendDirectEmail(user.email, approved ? `تمت الموافقة على مدرستك، ${SITE.name}` : `بخصوص طلب مدرستك، ${SITE.name}`, emailHtml(`أهلاً ${first}`.trim(), body));
  } catch {
    // best effort only
  }
}
