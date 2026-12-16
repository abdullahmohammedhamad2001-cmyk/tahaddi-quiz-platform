import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { loadCompetitionEvents, loadHostGame, loadStageInfo, requireTeacher } from "@/lib/competition/server";
import { competitionReport } from "@/lib/stats";
import { ReportView } from "./report-view";

export const metadata: Metadata = { title: "تقرير المسابقة" };

export default async function ReportPage({ searchParams }: PageProps<"/dashboard/competitions/report">) {
  const ctx = await requireTeacher();
  const { id } = await searchParams;
  const game = await loadHostGame(id, ctx);
  const info = game && (await loadStageInfo(game.competition, ctx.school));
  if (!game || !info) redirect("/dashboard/competitions");
  if (game.competition.status !== "finished") redirect(`/dashboard/competitions/view?id=${game.competition.$id}`);
  const events = await loadCompetitionEvents(game.competition.$id);
  return <ReportView competition={game.competition} info={info} report={competitionReport(game.competition, game.questions, events, game.settings.rounds)} />;
}
