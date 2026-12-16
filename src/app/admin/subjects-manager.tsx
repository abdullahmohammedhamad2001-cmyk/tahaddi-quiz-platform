"use client";

import { useActionState } from "react";
import { createSubject, deleteSubject } from "@/app/actions/subjects";
import { ActionButton } from "@/components/action-button";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { LEVELS, STREAM_LABELS, STREAMS } from "@/lib/constants";
import type { ActionState, Stream } from "@/lib/types";

type SubjectItem = { id: string; name: string; level: number; stream: Stream };

export function SubjectsManager({ subjects }: { subjects: SubjectItem[] }) {
  const [state, action] = useActionState<ActionState, FormData>(createSubject, {});
  const groups = new Map<string, SubjectItem[]>();
  for (const s of [...subjects].sort((a, b) => a.level - b.level || a.stream.localeCompare(b.stream) || a.name.localeCompare(b.name, "ar"))) {
    const key = `${LEVELS.find((l) => l.value === s.level)?.label ?? s.level} ${STREAM_LABELS[s.stream]}`;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  return (
    <section className="mt-8">
      <h2 className="mb-1 font-display text-3xl text-gold">المواد الدراسية</h2>
      <p className="mb-4 text-sm text-white/60">قائمة مشتركة لكل المدارس. الأسئلة المنهجية والوزارية ترتبط بمادة من هنا.</p>
      <form action={action} className="glass grid gap-4 p-5 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
        <Field label="اسم المادة" name="name" errors={state.fieldErrors}>
          <input id="name" name="name" className="input" placeholder="مثال: الحاسوب" />
        </Field>
        <Field label="الصف" name="level" errors={state.fieldErrors}>
          <select id="level" name="level" className="input" defaultValue="5">
            {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </Field>
        <Field label="الفرع" name="stream" errors={state.fieldErrors}>
          <select id="stream" name="stream" className="input" defaultValue="scientific">
            {STREAMS.map((s) => <option key={s} value={s}>{STREAM_LABELS[s]}</option>)}
          </select>
        </Field>
        <SubmitButton pendingText="جارٍ الإضافة…">+ إضافة</SubmitButton>
        <div className="sm:col-span-4"><FormMessage state={state} /></div>
      </form>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {[...groups].map(([title, list]) => (
          <div key={title} className="glass p-4">
            <p className="mb-2 font-bold text-gold">{title}</p>
            <ul className="flex flex-wrap gap-2">
              {list.map((s) => (
                <li key={s.id} className="flex items-center gap-1 rounded-xl bg-white/5 py-1 pr-3 pl-1 text-sm">
                  {s.name}
                  <ActionButton action={deleteSubject} arg={s.id} confirmText="حذف؟" className="rounded-lg px-2 py-0.5 text-white/50 hover:bg-red-500/20 hover:text-red-200" pendingText="…">
                    <span aria-label={`حذف ${s.name}`}>✕</span>
                  </ActionButton>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
