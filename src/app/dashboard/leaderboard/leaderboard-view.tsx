// School standings: every section that has played, by points, wins or win
// rate, for all grades or one.
import Link from "next/link";
import { SectionLogo } from "@/components/section-logo";
import { EmptyState, PageHeader } from "@/components/ui";
import { SORT_LABELS, type SortKey, type Standing } from "@/lib/stats";
import type { Grade } from "@/lib/types";
import type { GradeBoard } from "@/lib/stats";
import { GradeBoards } from "@/components/leaderboard/grade-boards";

const MEDALS = ["🥇", "🥈", "🥉"];

export function StandingsTable({ rows, showSchool }: { rows: (Standing & { schoolName?: string })[]; showSchool?: boolean }) {
  return (
    <div className="glass overflow-x-auto p-2">
      <table className="w-full min-w-[640px] text-right text-sm">
        <thead className="text-xs text-white/55">
          <tr>
            <th className="p-2">#</th>
            <th className="p-2">الشعبة</th>
            {showSchool && <th className="p-2">المدرسة</th>}
            <th className="p-2 text-center">لعبت</th>
            <th className="p-2 text-center">فازت</th>
            <th className="p-2 text-center">تعادل</th>
            <th className="p-2 text-center">خسرت</th>
            <th className="p-2 text-center">نسبة الفوز</th>
            <th className="p-2 text-center">النقاط</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.section.$id} className={`border-t border-white/10 ${i < 3 ? "bg-gold/[.06]" : ""}`}>
              <td className="p-2 text-lg">{MEDALS[i] ?? <span className="text-white/60">{i + 1}</span>}</td>
              <td className="p-2">
                {showSchool ? (
                  <span className="flex items-center gap-3">
                  <span className="w-10 shrink-0">
                    <SectionLogo section={r.section} gradeName={r.gradeName} />
                  </span>
                  <span>
                    <b>شعبة {r.section.letter}</b>
                    <span className="block text-xs text-white/55">{r.gradeName}</span>
                  </span>
                </span>
                ) : (
                  <Link href={`/dashboard/sections/history?id=${r.section.$id}`} className="flex items-center gap-3 hover:text-gold">
                  <span className="w-10 shrink-0">
                    <SectionLogo section={r.section} gradeName={r.gradeName} />
                  </span>
                  <span>
                    <b>شعبة {r.section.letter}</b>
                    <span className="block text-xs text-white/55">{r.gradeName}</span>
                  </span>
                </Link>
                )}
              </td>
              {showSchool && <td className="p-2 text-white/75">{r.schoolName}</td>}
              <td className="p-2 text-center tabular-nums">{r.played}</td>
              <td className="p-2 text-center tabular-nums text-emerald-300">{r.wins}</td>
              <td className="p-2 text-center tabular-nums">{r.draws}</td>
              <td className="p-2 text-center tabular-nums text-red-300">{r.losses}</td>
              <td className="p-2 text-center">
                <span className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
                    <span className="block h-full rounded-full bg-gold" style={{ width: `${r.rate}%` }} />
                  </span>
                  <span className="tabular-nums">{r.rate}%</span>
                </span>
              </td>
              <td className="p-2 text-center font-display text-xl tabular-nums text-gold">{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LeaderboardView({ rows, boards = [], grades, gradeId, sort }: { rows: Standing[]; boards?: GradeBoard[]; grades: Grade[]; gradeId: string | null; sort: SortKey }) {
  const href = (g: string | null, s: SortKey) => {
    const q = new URLSearchParams();
    if (g) q.set("grade", g);
    if (s !== "points") q.set("sort", s);
    const qs = q.toString();
    return `/dashboard/leaderboard${qs ? `?${qs}` : ""}`;
  };
  const chip = (active: boolean) => `rounded-full px-3 py-1 text-sm transition ${active ? "bg-gold text-navy font-bold" : "bg-white/5 hover:bg-white/10"}`;
  return (
    <div className="rise">
      <PageHeader title="ترتيب الشعب" subtitle="يُحدَّث تلقائياً بعد كل مسابقة تنتهي." />
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-white/55">الصف:</span>
          <Link href={href(null, sort)} className={chip(!gradeId)}>كل الصفوف</Link>
          {grades.map((g) => (
            <Link key={g.$id} href={href(g.$id, sort)} className={chip(gradeId === g.$id)}>
              {g.name}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-white/55">الترتيب حسب:</span>
          {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
            <Link key={k} href={href(gradeId, k)} className={chip(sort === k)}>
              {SORT_LABELS[k]}
            </Link>
          ))}
        </div>
      </div>
      {boards.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 font-display text-2xl">صدارة كل صف</h2>
          <GradeBoards boards={boards} />
        </div>
      )}
      <h2 className="mb-3 font-display text-2xl">جدول الترتيب</h2>
      {rows.length === 0 ? (
        <EmptyState title="لا توجد نتائج بعد">يظهر الترتيب بعد أول مسابقة تنتهي{gradeId ? " في هذا الصف" : ""}.</EmptyState>
      ) : (
        <StandingsTable rows={rows} />
      )}
    </div>
  );
}
