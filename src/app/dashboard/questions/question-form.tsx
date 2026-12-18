"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { createQuestion, updateQuestion } from "@/app/actions/questions";
import { Field, FormMessage, Spinner } from "@/components/ui";
import {
  CATEGORIES,
  DEFAULT_POINTS,
  DEFAULT_TIME_LIMIT,
  DIFFICULTIES,
  LEVELS,
  OPTION_LETTERS,
  QUESTION_TYPES,
  STREAMS,
  STREAM_LABELS,
} from "@/lib/constants";
import { CATEGORY_LABELS, DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, needsSubject, subjectLabel } from "@/lib/questions";
import type { ActionState, Question, QuestionType, Subject } from "@/lib/types";
import type { Who } from "./question-card";

const TYPE_HINTS: Record<QuestionType, string> = {
  curriculum: "من المنهج: مادة وفصل، ويظهر لصف وفرع المادة فقط.",
  general: "ثقافة عامة بتصنيف (شعراء، تاريخ، علوم…). يصلح لكل الصفوف.",
  exam: "أسئلة وزارية لمادة معينة. الفصل اختياري.",
  competitive: "أسئلة تحدي سريعة للجولات الحماسية.",
};

/**
 * Add or edit one question. The form keeps what was typed when the server
 * rejects it, and after a successful add it keeps the type, subject and
 * chapter so the next question is quicker to enter.
 */
