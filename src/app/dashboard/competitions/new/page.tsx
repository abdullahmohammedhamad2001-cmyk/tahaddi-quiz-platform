import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { listGrades, listSections, listSubjects } from "@/lib/data";
import { listQuestionMeta, requireTeacher } from "@/lib/competition/server";
import { CompetitionWizard } from "./competition-wizard";

export const metadata: Metadata = { title: "مسابقة جديدة" };

export default async function NewCompetitionPage() {
  const ctx = await requireTeacher();
  const [grades, sections, subjects, pool] = await Promise.all([
    listGrades(ctx.school.$id),
    listSections(ctx.school.$id),
    listSubjects(),
    listQuestionMeta(ctx.school.$id),
  ]);
  return (
    <div className="rise">
      <PageHeader title="مسابقة جديدة" subtitle="تُحفظ مسودة أولاً، فتراجع الأسئلة قبل أن تبدأ." />
      <CompetitionWizard grades={grades} sections={sections} subjects={subjects} pool={pool} />
    </div>
  );
}
