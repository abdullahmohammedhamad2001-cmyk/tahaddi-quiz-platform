import type { Metadata } from "next";
import { requireSchool } from "@/lib/auth";
import { listGrades, listSections } from "@/lib/data";
import { GradesView } from "./grades-view";

export const metadata: Metadata = { title: "الصفوف" };

export default async function GradesPage() {
  const { school, isSchoolAdmin } = await requireSchool();
  const [grades, sections] = await Promise.all([listGrades(school.$id), listSections(school.$id)]);
  return <GradesView grades={grades} sections={sections} isSchoolAdmin={isSchoolAdmin} />;
}
