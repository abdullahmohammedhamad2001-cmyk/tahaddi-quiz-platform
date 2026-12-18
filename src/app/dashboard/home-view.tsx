import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { SchoolForm } from "@/components/school-form";
import { SectionLogo } from "@/components/section-logo";
import type { CurrentUser, Grade, School, Section } from "@/lib/types";
import type { GradeBoard } from "@/lib/stats";
import { GradeBoards } from "@/components/leaderboard/grade-boards";
import { StaffCard } from "@/components/staff-card";

export function HomeView({
  user,
  school,
  isSchoolAdmin,
  grades,
  sections,
  teacherCount,
  staffNames = [],
  boards = [],
}: {
  user: CurrentUser;
  school: School | null;
  isSchoolAdmin: boolean;
  grades: Grade[];
  sections: Section[];
  teacherCount: number;
  staffNames?: string[];
  boards?: GradeBoard[];
}) {
  if (!school) {
    return (
      <div className="rise">
        <PageHeader title={`أهلاً ${user.name || ""}`} subtitle="الخطوة الأولى: سجّل بيانات مدرستك. بعدها تضيف الصفوف والشعب." />
        <SchoolForm mode="create" />
      </div>
    );
  }

  const gradeName = new Map(grades.map((g) => [g.$id, g.name]));
  const steps = [
    { done: grades.length > 0, label: "أضف الصفوف", href: "/dashboard/grades" },
    { done: sections.length > 0, label: "أضف الشعب وولّد شعاراتها", href: "/dashboard/sections" },
    { done: teacherCount > 0, label: "أضف المعلمين والمدرسين", href: "/dashboard/teachers" },
  ];

  return (
    <div className="rise">
      <PageHeader title={school.name} subtitle={`${school.governorate} · ${school.city}${school.principal ? ` · المدير: ${school.principal}` : ""}`} />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { n: grades.length, label: "صف", href: "/dashboard/grades" },
          { n: sections.length, label: "شعبة", href: "/dashboard/sections" },
          { n: teacherCount, label: "معلم ومدرس", href: "/dashboard/teachers" },
        ].map((s) => (
          <Link key={s.label} href={s.href} className="glass light-sweep p-5 transition-transform hover:-translate-y-0.5">
            <p className="font-display text-5xl text-gold">{s.n}</p>
            <p className="text-white/70">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6">
        <StaffCard principal={school.principal} names={staffNames} />
      </div>

      {isSchoolAdmin && steps.some((s) => !s.done) && (
        <div className="glass mt-6 p-5">
          <p className="font-display text-2xl">خطوات تجهيز المدرسة</p>
          <ol className="mt-3 grid gap-2">
            {steps.map((s, i) => (
              <li key={s.href}>
                <Link href={s.href} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-white/5">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${s.done ? "bg-emerald-500 text-white" : "bg-white/10"}`}>
                    {s.done ? "✓" : i + 1}
                  </span>
                  <span className={s.done ? "text-white/50 line-through" : ""}>{s.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}

      {boards.length > 0 && (
        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="font-display text-3xl">صدارة الشعب في كل صف</h2>
            <Link href="/dashboard/leaderboard" className="text-sm text-gold hover:underline">الترتيب الكامل</Link>
          </div>
          <GradeBoards boards={boards} />
        </section>
      )}

      {sections.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-3xl">الشعب</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {sections.map((s) => (
              <div key={s.$id} className="text-center">
                <SectionLogo section={s} gradeName={gradeName.get(s.gradeId) ?? ""} />
                <p className="mt-1 truncate text-sm text-white/70">{s.displayName}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
