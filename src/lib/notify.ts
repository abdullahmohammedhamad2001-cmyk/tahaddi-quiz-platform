import "server-only";
import { ID, Query } from "node-appwrite";
import { createAdminClient } from "./appwrite/server";
import { isPhoneEmail } from "./identity";
import { SITE } from "./site";

/**
 * Emails go out through Appwrite Messaging, so they need an email provider
 * (e.g. Resend) added under Messaging > Providers. Until one is enabled these
 * helpers report that and send nothing.
 */
export async function emailProviderReady(): Promise<boolean> {
  try {
    const { messaging } = await createAdminClient();
    const { providers } = await messaging.listProviders({
      queries: [Query.equal("type", "email"), Query.equal("enabled", true), Query.limit(1)],
    });
    return providers.length > 0;
  } catch {
    return false;
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * The logo for emails: a 200px PNG kept in Appwrite Storage with public read,
 * so mail apps load it straight from Appwrite (the site address failed in Gmail).
 */
const EMAIL_LOGO_URL = `${process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || "https://fra.cloud.appwrite.io/v1"}/storage/buckets/${process.env.APPWRITE_BUCKET_ID || "tahaddi-files"}/files/email-logo/view?project=${process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || "6b01e99c0025af552bc9"}`;

/** A plain right-to-left email body in the platform's colours. */
export function emailHtml(title: string, body: string) {
  const paragraphs = escapeHtml(body)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;line-height:1.8">${p.replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#0b1026;padding:24px;color:#ffffff">
  <div style="max-width:560px;margin:0 auto;background:#121a3d;border-radius:16px;padding:28px;border:1px solid #f5b70033">
    <div style="text-align:center;margin:0 0 20px">
      <img src="${EMAIL_LOGO_URL}" width="96" height="96" alt="${escapeHtml(SITE.name)}" style="display:inline-block;width:96px;height:96px;border-radius:20px;border:2px solid #f5b700">
    </div>
    <h1 style="margin:0 0 18px;color:#f5b700;font-size:24px">${escapeHtml(title)}</h1>
    ${paragraphs}
    <p style="margin:24px 0 0;color:#ffffff99;font-size:13px">${escapeHtml(SITE.name)}، ${escapeHtml(SITE.tagline)}</p>
  </div>
</div>`;
}

/**
 * Sends the welcome email once per user (remembered in their prefs).
 * Never throws: a missing provider or a failed send must not block sign-up.
 */
export async function sendWelcome(userId: string, origin?: string): Promise<void> {
  try {
    const { users, messaging } = await createAdminClient();
    const user = await users.get({ userId });
    if (!user.email || isPhoneEmail(user.email)) return;
    const prefs = (user.prefs ?? {}) as Record<string, unknown>;
    if (prefs.welcomed) return;
    if (!(await emailProviderReady())) return;

    const first = user.name?.split(" ")[0] || "";
    const link = origin ? `\n\nلوحتك: ${origin}/dashboard` : "";
    await messaging.createEmail({
      messageId: ID.unique(),
      subject: `أهلاً بك في ${SITE.name}`,
      content: emailHtml(
        `أهلاً ${first}`.trim(),
        `يسعدنا انضمامك إلى ${SITE.name}، ${SITE.tagline}.\n\nمن لوحتك يمكنك إضافة مدرستك وصفوفها وشعبها، وبناء بنك الأسئلة، وتنظيم مسابقات بين الشعب وعرضها على الشاشة.${link}`,
      ),
      users: [userId],
      html: true,
    });
    await users.updatePrefs({ userId, prefs: { ...prefs, welcomed: true } });
  } catch {
    // best effort only
  }
}

/** Every user who can receive email (phone-only accounts have no real address). */
export async function emailableUserIds(): Promise<string[]> {
  const { users } = await createAdminClient();
  const ids: string[] = [];
  let cursor: string | undefined;
  for (;;) {
    const queries = [Query.limit(100), Query.orderAsc("$createdAt")];
    if (cursor) queries.push(Query.cursorAfter(cursor));
    const page = await users.list({ queries });
    for (const u of page.users) {
      if (u.email && !isPhoneEmail(u.email) && u.status) ids.push(u.$id);
    }
    if (page.users.length < 100) break;
    cursor = page.users[page.users.length - 1].$id;
  }
  return ids;
}
