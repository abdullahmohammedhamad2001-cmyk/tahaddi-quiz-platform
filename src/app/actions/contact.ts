"use server";

import { ID, Query } from "node-appwrite";
import { createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { clientIp, ipHash } from "@/lib/client-ip";
import { verifyTurnstile } from "@/lib/turnstile";
import { demoRequestSchema, fieldErrors } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const DONE = "وصل طلبك، سنتواصل معك قريباً.";

/** Saved requests allowed from one device (IP) per hour. */
const LIMIT_PER_HOUR = 3;
/** When the robot check couldn't run in the visitor's browser. */
const LIMIT_WITHOUT_CHECK = 1;

/** Landing page form: saves a demo request for the platform owner to follow up. */
export async function requestDemo(_: ActionState, formData: FormData): Promise<ActionState> {
  // Bots fill every field, people never see this one.
  if (String(formData.get("website") ?? "").trim()) return { ok: true, message: DONE };

  const values = typedValues(formData);
  const parsed = demoRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const ip = await clientIp();
  const check = await verifyTurnstile(formData, ip);
  if (check === "failed") {
    return { error: "لم نتمكن من التأكد أنك لست روبوتاً. أكمل التحقق تحت الاستمارة ثم أرسل مرة ثانية.", values };
  }

  try {
    const { db } = await createAdminClient();
    const hash = ip ? ipHash(ip) : null;

    if (hash) {
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { total } = await db.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.demoRequests,
        queries: [Query.equal("ipHash", hash), Query.greaterThan("$createdAt", since), Query.limit(1), Query.select(["$id"])],
      });
      const limit = check === "unavailable" ? LIMIT_WITHOUT_CHECK : LIMIT_PER_HOUR;
      if (total >= limit) {
        return { error: "وصلتنا طلبات كثيرة من هذا الجهاز خلال الساعة الأخيرة. حاول بعد ساعة، أو تواصل معنا مباشرة.", values };
      }
    }

    await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.demoRequests,
      rowId: ID.unique(),
      data: {
        ...parsed.data,
        email: parsed.data.email || null,
        governorate: parsed.data.governorate || null,
        message: parsed.data.message || null,
        status: "new",
        ipHash: hash,
      },
    });
  } catch {
    return { error: "تعذّر إرسال الطلب الآن، حاول بعد قليل.", values };
  }
  return { ok: true, message: DONE };
}

const FIELDS = ["name", "schoolName", "phone", "email", "governorate", "message"] as const;

/** The visitor's own entries, sent back so the form keeps them after an error. */
function typedValues(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of FIELDS) out[key] = String(formData.get(key) ?? "").slice(0, 1000);
  return out;
}
