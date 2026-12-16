"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES, DIFFICULTIES, LEVELS, QUESTION_TYPES, STREAMS, STREAM_LABELS } from "@/lib/constants";
import { CATEGORY_LABELS, DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, filtersToQuery, subjectLabel, type QuestionFilters } from "@/lib/questions";
import type { Subject } from "@/lib/types";

const BASE = "/dashboard/questions";

export function FilterBar({ filters, subjects, hasSchool }: { filters: QuestionFilters; subjects: Subject[]; hasSchool: boolean }) {
  const router = useRouter();
  const go = (patch: Partial<QuestionFilters>) => router.push(BASE + filtersToQuery({ ...filters, ...patch, page: 1 }));
  const shownSubjects = subjects.filter((s) => (!filters.level || s.level === filters.level) && (!filters.stream || s.stream === filters.stream));
  const active = Object.entries(filters).some(([k, v]) => k !== "page" && v !== undefined);

  return (
    <div className="glass mb-5 grid gap-3 p-4">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: String(new FormData(e.currentTarget).get("q") || "").trim() || undefined });
        }}
      >
        <input name="q" defaultValue={filters.q} key={filters.q ?? ""} className="input flex-1" placeholder="ابحث في نص السؤال…" aria-label="بحث" />
        <button className="btn btn-gold">بحث</button>
      </form>

      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <select aria-label="النوع" className="input" value={filters.type ?? ""} onChange={(e) => go({ type: (e.target.value || undefined) as QuestionFilters["type"] })}>
          <option value="">كل الأنواع</option>
          {QUESTION_TYPES.map((t) => <option key={t} value={t}>{QUESTION_TYPE_LABELS[t]}</option>)}
        </select>
        <select aria-label="الصف" className="input" value={filters.level ?? ""} onChange={(e) => go({ level: e.target.value ? Number(e.target.value) : undefined, subjectId: undefined })}>
          <option value="">كل الصفوف</option>
          {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>
        <select aria-label="الفرع" className="input" value={filters.stream ?? ""} onChange={(e) => go({ stream: (e.target.value || undefined) as QuestionFilters["stream"], subjectId: undefined })}>
          <option value="">كل الفروع</option>
          {STREAMS.map((s) => <option key={s} value={s}>{STREAM_LABELS[s]}</option>)}
        </select>
        <select aria-label="المادة" className="input" value={filters.subjectId ?? ""} onChange={(e) => go({ subjectId: e.target.value || undefined, chapter: undefined })}>
          <option value="">كل المواد</option>
          {shownSubjects.map((s) => <option key={s.$id} value={s.$id}>{subjectLabel(s)}</option>)}
        </select>
        <select aria-label="التصنيف" className="input" value={filters.category ?? ""} onChange={(e) => go({ category: (e.target.value || undefined) as QuestionFilters["category"] })}>
          <option value="">كل التصنيفات</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>
        <select aria-label="الصعوبة" className="input" value={filters.difficulty ?? ""} onChange={(e) => go({ difficulty: (e.target.value || undefined) as QuestionFilters["difficulty"] })}>
          <option value="">كل المستويات</option>
          {DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABELS[d]}</option>)}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {hasSchool && (
          <div className="flex gap-1 rounded-xl bg-white/5 p-1" role="group" aria-label="البنك">
            {([[undefined, "الكل"], ["school", "بنك المدرسة"], ["global", "البنك العام"]] as const).map(([v, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={filters.bank === v}
                onClick={() => go({ bank: v })}
                className={`rounded-lg px-3 py-1 font-semibold ${filters.bank === v ? "bg-gold text-navy" : "text-white/70 hover:bg-white/10"}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {filters.chapter && (
          <span className="rounded-full bg-white/10 px-3 py-1">
            الفصل: {filters.chapter}{" "}
            <button type="button" className="font-bold text-gold" onClick={() => go({ chapter: undefined })} aria-label="إزالة فلتر الفصل">×</button>
          </span>
        )}
        {active && <Link href={BASE} className="ms-auto font-semibold text-gold hover:underline">مسح الفلاتر</Link>}
      </div>
    </div>
  );
}
