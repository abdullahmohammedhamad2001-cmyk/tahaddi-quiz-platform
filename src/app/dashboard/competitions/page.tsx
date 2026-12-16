import type { Metadata } from "next";
import { listGrades, listSections } from "@/lib/data";
import { listCompetitions, requireTeacher } from "@/lib/competition/server";
import { CompetitionsView } from "./competitions-view";

export const metadata: Metadata = { title: "المسابقات" };

export default async function CompetitionsPage() {
  const ctx = await requireTeacher();
  const [competitions, grades, sections] = await Promise.all([listCompetitions(ctx.school.$id), listGrades(ctx.school.$id), listSections(ctx.school.$id)]);
  return <CompetitionsView competitions={competitions} grades={grades} sections={sections} />;
}
