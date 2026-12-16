import Link from "next/link";
import { deleteGrade } from "@/app/actions/grades";
import { STREAM_LABELS } from "@/lib/constants";
import { ActionButton } from "@/components/action-button";
import { EmptyState, PageHeader } from "@/components/ui";
import type { Grade, Section } from "@/lib/types";
import { GradeForm } from "./grade-form";

export function GradesView({ grades, sections, isSchoolAdmin }: { grades: Grade[]; sections: Section[]; isSchoolAdmin: boolean }) {
  return (
    <div className="rise">
      <PageHeader title="الصفوف" subtitle="مثل: الخامس العلمي، السادس العلمي، الخامس الأدبي. المسابقة تكون بين شعبتين من نفس الصف." />
      {isSchoolAdmin && <GradeForm />}

      <div className="mt-6 grid gap-3">
        {grades.length === 0 && <EmptyState title="لا توجد صفوف بعد">أضف أول صف من النموذج أعلاه.</EmptyState>}
        {grades.map((g) => {
          const count = sections.filter((s) => s.gradeId === g.$id).length;
          return (
            <div key={g.$id} className="glass flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <p className="font-display text-2xl">{g.name}</p>
                <p className="text-sm text-white/55">
                  {g.stream === "general" ? "متوسط" : `إعدادي · ${STREAM_LABELS[g.stream]}`} · {count} شعبة
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/dashboard/sections?grade=${g.$id}`} className="btn btn-ghost text-sm">الشعب</Link>
                {isSchoolAdmin && (
                  <ActionButton action={deleteGrade} arg={g.$id} className="btn btn-danger text-sm" confirmText={`حذف ${g.name}؟`}>
                    حذف
                  </ActionButton>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
