import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/ui";
import { SectionLogo } from "@/components/section-logo";
import type { Grade, Section } from "@/lib/types";
import { parseParticipants } from "@/lib/participants";
import { SectionForm } from "./section-form";
import { SectionCard } from "./section-card";

export function SectionsView({
  grades,
  sections,
  isSchoolAdmin,
  gradeParam,
}: {
  grades: Grade[];
  sections: Section[];
  isSchoolAdmin: boolean;
  gradeParam?: string;
}) {
  const activeGrade = gradeParam && grades.some((g) => g.$id === gradeParam) ? gradeParam : undefined;
  const shown = activeGrade ? sections.filter((s) => s.gradeId === activeGrade) : sections;
  const gradeName = new Map(grades.map((g) => [g.$id, g.name]));

  return (
    <div className="rise">
      <PageHeader title="الشعب وشعاراتها" subtitle="كل شعبة تأخذ درعاً بلونها وحرفها واسم صفها، ولكل شعبة قائمة بأسماء طلابها المشاركين." />

      {grades.length === 0 ? (
        <EmptyState title="أضف صفاً أولاً">
          <Link href="/dashboard/grades" className="font-bold text-gold hover:underline">اذهب إلى الصفوف</Link>
        </EmptyState>
      ) : (
        <>
          {isSchoolAdmin && (
            <SectionForm
              defaultGradeId={activeGrade}
              grades={grades.map((g) => ({
                id: g.$id,
                name: g.name,
                usedLetters: sections.filter((s) => s.gradeId === g.$id).map((s) => s.letter),
              }))}
            />
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/dashboard/sections" className={`btn text-sm ${!activeGrade ? "btn-gold" : "btn-ghost"}`}>الكل</Link>
            {grades.map((g) => (
              <Link key={g.$id} href={`/dashboard/sections?grade=${g.$id}`} className={`btn text-sm ${activeGrade === g.$id ? "btn-gold" : "btn-ghost"}`}>
                {g.name}
              </Link>
            ))}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.length === 0 && <div className="sm:col-span-3"><EmptyState title="لا توجد شعب هنا بعد" /></div>}
            {shown.map((s) => (
              <SectionCard
                key={s.$id}
                canEdit={isSchoolAdmin}
                gradeName={gradeName.get(s.gradeId) ?? ""}
                section={{
                  id: s.$id,
                  displayName: s.displayName,
                  color: s.color,
                  letter: s.letter,
                  logoSource: s.logoSource,
                  hasLogo: Boolean(s.logoFileId),
                  participants: parseParticipants(s.participants),
                }}
                logo={<SectionLogo section={s} gradeName={gradeName.get(s.gradeId) ?? ""} />}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
