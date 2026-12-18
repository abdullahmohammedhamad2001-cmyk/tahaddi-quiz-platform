"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { GoogleButton } from "@/components/google-button";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import type { ActionState } from "@/lib/types";

export function LoginForm({ google = false, googleFailed = false }: { google?: boolean; googleFailed?: boolean }) {
  const [state, action] = useActionState<ActionState, FormData>(login, {});
  return (
    <div className="flex flex-col gap-3">
    <form action={action} className="glass flex flex-col gap-4 p-7">
      <h1 className="text-center font-display text-4xl gold-text">تسجيل الدخول</h1>
      <p className="-mt-2 text-center text-sm text-white/60">لوحة المدرسة والمعلمين والمدرسين</p>
      <Field label="البريد الإلكتروني أو رقم الهاتف" name="identifier" errors={state.fieldErrors}>
        <input id="identifier" name="identifier" type="text" dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} className="input text-left" required />
      </Field>
      <Field label="كلمة المرور" name="password" errors={state.fieldErrors}>
        <input id="password" name="password" type="password" dir="ltr" autoComplete="current-password" className="input text-left" required />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pendingText="جارٍ الدخول…">دخول</SubmitButton>
      <p className="text-center text-sm text-white/60">
        مدرستك غير مسجلة؟{" "}
        <Link href="/register" className="font-bold text-gold hover:underline">
          أنشئ حساباً
        </Link>
      </p>
    </form>
    {google && <GoogleButton failed={googleFailed} />}
    </div>
  );
}
