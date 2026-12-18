"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register } from "@/app/actions/auth";
import { GoogleButton } from "@/components/google-button";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import type { ActionState } from "@/lib/types";

export function RegisterForm({ google = false }: { google?: boolean }) {
  const [state, action] = useActionState<ActionState, FormData>(register, {});
  return (
    <div className="flex flex-col gap-3">
    <form action={action} className="glass flex flex-col gap-4 p-7">
      <h1 className="text-center font-display text-4xl gold-text">حساب جديد</h1>
      <p className="-mt-2 text-center text-sm text-white/60">لمدير المدرسة. بعدها تسجّل مدرستك وتضيف المعلمين والمدرسين.</p>
      <Field label="الاسم الكامل" name="name" errors={state.fieldErrors}>
        <input id="name" name="name" autoComplete="name" className="input" required />
      </Field>
      <Field label="البريد الإلكتروني" name="email" errors={state.fieldErrors} hint="يوصلك عليه كود التأكيد">
        <input id="email" name="email" type="email" dir="ltr" autoComplete="email" autoCapitalize="none" spellCheck={false} className="input text-left" required />
      </Field>
      <Field label="رقم الهاتف" name="phone" errors={state.fieldErrors} hint="مثل 07701234567">
        <input id="phone" name="phone" type="tel" dir="ltr" autoComplete="tel" inputMode="tel" className="input text-left" required />
      </Field>
      <Field label="كلمة المرور" name="password" errors={state.fieldErrors} hint="8 أحرف على الأقل">
        <input id="password" name="password" type="password" dir="ltr" autoComplete="new-password" minLength={8} className="input text-left" required />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pendingText="جارٍ الإنشاء…">إنشاء الحساب</SubmitButton>
      <p className="text-center text-sm text-white/60">
        عندك حساب؟{" "}
        <Link href="/login" className="font-bold text-gold hover:underline">
          سجّل دخولك
        </Link>
      </p>
    </form>
    {google && <GoogleButton />}
    </div>
  );
}
