import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { loadHostGame, loadStageInfo, requireTeacher } from "@/lib/competition/server";
import { CompetitionDetail } from "./competition-detail";

export const metadata: Metadata = { title: "المسابقة" };

export default async function CompetitionPage({ searchParams }: PageProps<"/dashboard/competitions/view">) {
  const ctx = await requireTeacher();
  const { id } = await searchParams;
  const game = await loadHostGame(id, ctx);
  const info = game && (await loadStageInfo(game.competition, ctx.school));
  if (!game || !info) redirect("/dashboard/competitions");
  return <CompetitionDetail competition={game.competition} info={info} settings={game.settings} questions={game.questions} />;
}
