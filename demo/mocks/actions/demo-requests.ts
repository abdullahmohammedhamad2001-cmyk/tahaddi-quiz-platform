import type { ActionState } from "@/lib/types";

// Demo: replies aren't emailed from the offline copy.
export async function replyToDemoRequest(_id: string, _: ActionState, formData: FormData): Promise<ActionState> {
  if (String(formData.get("body") ?? "").trim().length < 2) return { fieldErrors: { body: ["اكتب نص الرد"] } };
  return { ok: true, message: "في نسخة العرض ما ينرسل البريد فعلياً" };
}
