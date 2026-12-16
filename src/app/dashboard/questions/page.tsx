import type { Metadata } from "next";
import { requireQuestionAccess } from "@/lib/auth";
import { listQuestions, listSubjects } from "@/lib/data";
import { parseQuestionFilters } from "@/lib/questions";
import { QuestionsView } from "./questions-view";

export const metadata: Metadata = { title: "بنك الأسئلة" };

export default async function QuestionsPage({ searchParams }: PageProps<"/dashboard/questions">) {
  const { who } = await requireQuestionAccess();
  const filters = parseQuestionFilters(await searchParams);
  const [subjects, { rows, total }] = await Promise.all([listSubjects(), listQuestions(who.schoolId, filters)]);
  return <QuestionsView questions={rows} total={total} filters={filters} subjects={subjects} who={who} />;
}
