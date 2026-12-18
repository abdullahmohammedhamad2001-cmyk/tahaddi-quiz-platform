import type { Metadata } from "next";
import { getSchoolContext } from "@/lib/auth";
import { listGrades, listMembers, listSections } from "@/lib/data";
import { listSectionStats } from "@/lib/competition/server";
import { gradeBoards } from "@/lib/stats";
import { HomeView } from "./home-view";
import { displayContact } from "@/lib/identity";
import { PendingView } from "./pending-view";

export const metadata: Metadata = { title: "لوحة المدرسة" };

export default async function DashboardHome() {
  const { user, school, isSchoolAdmin, pendingSchool } = await getSchoolContext();
  if (pendingSchool) return <PendingView user={user} school={pendingSchool} />;
  if (!school) return <HomeView user={user} school={null} isSchoolAdmin={isSchoolAdmin} grades={[]} sections={[]} teacherCount={0} boards={[]} />;

  const [grades, sections, members, stats] = await Promise.all([
    listGrades(school.$id),
    listSections(school.$id),
    listMembers(school.teamId),
    listSectionStats(school.$id).catch(() => []),
  ]);
  const staff = members.filter((m) => m.roles.includes("teacher"));
  const teacherCount = staff.length;
  return <HomeView user={user} school={school} isSchoolAdmin={isSchoolAdmin} grades={grades} sections={sections} teacherCount={teacherCount} staffNames={staff.map((m) => m.name || displayContact(m.email))} boards={gradeBoards(stats, sections, grades)} />;
}
