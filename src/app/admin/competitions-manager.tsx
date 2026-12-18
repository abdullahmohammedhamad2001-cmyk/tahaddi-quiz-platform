"use client";

import { useMemo, useState, useTransition } from "react";
import { deleteCompetitionsAsAdmin } from "@/app/actions/admin-competitions";
import { COMPETITION_STATUS_LABELS } from "@/lib/constants";

export type AdminCompetitionRow = {
  id: string;
  name: string;
  schoolId: string;
  schoolName: string;
  gradeName: string;
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  status: keyof typeof COMPETITION_STATUS_LABELS;
  /** ISO date the competition ended, or was made */
  date: string;
};

const day = (iso: string) => iso.slice(0, 10);

/** Past competitions of every school, with a way to delete them and their results. */
export function CompetitionsManager({ rows, schools }: { rows: AdminCompetitionRow[]; schools: { id: string; name: string }[] }) {
  const [list, setList] = useState(rows);
  const [school, setSchool] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok?: boolean; text: string } | null>(null);

  const shown = useMemo(
    () =>
      list.filter(
        (r) => (!school || r.schoolId === school) && (!from || day(r.date) >= from) && (!to || day(r.date) <= to),
      ),
    [list, school, from, to],
  );
  const shownPicked = shown.filter((r) => picked.has(r.id));
  const allPicked = shown.length > 0 && shownPicked.length === shown.length;

  function toggle(id: string) {
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function toggleAll() {
    setPicked((p) => {
      const n = new Set(p);
      for (const r of shown) {
        if (allPicked) n.delete(r.id);
        else n.add(r.id);
      }
      return n;
    });
  }

  function remove(ids: string[], label: string) {
    if (!ids.length) return;
    if (!window.confirm(`تحذف ${label} ونتائجها نهائياً؟ تختفي من سجل الشعب ولوحات الصدارة والتقارير عند المدارس، وما ترجع.`)) return;
    start(async () => {
      const r = await deleteCompetitionsAsAdmin(ids);
      setResult({ ok: r.ok, text: r.message || r.error || "" });
      if (r.ok) {
        const gone = new Set(ids);
        setList((l) => l.filter((x) => !gone.has(x.id)));
        setPicked((p) => new Set([...p].filter((x) => !gone.has(x))));
      }
    });
  }

  return (
    <section id="competitions" className="mt-8">
      <h2 className="mb-1 text-xl font-bold">نتائج المسابقات</h2>
      <p className="mb-3 text-sm text-white/60">
        احذف مسابقة حتى تختفي نتيجتها من المدارس: سجل الشعب، ترتيب الصفوف، لوحة الصدارة العامة والتقارير. النقاط تنحسب من جديد من المسابقات الباقية.
      </p>
      <div className="glass mb-3 flex flex-wrap items-end gap-3 p-4 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-white/60">المدرسة</span>
          <select className="input min-w-[200px]" value={school} onChange={(e) => setSchool(e.target.value)}>
            <option value="">كل المدارس</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-white/60">من تاريخ</span>
          <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-white/60">إلى تاريخ</span>
          <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button
          type="button"
          className="btn btn-danger px-4 py-2 text-sm"
          disabled={pending || !shownPicked.length}
          onClick={() => remove(shownPicked.map((r) => r.id), shownPicked.length === 1 ? "المسابقة المختارة" : `${shownPicked.length} مسابقات`)}
        >
          {pending ? "لحظة…" : `حذف المختارة (${shownPicked.length})`}
        </button>
        {result && <span className={result.ok ? "text-emerald-300" : "text-red-300"}>{result.text}</span>}
      </div>
      {shown.length ? (
        <div className="glass overflow-x-auto">
          <table className="w-full min-w-[860px] text-right text-sm">
            <thead className="bg-white/5 text-xs text-white/60">
              <tr>
                <th className="px-3 py-3">
                  <input type="checkbox" aria-label="اختيار الكل" checked={allPicked} onChange={toggleAll} />
                </th>
                <th className="px-4 py-3">المسابقة</th>
                <th className="px-4 py-3">المدرسة</th>
                <th className="px-4 py-3">الصف</th>
                <th className="px-4 py-3">الشعبتان والنتيجة</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">التاريخ</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-t border-white/10">
                  <td className="px-3 py-3">
                    <input type="checkbox" aria-label={`اختيار ${r.name}`} checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    <bdi>{r.name}</bdi>
                  </td>
                  <td className="px-4 py-3">{r.schoolName}</td>
                  <td className="px-4 py-3">{r.gradeName}</td>
                  <td className="px-4 py-3">
                    <bdi>{r.teamA}</bdi> <span className="font-bold text-gold">{r.scoreA}</span>
                    <span className="mx-1 text-white/40">×</span>
                    <span className="font-bold text-gold">{r.scoreB}</span> <bdi>{r.teamB}</bdi>
                  </td>
                  <td className="px-4 py-3">{COMPETITION_STATUS_LABELS[r.status] ?? r.status}</td>
                  <td className="px-4 py-3 text-white/60">{new Date(r.date).toLocaleDateString("ar-IQ")}</td>
                  <td className="px-4 py-3">
                    <button type="button" className="btn btn-danger px-3 py-1 text-xs" disabled={pending} onClick={() => remove([r.id], `«${r.name}»`)}>
                      حذف
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="glass p-5 text-white/60">{list.length ? "ما اكو مسابقات تطابق هذا البحث." : "ما اكو مسابقات بعد بأي مدرسة."}</p>
      )}
    </section>
  );
}
