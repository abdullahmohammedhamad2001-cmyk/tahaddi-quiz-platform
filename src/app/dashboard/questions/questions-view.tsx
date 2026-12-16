import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/ui";
import { QUESTIONS_PER_PAGE } from "@/lib/constants";
import { filtersToQuery, type QuestionFilters } from "@/lib/questions";
import type { Question, Subject } from "@/lib/types";
import { FilterBar } from "./filter-bar";
import { QuestionCard, type Who } from "./question-card";

export function QuestionsView({
  questions,
  total,
  filters,
  subjects,
  who,
}: {
  questions: Question[];
  total: number;
  filters: QuestionFilters;
  subjects: Subject[];
  who: Who;
}) {
  const bySubject = new Map(subjects.map((s) => [s.$id, s]));
  const pages = Math.max(1, Math.ceil(total / QUESTIONS_PER_PAGE));
  const filtered = Object.entries(filters).some(([k, v]) => k !== "page" && v !== undefined);
  const pageLink = (page: number) => `/dashboard/questions${filtersToQuery({ ...filters, page })}`;

  return (
    <div className="rise">
      <PageHeader
        title="بنك الأسئلة"
        subtitle={`${total} سؤال${filtered ? " بهذه الفلاتر" : ""}. أسئلة مدرستك والبنك العام المشترك بين كل المدارس.`}
      >
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/questions/import" className="btn btn-ghost">استيراد من Excel</Link>
          <Link href="/dashboard/questions/new" className="btn btn-gold">+ سؤال جديد</Link>
        </div>
      </PageHeader>

      <FilterBar filters={filters} subjects={subjects} hasSchool={Boolean(who.schoolId)} />

      {questions.length === 0 ? (
        filtered ? (
          <EmptyState title="لا توجد أسئلة بهذه الفلاتر">
            <Link href="/dashboard/questions" className="text-gold hover:underline">اعرض كل الأسئلة</Link>
          </EmptyState>
        ) : (
          <EmptyState title="البنك فارغ">أضف سؤالاً بنفسك، أو استورد ملف Excel فيه أسئلة كثيرة مرة وحدة.</EmptyState>
        )
      ) : (
        <div className="grid gap-4">
          {questions.map((q) => (
            <QuestionCard key={q.$id} q={q} subject={q.subjectId ? bySubject.get(q.subjectId) : undefined} who={who} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-3" aria-label="الصفحات">
          {filters.page > 1 ? <Link href={pageLink(filters.page - 1)} className="btn btn-ghost text-sm">السابقة</Link> : <span className="btn btn-ghost pointer-events-none text-sm opacity-40">السابقة</span>}
          <span className="text-sm text-white/70">صفحة {filters.page} من {pages}</span>
          {filters.page < pages ? <Link href={pageLink(filters.page + 1)} className="btn btn-ghost text-sm">التالية</Link> : <span className="btn btn-ghost pointer-events-none text-sm opacity-40">التالية</span>}
        </nav>
      )}
    </div>
  );
}
