// Phase 5 demo pages: school standings, a section's history and the
// competition report. The landing page and the admin additions live in app.tsx.
import { PageHeader } from "@/components/ui";
import { LeaderboardView } from "@/app/dashboard/leaderboard/leaderboard-view";
import { HistoryView } from "@/app/dashboard/sections/history/history-view";
import { ReportView } from "@/app/dashboard/competitions/report/report-view";
import { competitionReport, isSortKey, sectionHistory, standings } from "@/lib/stats";
import { addRoutes } from "./app";
import { demoCompetitions, demoEvents, demoGame, demoStageInfo, demoStats } from "./phase3-data";

addRoutes([
  {
    path: "/dashboard/leaderboard",
    kind: "dashboard",
    title: "ترتيب الشعب",
    render: (s, q) => {
      const grade = q.get("grade");
      const gradeId = grade && s.grades.some((g) => g.$id === grade) ? grade : null;
      const sortQ = q.get("sort");
      const sort = isSortKey(sortQ) ? sortQ : "points";
      return <LeaderboardView rows={standings(demoStats(s), s.sections, s.grades, { gradeId, sort })} grades={s.grades} gradeId={gradeId} sort={sort} />;
    },
  },
  {
    path: "/dashboard/sections/history",
    kind: "dashboard",
    title: "سجل الشعبة",
    render: (s, q) => {
      const section = s.sections.find((x) => x.$id === q.get("id"));
      if (!section) return <PageHeader title="الشعبة غير موجودة" subtitle="ارجع لصفحة الشعب واختر واحدة." />;
      return (
        <HistoryView
          section={section}
          gradeName={s.grades.find((g) => g.$id === section.gradeId)?.name ?? ""}
          stat={demoStats(s).find((x) => x.sectionId === section.$id) ?? null}
          entries={sectionHistory(section.$id, demoCompetitions(s), s.sections)}
        />
      );
    },
  },
  {
    path: "/dashboard/competitions/report",
    kind: "dashboard",
    title: "تقرير المسابقة",
    render: (s, q) => {
      const id = q.get("id");
      const game = id ? demoGame(id, s) : null;
      const info = game && demoStageInfo(game.competition, s);
      if (!game || !info) return <PageHeader title="المسابقة غير موجودة" subtitle="ارجع لقائمة المسابقات واختر واحدة." />;
      if (game.competition.status !== "finished") return <PageHeader title="التقرير يظهر بعد انتهاء المسابقة" subtitle="أكمل المسابقة من شاشة المقدم ثم ارجع هنا." />;
      const events = demoEvents(s).filter((e) => e.competitionId === game.competition.$id);
      return <ReportView competition={game.competition} info={info} report={competitionReport(game.competition, game.questions, events, game.settings.rounds)} />;
    },
  },
]);