export function QuestionForm({
  subjects,
  who,
  question,
  mediaUrl,
}: {
  subjects: Subject[];
  who: Who;
  question?: Question;
  mediaUrl?: string | null;
}) {
  const editing = Boolean(question);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();
  const [type, setType] = useState<QuestionType>(question?.type ?? "curriculum");
  const [subjectId, setSubjectId] = useState(question?.subjectId ?? "");
  const [chapter, setChapter] = useState(question?.chapter ?? "");
  const [correct, setCorrect] = useState(question?.correctIndex ?? 0);
  const [preview, setPreview] = useState<string | null>(null);
  const err = state.fieldErrors;
  const withSubject = needsSubject(type);
  const canGlobal = who.isSuperAdmin;
  const canSchool = Boolean(who.schoolId && who.isTeacher);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    start(async () => {
      const result = await (editing ? updateQuestion : createQuestion)({}, data);
      setState(result);
      if (result.ok && !editing) {
        // ready for the next question: same type, subject and chapter
        form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-clear]").forEach((el) => (el.value = ""));
        setPreview(null);
        form.querySelector<HTMLTextAreaElement>("#text")?.focus();
      }
    });
  };

  return (
    <form ref={formRef} onSubmit={submit} className="glass grid gap-5 p-6" noValidate>
      {question && <input type="hidden" name="questionId" value={question.$id} />}

      <Field label="نوع السؤال" name="type" errors={err} hint={TYPE_HINTS[type]}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="نوع السؤال">
          {QUESTION_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => setType(t)}
              className={`rounded-xl px-3 py-2.5 font-bold transition ${type === t ? "bg-gold text-navy" : "bg-white/8 hover:bg-white/15"}`}
            >
              {QUESTION_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
        <input type="hidden" name="type" value={type} />
      </Field>

      {withSubject ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="المادة" name="subjectId" errors={err} hint="الصف والفرع يؤخذان من المادة">
            <select id="subjectId" name="subjectId" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">اختر المادة</option>
              {LEVELS.map((l) => {
                const list = subjects.filter((s) => s.level === l.value);
                return list.length ? (
                  <optgroup key={l.value} label={l.label}>
                    {list.map((s) => <option key={s.$id} value={s.$id}>{subjectLabel(s)}</option>)}
                  </optgroup>
                ) : null;
              })}
            </select>
          </Field>
          <Field label={type === "curriculum" ? "الفصل أو الوحدة" : "الفصل (اختياري)"} name="chapter" errors={err}>
            <input id="chapter" name="chapter" className="input" value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="مثال: الفصل الثاني - الحركة" />
          </Field>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={type === "general" ? "التصنيف" : "التصنيف (اختياري)"} name="category" errors={err}>
            <select id="category" name="category" className="input" defaultValue={question?.category ?? ""}>
              <option value="">{type === "general" ? "اختر التصنيف" : "بدون تصنيف"}</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </Field>
          <Field label="الصف (اختياري)" name="level" errors={err} hint="فارغ = يصلح لكل الصفوف">
            <select id="level" name="level" className="input" defaultValue={question?.level ?? ""}>
              <option value="">كل الصفوف</option>
              {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </Field>
          <Field label="الفرع (اختياري)" name="stream" errors={err}>
            <select id="stream" name="stream" className="input" defaultValue={question?.stream ?? ""}>
              <option value="">كل الفروع</option>
              {STREAMS.map((s) => <option key={s} value={s}>{STREAM_LABELS[s]}</option>)}
            </select>
          </Field>
        </div>
      )}

      <Field label="نص السؤال" name="text" errors={err}>
        <textarea id="text" name="text" dir="auto" data-clear rows={3} className="input leading-relaxed" defaultValue={question?.text} placeholder="اكتب السؤال كما سيظهر على الشاشة" />
      </Field>

      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-sm font-semibold text-white/85">الخيارات، واضغط على حرف الإجابة الصحيحة</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {OPTION_LETTERS.map((letter, i) => (
            <div key={letter} className={`flex items-center gap-2 rounded-xl p-1.5 ${correct === i ? "bg-emerald-500/15 ring-1 ring-emerald-400/60" : "bg-white/5"}`}>
              <button
                type="button"
                onClick={() => setCorrect(i)}
                aria-pressed={correct === i}
                aria-label={`الخيار ${letter} هو الصحيح`}
                className={`h-10 w-10 shrink-0 rounded-lg font-display text-xl ${correct === i ? "bg-emerald-500 text-white" : "bg-white/10 hover:bg-white/20"}`}
              >
                {correct === i ? "✓" : letter}
              </button>
              <input name={`option${i}`} dir="auto" data-clear className="input flex-1" defaultValue={question?.options[i]} placeholder={`الخيار ${letter}`} aria-label={`الخيار ${letter}`} />
            </div>
          ))}
        </div>
        <input type="hidden" name="correctIndex" value={correct} />
        {(err?.options?.[0] || err?.correctIndex?.[0]) && (
          <span role="alert" className="text-xs font-semibold text-red-300">{err?.options?.[0] ?? err?.correctIndex?.[0]}</span>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="الصعوبة" name="difficulty" errors={err}>
          <select id="difficulty" name="difficulty" className="input" defaultValue={question?.difficulty ?? "medium"}>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABELS[d]}</option>)}
          </select>
        </Field>
        <Field label="الوقت بالثواني" name="timeLimit" errors={err}>
          <input id="timeLimit" name="timeLimit" type="number" min={5} max={300} className="input" defaultValue={question?.timeLimit ?? DEFAULT_TIME_LIMIT} dir="ltr" />
        </Field>
        <Field label="النقاط" name="points" errors={err}>
          <input id="points" name="points" type="number" min={0} max={1000} className="input" defaultValue={question?.points ?? DEFAULT_POINTS} dir="ltr" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field label="صورة مع السؤال (اختياري)" name="media" errors={err} hint="PNG أو JPG أو WEBP، أقل من 5 ميغابايت">
          <input
            id="media"
            name="media"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            data-clear
            className="input file:me-3 file:rounded-lg file:border-0 file:bg-gold file:px-3 file:py-1 file:font-bold file:text-navy"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setPreview(f ? URL.createObjectURL(f) : null);
            }}
          />
        </Field>
        {(preview || mediaUrl) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview || mediaUrl || ""} alt="صورة السؤال" className="h-24 w-36 rounded-lg object-cover" />
        )}
      </div>
      {editing && mediaUrl && (
        <label className="flex items-center gap-2 text-sm text-white/75">
          <input type="checkbox" name="removeMedia" className="h-4 w-4 accent-gold" /> حذف الصورة الحالية
        </label>
      )}

      {!editing && canGlobal && (
        <Field label="يُحفظ في" name="bank" errors={err}>
          <select id="bank" name="bank" className="input" defaultValue={canSchool ? "school" : "global"}>
            {canSchool && <option value="school">بنك مدرستي</option>}
            <option value="global">البنك العام (لكل المدارس)</option>
          </select>
        </Field>
      )}

      <FormMessage state={state} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-gold" disabled={pending} aria-busy={pending}>
          {pending && <Spinner />}
          {pending ? "جارٍ الحفظ…" : editing ? "حفظ التعديل" : "+ إضافة السؤال"}
        </button>
        <Link href="/dashboard/questions" className="btn btn-ghost">{editing ? "رجوع" : "عرض البنك"}</Link>
      </div>
    </form>
  );
}
