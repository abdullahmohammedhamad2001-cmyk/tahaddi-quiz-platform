import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireSchool } from "@/lib/auth";
import { listGrades, listSections } from "@/lib/data";
import { listCompetitions, listSectionStats } from "@/lib/competition/server";
import { sectionHistory } from "@/lib/stats";
import { HistoryView } from "./history-view";

export const metadata: Metadata = { title: "سجل الشعبة" };

export default async function SectionHistoryPage({ searchParams }: PageProps<"/dashboard/sections/history">) {
  const { school } = await requireSchool();
  const { id } = await searchParams;
  const [grades, sections, competitions, stats] = await Promise.all([listGrades(school.$id), listSections(school.$id), listCompetitions(school.$id), listSectionStats(school.$id)]);
  const section = sections.find((s) => s.$id === id);
  if (!section) redirect("/dashboard/sections");
  return (
    <HistoryView
      section={section}
      gradeName={grades.find((g) => g.$id === section.gradeId)?.name ?? ""}
      stat={stats.find((s) => s.sectionId === section.$id) ?? null}
      entries={sectionHistory(section.$id, competitions, sections)}
    />
  );
}
