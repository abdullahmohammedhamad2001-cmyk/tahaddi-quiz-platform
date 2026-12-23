"use client";

import { useActionState } from "react";
import { requestDemo } from "@/app/actions/contact";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { GOVERNORATES } from "@/lib/constants";
import type { ActionState } from "@/lib/types";
import { TurnstileWidget } from "./turnstile-widget";

export function ContactForm({ turnstileSiteKey }: { turnstileSiteKey?: string | null }) {
  const [state, action] = useActionState<ActionState, FormData>(requestDemo, {});
  if (state.ok) {
    return (
      <div className="glass flex flex-col items-center gap-3 p-10 text-center">
        <span className="text-5xl">✅</span>
        <p className="text-xl font-bold text-gold">{state.message}</p>
        <p className="text-white/65">نرتب معك موعد عرض قصير لمدرستك.</p>
      </div>
    );
  }
  const v = state.values ?? {};
  // After an error the server sends back what was typed; the key remounts the
  // form with it (React empties a form once its action finishes).
  return (
    <form key={JSON.stringify(state)} action={action} className="glass grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
      <Field label="الاسم" name="name" errors={state.fieldErrors}>
        <input id="name" name="name" defaultValue={v.name} autoComplete="name" className="input" required />
      </Field>
      <Field label="اسم المدرسة" name="schoolName" errors={state.fieldErrors}>
        <input id="schoolName" name="schoolName" defaultValue={v.schoolName} autoComplete="organization" className="input" required />
      </Field>
      <Field label="رقم الهاتف أو واتساب" name="phone" errors={state.fieldErrors}>
        <input id="phone" name="phone" defaultValue={v.phone} placeholder="07XXXXXXXXX" type="tel" dir="ltr" autoComplete="tel" className="input text-left" required />
      </Field>
      <Field label="البريد الإلكتروني (اختياري)" name="email" errors={state.fieldErrors}>
        <input id="email" name="email" defaultValue={v.email} type="email" dir="ltr" autoComplete="email" className="input text-left" />
      </Field>
      <Field label="المحافظة (اختياري)" name="governorate" errors={state.fieldErrors}>
        <select id="governorate" name="governorate" className="input" defaultValue={v.governorate ?? ""}>
          <option value="">—</option>
          {GOVERNORATES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </Field>
      <Field label="رسالة (اختياري)" name="message" errors={state.fieldErrors}>
        <input id="message" name="message" defaultValue={v.message} className="input" placeholder="عدد الشعب، موعد يناسبكم…" />
      </Field>
      {/* honeypot: hidden from people, bots fill it */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {turnstileSiteKey && <TurnstileWidget siteKey={turnstileSiteKey} resetKey={state} />}
      <div className="flex flex-col gap-3 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton pendingText="جارٍ الإرسال…">اطلب عرض تجريبي</SubmitButton>
      </div>
    </form>
  );
}
