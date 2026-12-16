"use client";

import { useActionState, useRef, useState } from "react";
import { createGrade } from "@/app/actions/grades";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { gradeName, LEVELS, STREAM_LABELS } from "@/lib/constants";
import type { ActionState, Stream } from "@/lib/types";

export function GradeForm() {
  const [state, action] = useActionState<ActionState, FormData>(createGrade, {});
  const [level, setLevel] = useState(5);
  const [stream, setStream] = useState<Stream>("scientific");
  // null = follow the auto name; a string = the admin typed their own
  const [customName, setCustomName] = useState<string | null>(null);
  const name = customName ?? gradeName(level, stream);
  const formRef = useRef<HTMLFormElement>(null);

  const streams: Stream[] = level <= 3 ? ["general"] : ["scientific", "literary"];

  return (
    <form ref={formRef} action={action} className="glass grid gap-4 p-5 sm:grid-cols-4 sm:items-end">
      <Field label="الصف" name="level" errors={state.fieldErrors}>
        <select
          id="level"
          name="level"
          className="input"
          value={level}
          onChange={(e) => {
            const v = Number(e.target.value);
            setLevel(v);
            setStream(v <= 3 ? "general" : stream === "general" ? "scientific" : stream);
          }}
        >
          {LEVELS.map((l) => (
            <option key={l.value} value={l.value}>{l.label} {l.value <= 3 ? "(متوسط)" : "(إعدادي)"}</option>
          ))}
        </select>
      </Field>
      <Field label="الفرع" name="stream" errors={state.fieldErrors}>
        <select id="stream" name="stream" className="input" value={stream} onChange={(e) => setStream(e.target.value as Stream)}>
          {streams.map((s) => (
            <option key={s} value={s}>{s === "general" ? "عام" : STREAM_LABELS[s]}</option>
          ))}
        </select>
      </Field>
      <Field label="اسم الصف" name="name" errors={state.fieldErrors}>
        <input id="name" name="name" className="input" value={name} onChange={(e) => setCustomName(e.target.value)} />
      </Field>
      <SubmitButton pendingText="جارٍ الإضافة…">+ إضافة الصف</SubmitButton>
      <div className="sm:col-span-4"><FormMessage state={state} /></div>
    </form>
  );
}
