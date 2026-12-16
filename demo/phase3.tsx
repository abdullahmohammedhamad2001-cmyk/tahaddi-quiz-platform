// Phase 3 demo pages: competitions list, the wizard, a competition's page,
// the host screen and the projector screen.
import { PageHeader } from "@/components/ui";
import { toLiveRow } from "@/lib/competition/live";
import { CompetitionsView } from "@/app/dashboard/competitions/competitions-view";
import { CompetitionWizard } from "@/app/dashboard/competitions/new/competition-wizard";
import { CompetitionDetail } from "@/app/dashboard/competitions/view/competition-detail";
import { HostView } from "@/app/host/[id]/host-view";
import { DisplayView } from "@/app/display/[id]/display-view";
import Link from "next/link";
import { addRoutes } from "./app";
import { demoQuestions, demoSubjects } from "./phase2-data";
import { demoCompetitions, demoGame, demoStageInfo } from "./phase3-data";
import type { DemoState } from "./store";

function Missing() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="font-display text-3xl gold-text">المسابقة غير موجودة</p>
      <Link href="/dashboard/competitions" className="btn btn-ghost">المسابقات</Link>
    </main>
  );
}

const load = (s: DemoState, id: string | null) => {
  const game = id ? demoGame(id, s) : null;
  const info = game && demoStageInfo(game.competition, s);
  return game && info ? { ...game, info } : null;
};

addRoutes([
  {
    path: "/dashboard/competitions",
    kind: "dashboard",
    title: "المسابقات",
    render: (s) => <CompetitionsView competitions={[...demoCompetitions(s)].sort((a, b) => b.$createdAt.localeCompare(a.$createdAt))} grades={s.grades} sections={s.sections} />,
  },
  {
    path: "/dashboard/competitions/new",
    kind: "dashboard",
    title: "مسابقة جديدة",
    render: (s) => (
      <div className="rise">
        <PageHeader title="مسابقة جديدة" subtitle="تُحفظ مسودة أولاً، فتراجع الأسئلة قبل أن تبدأ." />
        <CompetitionWizard grades={s.grades} sections={s.sections} subjects={demoSubjects(s)} pool={demoQuestions(s)} />
      </div>
    ),
  },
  {
    path: "/dashboard/competitions/view",
    kind: "dashboard",
    title: "المسابقة",
    render: (s, q) => {
      const g = load(s, q.get("id"));
      if (!g) return <PageHeader title="المسابقة غير موجودة" subtitle="ارجع لقائمة المسابقات واختر واحدة." />;
      return <CompetitionDetail key={g.competition.$id + g.questions.map((x) => x.$id).join()} competition={g.competition} info={g.info} settings={g.settings} questions={g.questions} />;
    },
  },
  {
    path: "/host/:id",
    kind: "full",
    title: "تحكم المقدم",
    render: (s, q) => {
      const g = load(s, q.get("id"));
      if (!g) return <Missing />;
      return <HostView key={g.competition.$id} info={g.info} settings={g.settings} questions={g.questions} initial={toLiveRow(g.competition)} serverNow={Date.now()} />;
    },
  },
  {
    path: "/display/:id",
    kind: "full",
    title: "شاشة العرض",
    render: (s, q) => {
      const g = load(s, q.get("id"));
      if (!g) return <Missing />;
      return <DisplayView key={g.competition.$id} info={g.info} initial={toLiveRow(g.competition)} serverNow={Date.now()} />;
    },
  },
]);
