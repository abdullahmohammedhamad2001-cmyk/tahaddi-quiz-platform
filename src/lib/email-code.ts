import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { AppwriteException, ID } from "node-appwrite";
import { createAdminClient } from "./appwrite/server";
import { DATABASE_ID, TABLES } from "./appwrite/ids";
import { emailHtml, emailProviderReady } from "./notify";
import { SITE } from "./site";

/**
 * Sign-up email codes sent through Appwrite Messaging (Resend), so they come
 * from the platform's own domain. Appwrite's built-in code email can only use
 * a custom domain with custom SMTP, which the Free plan doesn't include.
 * Without an email provider the caller falls back to Appwrite's own code.
 */

const CODE_TTL_MS = 15 * 60 * 1000;
const RESEND_AFTER_MS = 45 * 1000;
const MAX_ATTEMPTS = 5;

type CodeRow = { hash: string; expiresAt: string; sentAt: string; attempts?: number };

function hashCode(userId: string, code: string) {
  return createHash("sha256").update(`${userId}:${code}`).digest("hex");
}

export class EmailCodeError extends Error {}

async function readRow(userId: string): Promise<CodeRow | null> {
  const { db } = await createAdminClient();
  try {
    return (await db.getRow({ databaseId: DATABASE_ID, tableId: TABLES.emailCodes, rowId: userId })) as unknown as CodeRow;
  } catch (e) {
    if (e instanceof AppwriteException && e.code === 404) return null;
    throw e;
  }
}

/**
 * Emails a fresh 6-digit code. Returns false when no email provider is set up
 * (so the caller uses Appwrite's own code instead).
 */
export async function sendEmailCode(userId: string): Promise<boolean> {
  if (!(await emailProviderReady())) return false;
  const { db, messaging, users } = await createAdminClient();

  const existing = await readRow(userId);
  if (existing && Date.now() - new Date(existing.sentAt).getTime() < RESEND_AFTER_MS) {
    throw new EmailCodeError("انتظر دقيقة قبل طلب كود جديد");
  }

  const user = await users.get({ userId });
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = new Date();
  await db.upsertRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.emailCodes,
    rowId: userId,
    data: {
      hash: hashCode(userId, code),
      expiresAt: new Date(now.getTime() + CODE_TTL_MS).toISOString(),
      sentAt: now.toISOString(),
      attempts: 0,
    },
    permissions: [],
  });

  const first = user.name?.split(" ")[0] || "";
  await messaging.createEmail({
    messageId: ID.unique(),
    subject: `كود التأكيد: ${code}`,
    content: emailHtml(
      `أهلاً ${first}`.trim(),
      `كود تأكيد بريدك في ${SITE.name}:\n\n${code}\n\nالكود صالح لمدة 15 دقيقة. إذا ما سجّلت أنت، تجاهل هذه الرسالة.`,
    ),
    users: [userId],
    html: true,
  });
  return true;
}

/**
 * Checks a code. "none" means no code of ours is waiting (the caller may try
 * Appwrite's own code); otherwise the email is marked verified on success.
 */
export async function checkEmailCode(userId: string, code: string): Promise<"ok" | "none"> {
  const row = await readRow(userId);
  if (!row) return "none";
  const { db, users } = await createAdminClient();
  const attempts = row.attempts ?? 0;
  if (attempts >= MAX_ATTEMPTS) throw new EmailCodeError("محاولات كثيرة، اطلب كوداً جديداً");
  if (new Date(row.expiresAt).getTime() < Date.now()) throw new EmailCodeError("انتهت صلاحية الكود، اطلب كوداً جديداً");

  const a = Buffer.from(hashCode(userId, code));
  const b = Buffer.from(row.hash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await db.updateRow({ databaseId: DATABASE_ID, tableId: TABLES.emailCodes, rowId: userId, data: { attempts: attempts + 1 } });
    throw new EmailCodeError("الكود غير صحيح");
  }

  await users.updateEmailVerification({ userId, emailVerification: true });
  await db.deleteRow({ databaseId: DATABASE_ID, tableId: TABLES.emailCodes, rowId: userId }).catch(() => undefined);
  return "ok";
}
