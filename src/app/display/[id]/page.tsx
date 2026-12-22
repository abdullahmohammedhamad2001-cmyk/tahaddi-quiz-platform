import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import Link from "next/link";
import { isAppwriteConfigured } from "@/lib/appwrite/server";
import { SetupNotice } from "@/components/setup-notice";
import { toLiveRow } from "@/lib/competition/live";
import { getOwnCompetition, loadStageInfo, requireTeacher, serverClock } from "@/lib/competition/server";
import { DisplayView } from "./display-view";

export const metadata: Metadata = { title: "شاشة العرض", ...PRIVATE_PAGE };

export default async function DisplayPage({ params }: PageProps<"/display/[id]">) {
  if (!isAppwriteConfigured()) return <SetupNotice />;
  const ctx = await requireTeacher();
  const { id } = await params;
  const competition = await getOwnCompetition(id, ctx.school.$id);
  const info = competition && (await loadStageInfo(competition, ctx.school));
  if (!competition || !info) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="font-display text-3xl gold-text">المسابقة غير موجودة</p>
        <Link href="/dashboard/competitions" className="btn btn-ghost">المسابقات</Link>
      </main>
    );
  }
  return <DisplayView info={info} initial={toLiveRow(competition)} serverNow={serverClock()} />;
}
