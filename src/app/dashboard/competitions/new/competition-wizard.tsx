"use client";
// One page, numbered steps. The count of matching questions updates as the
// teacher chooses, so "not enough questions" shows before saving.
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createCompetition } from "@/app/actions/competitions";
import { SectionLogo } from "@/components/section-logo";
import { Spinner } from "@/components/ui";
import { CATEGORIES, CATEGORY_LABELS, COMPETITION_LIMITS, LIFELINE_LABELS, QUESTION_TYPES, QUESTION_TYPE_LABELS } from "@/lib/constants";
import { countMatching, type QuestionMeta } from "@/lib/competition/select";
import { DEFAULT_INPUT, competitionInputSchema, toSettings, type CompetitionInput } from "@/lib/competition/settings";
import type { Category, Grade, LifelineKind, QuestionType, Section, Subject } from "@/lib/types";

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="glass p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold font-display text-lg text-navy">{n}</span>
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {hint && <p className="text-xs text-white/55">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Chip({ on, onClick, children, disabled }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${on ? "border-gold bg-gold/20 text-gold" : "border-white/15 bg-white/5 text-white/80 hover:border-white/30"} disabled:opacity-40`}
    >
      {children}
    </button>
  );
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Err({ msg }: { msg?: string }) {
  return msg ? <p className="mt-2 text-xs font-semibold text-red-300" role="alert">{msg}</p> : null;
}

export function CompetitionWizard({ grades, sections, subjects, pool }: { grades: Grade[]; sections: Section[]; subjects: Subject[]; pool: QuestionMeta[] }) {
  const router = useRouter();
  const usable = grades.filter((g) => sections.filter((s) => s.gradeId === g.$id).length >= 2);
  const [v, setV] = useState<CompetitionInput>({ name: "", gradeId: usable[0]?.$id ?? "", teamASectionId: "", teamBSectionId: "", ...DEFAULT_INPUT });
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<CompetitionInput>) => setV((cur) => ({ ...cur, ...patch }));

  const grade = grades.find((g) => g.$id === v.gradeId) ?? null;
  const gradeSections = sections.filter((s) => s.gradeId === v.gradeId);
  const types = v.questionTypes as QuestionType[];
  const usesSubjects = types.includes("curriculum") || types.includes("exam");
  const gradeSubjects = useMemo(
    () => (grade ? subjects.filter((s) => s.level === grade.level && (s.stream === grade.stream || s.stream === "general" || grade.stream === "general")) : []),
    [subjects, grade],
  );
  const subjectIds = (v.subjectIds ?? []) as string[];
  const chapterSet = new Set<string>();
  if (grade && types.includes("curriculum")) {
    for (const q of pool) {
      if (q.type === "curriculum" && q.level === grade.level && q.chapter && (subjectIds.length === 0 || (q.subjectId && subjectIds.includes(q.subjectId)))) chapterSet.add(q.chapter);
    }
  }
  const chapters = [...chapterSet].sort((a, b) => a.localeCompare(b, "ar"));

  const parsed = competitionInputSchema.safeParse({ ...v, name: v.name || "مسودة" });
  const available = grade && parsed.success ? countMatching(pool, grade, toSettings(parsed.data)) : 0;
  const perType = (t: QuestionType) => (grade && parsed.success ? countMatching(pool, grade, { ...toSettings(parsed.data), questionTypes: [t] }) : 0);
  const count = Number(v.count) || 0;

  function pickSection(id: string) {
    if (v.teamASectionId === id) return set({ teamASectionId: "" });
    if (v.teamBSectionId === id) return set({ teamBSectionId: "" });
    if (!v.teamASectionId) return set({ teamASectionId: id });
    set({ teamBSectionId: id });
  }

  function save() {
    setFormError(null);
    const check = competitionInputSchema.safeParse(v);
    if (!check.success) {
      const fe: Record<string, string[]> = {};
      for (const i of check.error.issues) (fe[String(i.path[0] ?? "form")] ??= []).push(i.message);
      setErrors(fe);
      setFormError("راجع الخطوات المؤشرة بالأحمر");
      return;
    }
    setErrors({});
    start(async () => {
      const res = await createCompetition(v);
      if (res.ok && res.id) router.push(`/dashboard/competitions/view?id=${res.id}`);
      else {
        setErrors(res.fieldErrors ?? {});
        setFormError(res.error ?? "تعذر الحفظ");
      }
    });
  }

  if (!usable.length) {
    return (
      <div className="glass p-6 text-center text-white/70">
        تحتاج صفاً فيه شعبتان على الأقل. أضف الشعب من صفحة «الشعب وشعاراتها» ثم ارجع هنا.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Step n={1} title="اسم المسابقة والصف">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">اسم المسابقة</span>
            <input className="input" value={v.name} maxLength={128} placeholder="مثلاً: تحدي العلوم - الأسبوع الأول" onChange={(e) => set({ name: e.target.value })} />
            <Err msg={errors.name?.[0]} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">الصف</span>
            <select
              className="input"
              value={v.gradeId}
              onChange={(e) => set({ gradeId: e.target.value, teamASectionId: "", teamBSectionId: "", subjectIds: [], chapters: [] })}
            >
              {usable.map((g) => (
                <option key={g.$id} value={g.$id}>{g.name}</option>
              ))}
            </select>
            <span className="text-xs text-white/50">تظهر الصفوف التي فيها شعبتان أو أكثر.</span>
          </label>
        </div>
      </Step>

      <Step n={2} title="الشعبتان المتنافستان" hint="اضغط على شعبتين من نفس الصف. الأولى تكون الفريق 1 والثانية الفريق 2.">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {gradeSections.map((s) => {
            const team = v.teamASectionId === s.$id ? "1" : v.teamBSectionId === s.$id ? "2" : null;
            return (
              <button
                key={s.$id}
                type="button"
                onClick={() => pickSection(s.$id)}
                className={`relative rounded-2xl border p-2 transition ${team ? "border-gold bg-gold/10" : "border-white/10 bg-white/5 hover:border-white/30"}`}
              >
                {team && <span className="absolute -top-2 start-2 rounded-full bg-gold px-2 text-xs font-bold text-navy">الفريق {team}</span>}
                <SectionLogo section={s} gradeName={grade?.name ?? ""} />
                <p className="mt-1 text-sm font-bold">شعبة {s.letter}</p>
              </button>
            );
          })}
        </div>
        <Err msg={errors.teamASectionId?.[0] || errors.teamBSectionId?.[0]} />
      </Step>

      <Step n={3} title="أنواع الأسئلة" hint="أسئلة المنهج لا تدخل إلا إذا اخترتها هنا.">
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPES.map((t) => (
            <Chip key={t} on={types.includes(t)} onClick={() => set({ questionTypes: toggle(types, t) })}>
              {QUESTION_TYPE_LABELS[t]} <span className="text-xs opacity-60">({perType(t)})</span>
            </Chip>
          ))}
        </div>
        <Err msg={errors.questionTypes?.[0]} />
      </Step>

      {(usesSubjects || types.includes("general")) && (
        <Step n={4} title="المواد والفصول والفئات" hint="بدون اختيار يعني الكل.">
          <div className="flex flex-col gap-4">
            {usesSubjects && (
              <div>
                <p className="mb-2 text-sm font-semibold">مواد {grade?.name}</p>
                {gradeSubjects.length ? (
                  <div className="flex flex-wrap gap-2">
                    {gradeSubjects.map((s) => (
                      <Chip key={s.$id} on={subjectIds.includes(s.$id)} onClick={() => set({ subjectIds: toggle(subjectIds, s.$id), chapters: [] })}>
                        {s.name}
                      </Chip>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-white/50">لا توجد مواد لهذا الصف في المنصة.</p>
                )}
              </div>
            )}
            {types.includes("curriculum") && chapters.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-semibold">الفصول (للمنهج)</p>
                <div className="flex flex-wrap gap-2">
                  {chapters.map((c) => (
                    <Chip key={c} on={(v.chapters ?? []).includes(c)} onClick={() => set({ chapters: toggle(v.chapters ?? [], c) })}>
                      {c}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
            {types.includes("general") && (
              <div>
                <p className="mb-2 text-sm font-semibold">فئات الثقافة العامة</p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => (
                    <Chip key={c} on={((v.categories ?? []) as Category[]).includes(c)} onClick={() => set({ categories: toggle((v.categories ?? []) as Category[], c) })}>
                      {CATEGORY_LABELS[c]}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Step>
      )}

      <Step n={usesSubjects || types.includes("general") ? 5 : 4} title="العدد والجولات والوقت والنقاط">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">عدد الأسئلة</span>
            <input className="input" type="number" min={COMPETITION_LIMITS.minCount} max={COMPETITION_LIMITS.maxCount} value={String(v.count)} onChange={(e) => set({ count: e.target.value })} />
            <span className={`text-xs ${available < count ? "font-bold text-red-300" : "text-white/50"}`}>
              المتوفر لهذه الاختيارات: {available}
            </span>
            <Err msg={errors.count?.[0]} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">الجولات</span>
            <select className="input" value={String(v.rounds)} onChange={(e) => set({ rounds: e.target.value })}>
              {Array.from({ length: COMPETITION_LIMITS.maxRounds }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <span className="text-xs text-white/50">{count && Number(v.rounds) ? `حوالي ${Math.floor(count / Number(v.rounds))} أسئلة في كل جولة` : ""}</span>
            <Err msg={errors.rounds?.[0]} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">وقت كل فريق للإجابة</span>
            <select className="input" value={String(v.timer ?? "auto")} onChange={(e) => set({ timer: e.target.value })}>
              <option value="auto">60 ثانية</option>
              {[15, 20, 30, 45, 90, 120].map((n) => (
                <option key={n} value={n}>{n} ثانية</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">نقاط السؤال</span>
            <select className="input" value={String(v.points ?? "auto")} onChange={(e) => set({ points: e.target.value })}>
              <option value="auto">حسب كل سؤال</option>
              {[5, 10, 15, 20, 25, 50].map((n) => (
                <option key={n} value={n}>{n} نقاط</option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(["fiftyFifty", "extraTime"] as LifelineKind[]).map((k) => (
            <label key={k} className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">{LIFELINE_LABELS[k]} لكل فريق</span>
              <select className="input" value={String(v[k])} onChange={(e) => set({ [k]: e.target.value })}>
                {Array.from({ length: COMPETITION_LIMITS.maxLifelines + 1 }, (_, i) => i).map((n) => (
                  <option key={n} value={n}>{n === 0 ? "بدون" : `${n} مرة`}</option>
                ))}
              </select>
            </label>
          ))}
          <label className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <input type="checkbox" className="h-5 w-5 accent-[var(--color-gold)]" checked={!!v.challenge} onChange={(e) => set({ challenge: e.target.checked })} />
            <span className="text-sm">
              <b>سؤال التحدي</b>
              <span className="block text-xs text-white/55">آخر سؤال بنقاط مضاعفة</span>
            </span>
          </label>
          <label className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <input type="checkbox" className="h-5 w-5 accent-[var(--color-gold)]" checked={!!v.allowSteal} onChange={(e) => set({ allowSteal: e.target.checked })} />
            <span className="text-sm">
              <b>فرصة للفريق الآخر</b>
              <span className="block text-xs text-white/55">إذا أخطأ فريق يجيب الثاني</span>
            </span>
          </label>
        </div>
      </Step>

      <div className="glass sticky bottom-16 z-10 flex flex-wrap items-center justify-between gap-3 p-4 md:bottom-4">
        <p className="text-sm text-white/70">
          {grade?.name ?? ""} · {count} سؤال · {String(v.rounds)} جولات · المتوفر {available}
          {available > count ? " (سؤال إضافي يُحفظ للحسم عند التعادل)" : ""}
        </p>
        <div className="flex items-center gap-3">
          {formError && <span className="text-sm font-semibold text-red-300" role="alert">{formError}</span>}
          <button type="button" className="btn btn-gold" disabled={pending} onClick={save}>
            {pending && <Spinner />}
            {pending ? "جارٍ اختيار الأسئلة…" : "احفظ كمسودة واعرض الأسئلة"}
          </button>
        </div>
      </div>
    </div>
  );
}
