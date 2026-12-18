"use client";

import { useActionState } from "react";
import { addTeacher } from "@/app/actions/teachers";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import type { ActionState } from "@/lib/types";

export function TeacherForm() {
  const [state, action] = useActionState<ActionState, FormData>(addTeacher, {});
  return (
    <form action={action} className="glass grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
      <Field label="اسم المعلم أو المدرس" name="name" errors={state.fieldErrors}>
        <input id="name" name="name" className="input" required />
      </Field>
      <Field label="البريد أو رقم الهاتف" name="identifier" errors={state.fieldErrors}>
        <input id="identifier" name="identifier" type="text" dir="ltr" autoCapitalize="none" spellCheck={false} placeholder="07701234567" className="input text-left" required />
      </Field>
      <Field label="كلمة مرور أولية" name="password" errors={state.fieldErrors}>
        <input id="password" name="password" type="text" dir="ltr" minLength={8} autoComplete="off" className="input text-left" required />
      </Field>
      <Field label="الصلاحية" name="role" errors={state.fieldErrors}>
        <select id="role" name="role" className="input" defaultValue="teacher">
          <option value="teacher">معلم / مدرس (أسئلة ومسابقات)</option>
          <option value="admin">مدير مدرسة</option>
        </select>
      </Field>
      <SubmitButton pendingText="جارٍ الإضافة…">+ إضافة</SubmitButton>
      <div className="sm:col-span-2 lg:col-span-5"><FormMessage state={state} /></div>
    </form>
  );
}
