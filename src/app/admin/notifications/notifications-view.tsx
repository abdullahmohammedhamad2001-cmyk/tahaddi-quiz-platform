"use client";

import { useActionState, useState } from "react";
import { sendNotification } from "@/app/actions/notifications";
import { Field, FormMessage, PageHeader, SubmitButton } from "@/components/ui";
import type { ActionState } from "@/lib/types";

export type SentMessage = { id: string; subject: string; status: string; delivered: number; errors: number; at: string };

const STATUS: Record<string, string> = {
  draft: "مسودة",
  scheduled: "مجدولة",
  processing: "قيد الإرسال",
  sent: "انرسلت",
  failed: "فشلت",
};

export function NotificationsView({ ready, recipients, recent }: { ready: boolean; recipients: number; recent: SentMessage[] }) {
  const [state, action] = useActionState<ActionState, FormData>(sendNotification, {});
  const [audience, setAudience] = useState<"all" | "one">("all");
  return (
    <div className="rise">
      <PageHeader title="الإشعارات" subtitle="رسالة بالبريد لكل مستخدمي المنصة أو لمستخدم واحد." />
      {!ready && (
        <div className="glass mb-6 border border-gold/40 p-5 leading-relaxed text-white/80">
          <p className="font-bold text-gold">الإرسال يحتاج مزوّد بريد</p>
          <p className="mt-1 text-sm">
            من لوحة Appwrite افتح Messaging ثم Providers ثم Add provider ثم Email واختر Resend. بعد ما يتفعّل المزوّد ترجع هنا وترسل.
          </p>
        </div>
      )}
      <form action={action} className="glass flex flex-col gap-4 p-6">
        <fieldset className="flex flex-wrap gap-3">
          <legend className="mb-2 text-sm font-semibold text-white/70">إلى</legend>
          {(
            [
              ["all", `كل المستخدمين (${recipients})`],
              ["one", "مستخدم واحد"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 px-4 py-2 has-[:checked]:border-gold has-[:checked]:bg-gold/10">
              <input type="radio" name="audience" value={value} checked={audience === value} onChange={() => setAudience(value)} className="accent-[var(--color-gold)]" />
              {label}
            </label>
          ))}
        </fieldset>
        {audience === "one" && (
          <Field label="بريد المستخدم" name="email" errors={state.fieldErrors}>
            <input id="email" name="email" type="email" dir="ltr" className="input text-left" required />
          </Field>
        )}
        <Field label="العنوان" name="subject" errors={state.fieldErrors}>
          <input id="subject" name="subject" maxLength={120} className="input" required />
        </Field>
        <Field label="نص الرسالة" name="body" errors={state.fieldErrors} hint="سطر فارغ يفصل بين الفقرات">
          <textarea id="body" name="body" rows={7} maxLength={5000} className="input min-h-40 py-3 leading-relaxed" required />
        </Field>
        <FormMessage state={state} />
        <SubmitButton pendingText="جارٍ الإرسال…">إرسال الإشعار</SubmitButton>
      </form>

      <h2 className="mb-3 mt-8 text-xl font-bold">آخر الرسائل</h2>
      {recent.length === 0 ? (
        <p className="text-white/60">ما انرسلت رسائل بعد.</p>
      ) : (
        <div className="glass overflow-hidden">
          <table className="w-full text-right text-sm">
            <thead className="bg-white/5 text-white/60">
              <tr>
                <th className="px-4 py-3">العنوان</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">وصلت</th>
                <th className="px-4 py-3">التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((m) => (
                <tr key={m.id} className="border-t border-white/10">
                  <td className="px-4 py-3">{m.subject || "—"}</td>
                  <td className={`px-4 py-3 ${m.status === "failed" ? "text-red-300" : m.status === "sent" ? "text-emerald-300" : ""}`}>
                    {STATUS[m.status] ?? m.status}
                    {m.errors > 0 && ` (${m.errors} خطأ)`}
                  </td>
                  <td className="px-4 py-3">{m.delivered}</td>
                  <td className="px-4 py-3" dir="ltr">
                    {new Date(m.at).toLocaleString("ar-IQ", { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
