import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import Link from "next/link";
import { isAppwriteConfigured } from "@/lib/appwrite/server";
import { SetupNotice } from "@/components/setup-notice";
import { toLiveRow } from "@/lib/competition/live";
import { loadHostGame, loadStageInfo, requireTeacher, serverClock } from "@/lib/competition/server";
import { HostView } from "./host-view";

export const metadata: Metadata = { title: "تحكم المقدم", ...PRIVATE_PAGE };

export default async function HostPage({ params }: PageProps<"/host/[id]">) {
  if (!isAppwriteConfigured()) return <SetupNotice />;
  const ctx = await requireTeacher();
  const { id } = await params;
  const game = await loadHostGame(id, ctx);
  const info = game && (await loadStageInfo(game.competition, ctx.school));
  if (!game || !info) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="font-display text-3xl gold-text">المسابقة غير موجودة</p>
        <Link href="/dashboard/competitions" className="btn btn-ghost">المسابقات</Link>
      </main>
    );
  }
  return <HostView info={info} settings={game.settings} questions={game.questions} initial={toLiveRow(game.competition)} serverNow={serverClock()} />;
}
