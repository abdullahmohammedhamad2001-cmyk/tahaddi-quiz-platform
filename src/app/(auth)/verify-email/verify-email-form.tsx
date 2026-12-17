"use client";

import { useActionState } from "react";
import { logout, resendEmailCode, verifyEmail } from "@/app/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import type { ActionState } from "@/lib/types";

export function VerifyEmailForm({ email }: { email: string }) {
  const [state, action] = useActionState<ActionState, FormData>(verifyEmail, {});
  const [resent, resend] = useActionState<ActionState, FormData>(resendEmailCode, {});
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="glass flex flex-col gap-4 p-7">
        <h1 className="text-center font-display text-4xl gold-text">تأكيد البريد</h1>
        <p className="-mt-2 text-center text-sm leading-relaxed text-white/70">
          أرسلنا كوداً من 6 أرقام إلى
          <br />
          <span dir="ltr" className="font-bold text-white">
            {email}
          </span>
        </p>
        <Field label="كود التأكيد" name="code" errors={state.fieldErrors} hint="إذا ما وصل، شوف مجلد الرسائل غير المرغوبة">
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            dir="ltr"
            className="input text-center text-2xl tracking-[0.5em]"
            required
          />
        </Field>
        <FormMessage state={state} />
        <SubmitButton pendingText="جارٍ التأكيد…">تأكيد</SubmitButton>
      </form>
      <div className="glass flex flex-col gap-3 p-5">
        <FormMessage state={resent} />
        <div className="flex items-center justify-between gap-3 text-sm">
          <form action={resend}>
            <SubmitButton pendingText="جارٍ الإرسال…" className="font-bold text-gold hover:underline">
              أرسل كوداً جديداً
            </SubmitButton>
          </form>
          <form action={logout}>
            <button type="submit" className="text-white/60 hover:text-white">
              خروج
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
