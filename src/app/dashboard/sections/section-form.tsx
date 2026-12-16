"use client";

import { useActionState, useMemo, useState } from "react";
import { createSection } from "@/app/actions/sections";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { ShieldPreview } from "@/components/shield-preview";
import { SECTION_COLORS, SECTION_LETTERS } from "@/lib/constants";
import type { ActionState } from "@/lib/types";

type GradeOpt = { id: string; name: string; usedLetters: string[] };

export function SectionForm({ grades, defaultGradeId }: { grades: GradeOpt[]; defaultGradeId?: string }) {
  const [state, action] = useActionState<ActionState, FormData>(createSection, {});
  const [gradeId, setGradeId] = useState(defaultGradeId || grades[0]?.id || "");
  const grade = grades.find((g) => g.id === gradeId);
  const free = useMemo(() => SECTION_LETTERS.filter((l) => !grade?.usedLetters.includes(l)), [grade]);
  const [letterPick, setLetter] = useState<string>("");
  const letter = free.includes(letterPick as (typeof SECTION_LETTERS)[number]) ? letterPick : free[0] ?? "";
  const [color, setColor] = useState(SECTION_COLORS[(grade?.usedLetters.length ?? 0) % SECTION_COLORS.length]);

  return (
    <form action={action} className="glass grid gap-6 p-6 md:grid-cols-[1fr_200px]">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="الصف" name="gradeId" errors={state.fieldErrors}>
          <select id="gradeId" name="gradeId" className="input" value={gradeId} onChange={(e) => setGradeId(e.target.value)}>
            {grades.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </Field>
        <Field label="حرف الشعبة" name="letter" errors={state.fieldErrors}>
          <div className="flex flex-wrap gap-1.5">
            {SECTION_LETTERS.map((l) => {
              const used = grade?.usedLetters.includes(l);
              return (
                <button
                  key={l}
                  type="button"
                  disabled={used}
                  onClick={() => setLetter(l)}
                  aria-pressed={letter === l}
                  className={`h-10 min-w-10 rounded-lg px-2 font-display text-xl transition ${
                    letter === l ? "bg-gold text-navy" : used ? "bg-white/5 text-white/20 line-through" : "bg-white/10 hover:bg-white/20"
                  }`}
                >
                  {l}
                </button>
              );
            })}
          </div>
          <input type="hidden" name="letter" value={letter} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="لون الشعبة" name="color" errors={state.fieldErrors}>
            <div className="flex flex-wrap items-center gap-2">
              {SECTION_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`اللون ${c}`}
                  aria-pressed={color.toLowerCase() === c.toLowerCase()}
                  className={`h-9 w-9 rounded-full border-2 transition ${color.toLowerCase() === c.toLowerCase() ? "scale-110 border-gold" : "border-white/20"}`}
                  style={{ background: c }}
                />
              ))}
              <input type="color" name="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border border-white/20 bg-transparent" aria-label="لون مخصص" />
            </div>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="اسم الشعبة (اختياري)" name="displayName" errors={state.fieldErrors} hint={`إذا تركته فارغاً: ${grade?.name ?? ""} - شعبة ${letter}`}>
            <input id="displayName" name="displayName" className="input" placeholder="مثال: نسور الخامس" />
          </Field>
        </div>
        <div className="sm:col-span-2 flex flex-col gap-3">
          <FormMessage state={state} />
          <div>
            <SubmitButton pendingText="جارٍ الإضافة وتوليد الشعار…">+ إضافة الشعبة وتوليد الشعار</SubmitButton>
          </div>
        </div>
      </div>
      <div>
        <p className="mb-2 text-center text-sm text-white/60">معاينة الشعار</p>
        {letter ? (
          <ShieldPreview color={color} letter={letter} gradeName={grade?.name ?? ""} />
        ) : (
          <p className="text-center text-white/50">كل الحروف مستخدمة في هذا الصف</p>
        )}
      </div>
    </form>
  );
}
