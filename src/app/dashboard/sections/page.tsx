import type { Metadata } from "next";
import { requireSchool } from "@/lib/auth";
import { listGrades, listSections } from "@/lib/data";
import { SectionsView } from "./sections-view";

export const metadata: Metadata = { title: "الشعب" };

export default async function SectionsPage({ searchParams }: PageProps<"/dashboard/sections">) {
  const { school, isSchoolAdmin } = await requireSchool();
  const { grade } = await searchParams;
  const [grades, sections] = await Promise.all([listGrades(school.$id), listSections(school.$id)]);
  return <SectionsView grades={grades} sections={sections} isSchoolAdmin={isSchoolAdmin} gradeParam={typeof grade === "string" ? grade : undefined} />;
}
