"use client";
// The report of a finished competition: the result, each team's numbers and
// every question with what happened. "حفظ PDF" opens the browser's print
// window, where the teacher picks "Save as PDF"; the page prints on white.
import Link from "next/link";
import { SectionLogo } from "@/components/section-logo";
import type { StageInfo } from "@/components/competition/stage";
import { LIFELINE_LABELS, OPTION_LETTERS } from "@/lib/constants";
import type { CompetitionReport, TeamReport } from "@/lib/stats";
import type { Competition, LifelineKind, Team } from "@/lib/types";

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("ar-IQ", { year: "numeric", month: "long", day: "numeric", weekday: "long" }) : "");
const pct = (t: TeamReport) => (t.correct + t.wrong ? `${Math.round((t.correct / (t.correct + t.wrong)) * 100)}%` : "—");

export function ReportView({ competition: c, info, report }: { competition: Competition; info: StageInfo; report: CompetitionReport }) {
  const team = (t: Team) => (t === "A" ? info.teamA : info.teamB);
  const winner: Team | null = c.scoreA === c.scoreB ? null : c.scoreA > c.scoreB ? "A" : "B";
  const rows: { label: string; value: (t: TeamReport) => string | number }[] = [
    { label: "النقاط", value: (t) => t.points },
    { label: "إجابات صحيحة", value: (t) => t.correct },
    { label: "إجابات خاطئة", value: (t) => t.wrong },
    { label: "نسبة الصواب", value: pct },
    { label: "متوسط زمن الإجابة", value: (t) => (t.avgSeconds === null ? "—" : `${t.avgSeconds} ث`) },
    { label: "أسرع إجابة", value: (t) => (t.fastestSeconds === null ? "—" : `${t.fastestSeconds} ث`) },
    ...(Object.keys(LIFELINE_LABELS) as LifelineKind[]).map((k) => ({ label: LIFELINE_LABELS[k], value: (t: TeamReport) => t.lifelines[k] })),
  ];
  const cell = "border border-white/10 p-2 print:border-gray-300";

  return (
    <div className="rise">
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <Link href={`/dashboard/competitions/view?id=${c.$id}`} className="btn btn-ghost text-sm">→ المسابقة</Link>
        <div className="flex-1" />
        <button type="button" className="btn btn-gold" onClick={() => window.print()}>
          🖨 حفظ PDF أو طباعة
        </button>
      </div>
      <p className="mb-4 text-xs text-white/50 print:hidden">في نافذة الطباعة اختر &quot;حفظ بتنسيق PDF&quot; لتحصل على ملف.</p>

      <article id="report" className="glass flex flex-col gap-6 p-6 print:border-0 print:bg-white print:p-0 print:text-black print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b border-white/10 pb-4 print:border-gray-300">
          <div>
            <p className="text-sm text-white/60 print:text-gray-600">{info.schoolName}</p>
            <h1 className="font-display text-3xl text-gold print:text-black">تقرير مسابقة: {c.name}</h1>
            <p className="text-sm text-white/60 print:text-gray-600">
              {info.gradeName} · {day(c.finishedAt ?? c.startedAt)}
            </p>
          </div>
          <p className="font-display text-2xl text-gold print:text-black">تحدي</p>
        </header>

        <section className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
          {(["A", "B"] as Team[]).map((t, i) => (
            <div key={t} className={`flex flex-col items-center gap-1 ${i === 1 ? "order-3" : ""}`}>
              <div className="w-24">
                <SectionLogo section={team(t)} gradeName={info.gradeName} />
              </div>
              <p className="font-bold">شعبة {team(t).letter}</p>
              <p className="font-display text-5xl tabular-nums" style={{ color: team(t).color }}>
                {t === "A" ? c.scoreA : c.scoreB}
              </p>
              {winner === t && <p className="rounded-full bg-gold px-3 py-0.5 text-sm font-bold text-navy">🏆 الفائز</p>}
            </div>
          ))}
          <p className="order-2 font-display text-3xl text-white/40 print:text-gray-400">{winner ? "VS" : "تعادل"}</p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-xl text-gold print:text-black">أرقام الفريقين</h2>
          <table className="w-full border-collapse text-center text-sm">
            <thead>
              <tr>
                <th className={`${cell} text-right`} />
                <th className={cell}>شعبة {info.teamA.letter}</th>
                <th className={cell}>شعبة {info.teamB.letter}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <td className={`${cell} text-right`}>{r.label}</td>
                  <td className={`${cell} tabular-nums`}>{r.value(report.teams.A)}</td>
                  <td className={`${cell} tabular-nums`}>{r.value(report.teams.B)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 font-display text-xl text-gold print:text-black">الأسئلة</h2>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-xs text-white/60 print:text-gray-600">
                <th className={cell}>#</th>
                <th className={`${cell} text-right`}>السؤال والإجابة الصحيحة</th>
                <th className={cell}>شعبة {info.teamA.letter}</th>
                <th className={cell}>شعبة {info.teamB.letter}</th>
              </tr>
            </thead>
            <tbody>
              {report.questions.map((q) => {
                const res = (t: Team) => {
                  const a = q.answers.filter((x) => x.team === t);
                  const lifes = q.lifelines.filter((x) => x.team === t).map((x) => LIFELINE_LABELS[x.kind]);
                  if (!a.length && !lifes.length) return <span className="text-white/30 print:text-gray-400">—</span>;
                  return (
                    <span className="flex flex-col items-center">
                      {a.map((x, i) => (
                        <span key={i} className={x.correct ? "text-emerald-300 print:text-green-700" : "text-red-300 print:text-red-700"}>
                          {x.correct ? `✓ +${x.points}` : "✗"}
                          {x.seconds !== null && <span className="text-xs text-white/50 print:text-gray-500"> ({x.seconds} ث)</span>}
                        </span>
                      ))}
                      {lifes.length > 0 && <span className="text-xs text-white/50 print:text-gray-500">{lifes.join("، ")}</span>}
                    </span>
                  );
                };
                return (
                  <tr key={q.question.$id} className="break-inside-avoid">
                    <td className={`${cell} text-center text-white/60 print:text-gray-600`}>{q.tieBreaker ? "حسم" : `${q.n}`}</td>
                    <td className={cell}>
                      <p dir="auto">{q.question.text}</p>
                      <p className="text-xs text-emerald-300 print:text-green-700">
                        {OPTION_LETTERS[q.question.correctIndex]}: <bdi>{q.question.options[q.question.correctIndex]}</bdi>
                      </p>
                    </td>
                    <td className={`${cell} text-center`}>{res("A")}</td>
                    <td className={`${cell} text-center`}>{res("B")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <footer className="text-center text-xs text-white/40 print:text-gray-500">منصة تحدي للمسابقات المدرسية</footer>
      </article>
    </div>
  );
}
