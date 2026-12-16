// One section's record: its totals and every competition it played.
import Link from "next/link";
import { SectionLogo } from "@/components/section-logo";
import { EmptyState, PageHeader } from "@/components/ui";
import { COMPETITION_STATUS_LABELS } from "@/lib/constants";
import { winRate, type HistoryEntry } from "@/lib/stats";
import type { Section, SectionStat } from "@/lib/types";

const RESULT = {
  win: { label: "فوز", cls: "bg-emerald-500/20 text-emerald-200" },
  loss: { label: "خسارة", cls: "bg-red-500/20 text-red-200" },
  draw: { label: "تعادل", cls: "bg-white/10 text-white/80" },
  open: { label: "", cls: "bg-amber-500/15 text-amber-200" },
} as const;

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("ar-IQ", { year: "numeric", month: "long", day: "numeric" }) : "");

export function HistoryView({ section, gradeName, stat, entries }: { section: Section; gradeName: string; stat: SectionStat | null; entries: HistoryEntry[] }) {
  const cards = [
    { label: "المسابقات", value: stat?.played ?? 0 },
    { label: "الانتصارات", value: stat?.wins ?? 0 },
    { label: "نسبة الفوز", value: `${winRate(stat?.wins ?? 0, stat?.played ?? 0)}%` },
    { label: "مجموع النقاط", value: stat?.totalPoints ?? 0 },
  ];
  return (
    <div className="rise">
      <PageHeader title={`سجل شعبة ${section.letter}`} subtitle={gradeName}>
        <Link href="/dashboard/leaderboard" className="btn btn-ghost text-sm">ترتيب الشعب</Link>
      </PageHeader>
      <div className="mb-5 grid gap-4 md:grid-cols-[10rem_1fr]">
        <div className="glass flex items-center justify-center p-4">
          <div className="w-28">
            <SectionLogo section={section} gradeName={gradeName} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className="glass flex flex-col items-center justify-center p-4 text-center">
              <p className="font-display text-4xl tabular-nums text-gold">{c.value}</p>
              <p className="text-sm text-white/60">{c.label}</p>
            </div>
          ))}
        </div>
      </div>
      {entries.length === 0 ? (
        <EmptyState title="لم تلعب هذه الشعبة أي مسابقة بعد" />
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((e) => {
            const r = RESULT[e.result];
            return (
              <li key={e.competition.$id} className="glass flex flex-wrap items-center gap-3 p-3">
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${r.cls}`}>{r.label || COMPETITION_STATUS_LABELS[e.competition.status]}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{e.competition.name}</p>
                  <p className="text-xs text-white/55">
                    ضد {e.opponent ? `شعبة ${e.opponent.letter}` : "شعبة محذوفة"} · {day(e.competition.finishedAt ?? e.competition.$createdAt)}
                  </p>
                </div>
                {e.result !== "open" && (
                  <p className="font-display text-2xl tabular-nums">
                    {e.mine} <span className="text-white/40">-</span> {e.theirs}
                  </p>
                )}
                <Link
                  href={e.competition.status === "finished" ? `/dashboard/competitions/report?id=${e.competition.$id}` : `/dashboard/competitions/view?id=${e.competition.$id}`}
                  className="btn btn-ghost text-sm"
                >
                  {e.competition.status === "finished" ? "التقرير" : "فتح"}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
