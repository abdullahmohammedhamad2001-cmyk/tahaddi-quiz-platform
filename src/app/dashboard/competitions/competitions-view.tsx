import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/ui";
import { COMPETITION_STATUS_LABELS } from "@/lib/constants";
import type { Competition, Grade, Section } from "@/lib/types";

const STATUS_TONE = {
  draft: "bg-white/10 text-white/80",
  live: "bg-emerald-500/20 text-emerald-200",
  paused: "bg-amber-500/20 text-amber-200",
  finished: "bg-gold/15 text-gold",
} as const;

export function CompetitionsView({ competitions, grades, sections }: { competitions: Competition[]; grades: Grade[]; sections: Section[] }) {
  const grade = new Map(grades.map((g) => [g.$id, g]));
  const section = new Map(sections.map((s) => [s.$id, s]));
  const name = (id: string) => (section.get(id) ? `شعبة ${section.get(id)!.letter}` : "شعبة محذوفة");
  const running = competitions.filter((c) => c.status === "live" || c.status === "paused");

  return (
    <div className="rise">
      <PageHeader title="المسابقات" subtitle="أنشئ مسابقة بين شعبتين من نفس الصف، وأدرها من شاشة المقدم على البروجكتر.">
        <Link href="/dashboard/competitions/new" className="btn btn-gold">+ مسابقة جديدة</Link>
      </PageHeader>

      {running.length > 0 && (
        <div className="mb-6 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
          <p className="mb-2 font-bold text-emerald-200">جارية الآن</p>
          <div className="flex flex-wrap gap-2">
            {running.map((c) => (
              <Link key={c.$id} href={`/host/${c.$id}`} className="btn btn-ghost text-sm">
                {c.name} · {c.scoreA} - {c.scoreB} · تحكم المقدم
              </Link>
            ))}
          </div>
        </div>
      )}

      {competitions.length === 0 ? (
        <EmptyState title="لا توجد مسابقات بعد">
          ابدأ بمسابقة بين شعبتين. تختار نوع الأسئلة وعددها والجولات، وتختار المنصة الأسئلة من البنك.
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {competitions.map((c) => (
            <Link key={c.$id} href={`/dashboard/competitions/view?id=${c.$id}`} className="glass block p-5 transition hover:-translate-y-0.5 hover:border-gold/40">
              <div className="mb-3 flex items-start justify-between gap-2">
                <p className="font-bold leading-snug">{c.name}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_TONE[c.status]}`}>{COMPETITION_STATUS_LABELS[c.status]}</span>
              </div>
              <p className="text-sm text-white/60">{grade.get(c.gradeId)?.name ?? "صف محذوف"}</p>
              <div className="mt-3 flex items-center justify-between text-lg font-bold">
                <span style={{ color: section.get(c.teamASectionId)?.color }}>{name(c.teamASectionId)}</span>
                {c.status === "draft" ? <span className="text-sm text-white/40">ضد</span> : <span className="font-display text-2xl tabular-nums">{c.scoreA} - {c.scoreB}</span>}
                <span style={{ color: section.get(c.teamBSectionId)?.color }}>{name(c.teamBSectionId)}</span>
              </div>
              {c.status === "finished" && (
                <p className="mt-2 text-center text-xs text-gold">
                  {c.winnerSectionId ? `الفائز: ${name(c.winnerSectionId)}` : "تعادل"}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
