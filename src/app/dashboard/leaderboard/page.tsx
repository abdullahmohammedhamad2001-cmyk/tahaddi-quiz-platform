import type { Metadata } from "next";
import { requireSchool } from "@/lib/auth";
import { listGrades, listSections } from "@/lib/data";
import { listSectionStats } from "@/lib/competition/server";
import { gradeBoards, isSortKey, standings } from "@/lib/stats";
import { LeaderboardView } from "./leaderboard-view";

export const metadata: Metadata = { title: "ترتيب الشعب" };

export default async function LeaderboardPage({ searchParams }: PageProps<"/dashboard/leaderboard">) {
  const { school } = await requireSchool();
  const { grade, sort } = await searchParams;
  const [grades, sections, stats] = await Promise.all([listGrades(school.$id), listSections(school.$id), listSectionStats(school.$id)]);
  const gradeId = typeof grade === "string" && grades.some((g) => g.$id === grade) ? grade : null;
  const key = isSortKey(sort) ? sort : "points";
  const boards = gradeBoards(stats, sections, grades).filter((b) => !gradeId || b.grade.$id === gradeId);
  return <LeaderboardView rows={standings(stats, sections, grades, { gradeId, sort: key })} boards={boards} grades={grades} gradeId={gradeId} sort={key} />;
}
