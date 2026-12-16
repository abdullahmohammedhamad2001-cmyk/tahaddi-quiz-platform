"use client";

import Link from "next/link";
import Papa from "papaparse";
import { useMemo, useState, useTransition } from "react";
import { importQuestions } from "@/app/actions/questions";
import { PageHeader, Spinner } from "@/components/ui";
import { MAX_IMPORT_ROWS } from "@/lib/constants";
import {
  IMPORT_FIELDS,
  IMPORT_HEADERS,
  importReportCsv,
  importRowToQuestion,
  questionKey,
  sheetToRows,
  templateCsv,
  type ImportRow,
} from "@/lib/questions";
import type { ImportReport, Subject } from "@/lib/types";
import type { Who } from "../question-card";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function readFile(file: File): Promise<unknown[][]> {
  if (/\.csv$/i.test(file.name) || file.type === "text/csv") {
    const text = await file.text();
    return Papa.parse<string[]>(text.replace(/^﻿/, ""), { skipEmptyLines: "greedy" }).data;
  }
  const { readSheet } = await import("read-excel-file/browser");
  return (await readSheet(file)) as unknown[][];
}

type Preview = { name: string; rows: ImportRow[]; bad: { row: number; messages: string[] }[]; repeated: number[]; ok: number };

export function ImportView({ subjects, who }: { subjects: Subject[]; who: Who }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [saving, start] = useTransition();
  const canSchool = Boolean(who.schoolId && who.isTeacher);
  const [bank, setBank] = useState<"school" | "global">(canSchool ? "school" : "global");

  const onFile = async (file: File | undefined) => {
    setPreview(null);
    setReport(null);
    setProblem(null);
    if (!file) return;
    if (!/\.(xlsx|csv)$/i.test(file.name)) return setProblem("الملف لازم يكون Excel بصيغة ‎.xlsx أو CSV");
    if (file.size > MAX_FILE_BYTES) return setProblem("حجم الملف أكبر من 5 ميغابايت");
    setReading(true);
    try {
      const sheet = await readFile(file);
      const { rows, missing, error } = sheetToRows(sheet);
      if (error) return setProblem(error);
      if (missing.length) return setProblem(`أعمدة ناقصة في الملف: ${missing.map((f) => IMPORT_HEADERS[f]).join("، ")}. نزّل القالب وانسخ أسئلتك عليه.`);
      if (rows.length === 0) return setProblem("ما لقيت أسئلة تحت صف العناوين");
      if (rows.length > MAX_IMPORT_ROWS) return setProblem(`الملف فيه ${rows.length} سؤال، والحد ${MAX_IMPORT_ROWS} بالمرة الواحدة. قسّمه على أكثر من ملف.`);
      const bad: Preview["bad"] = [];
      const repeated: number[] = [];
      const seen = new Set<string>();
      let ok = 0;
      for (const r of rows) {
        const res = importRowToQuestion(r, subjects);
        if (!res.ok) bad.push({ row: r.row, messages: res.messages });
        else if (seen.has(questionKey(res.data.text))) repeated.push(r.row);
        else {
          seen.add(questionKey(res.data.text));
          ok++;
        }
      }
      setPreview({ name: file.name, rows, bad, repeated, ok });
    } catch {
      setProblem("تعذرت قراءة الملف. تأكد أنه ملف Excel أو CSV سليم.");
    } finally {
      setReading(false);
    }
  };

  const save = () =>
    preview &&
    start(async () => {
      setReport(await importQuestions({ bank, rows: preview.rows }));
      setPreview(null);
    });

  const reportCsv = useMemo(() => (report && (report.errors.length || report.duplicates.length) ? importReportCsv(report) : null), [report]);

  return (
    <div className="rise">
      <PageHeader title="استيراد الأسئلة" subtitle="ارفع ملف Excel أو CSV فيه أسئلة كثيرة. أفحص كل سطر قبل الحفظ، والأسطر الخاطئة تطلع بتقرير.">
        <Link href="/dashboard/questions" className="btn btn-ghost">رجوع للبنك</Link>
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="glass grid content-start gap-4 p-6">
          {who.isSuperAdmin && (
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-white/85">الأسئلة تُحفظ في</span>
              <select className="input" value={bank} onChange={(e) => setBank(e.target.value as "school" | "global")}>
                {canSchool && <option value="school">بنك مدرستي</option>}
                <option value="global">البنك العام (لكل المدارس)</option>
              </select>
            </label>
          )}
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-gold/40 bg-gold/5 px-6 py-10 text-center hover:bg-gold/10">
            <span className="text-4xl" aria-hidden>📄</span>
            <span className="font-display text-2xl text-gold">اختر ملف الأسئلة</span>
            <span className="text-sm text-white/60">‎.xlsx أو ‎.csv، حتى {MAX_IMPORT_ROWS} سؤال بالمرة</span>
            <input
              type="file"
              accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(e) => {
                void onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>

          {reading && <p className="flex items-center gap-2 text-white/70"><Spinner /> جارٍ قراءة الملف…</p>}
          {problem && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-200">{problem}</p>}

          {preview && (
            <div className="grid gap-3">
              <p className="font-display text-2xl">{preview.name}</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-emerald-500/15 p-3"><p className="font-display text-3xl text-emerald-200">{preview.ok}</p><p className="text-xs">جاهز للحفظ</p></div>
                <div className="rounded-xl bg-red-500/15 p-3"><p className="font-display text-3xl text-red-200">{preview.bad.length}</p><p className="text-xs">فيه أخطاء</p></div>
                <div className="rounded-xl bg-white/8 p-3"><p className="font-display text-3xl">{preview.repeated.length}</p><p className="text-xs">مكرر داخل الملف</p></div>
              </div>
              {preview.bad.length > 0 && (
                <div className="max-h-72 overflow-y-auto rounded-xl bg-black/20 p-3 text-sm">
                  {preview.bad.slice(0, 50).map((b) => (
                    <p key={b.row} className="border-b border-white/5 py-1.5"><span className="font-bold text-red-200">السطر {b.row}:</span> {b.messages.join("، ")}</p>
                  ))}
                  {preview.bad.length > 50 && <p className="pt-2 text-white/60">و{preview.bad.length - 50} أسطر أخرى، تطلع كلها بالتقرير بعد الحفظ.</p>}
                </div>
              )}
              <p className="text-sm text-white/60">الأسطر الخاطئة والمكررة ما تنحفظ. الأسئلة الموجودة من قبل بالبنك تتخطى أيضاً.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-gold" disabled={saving || preview.ok === 0} onClick={save} aria-busy={saving}>
                  {saving && <Spinner />}
                  {saving ? "جارٍ الحفظ…" : `حفظ ${preview.ok} سؤال`}
                </button>
                <button type="button" className="btn btn-ghost" disabled={saving} onClick={() => setPreview(null)}>إلغاء</button>
              </div>
            </div>
          )}

          {report && (
            <div className="grid gap-3" role="status">
              {report.error && <p className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-200">{report.error}</p>}
              <p className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 font-semibold text-emerald-100">
                انحفظ {report.imported} سؤال.
                {report.duplicates.length > 0 && ` تخطيت ${report.duplicates.length} مكرر.`}
                {report.errors.length > 0 && ` ${report.errors.length} سطر فيه أخطاء.`}
              </p>
              <div className="flex flex-wrap gap-2">
                {reportCsv && <button type="button" className="btn btn-ghost" onClick={() => download("تقرير-الاستيراد.csv", reportCsv)}>تنزيل تقرير الأخطاء</button>}
                <Link href="/dashboard/questions" className="btn btn-gold">عرض البنك</Link>
              </div>
            </div>
          )}
        </div>

        <aside className="glass grid content-start gap-3 p-5 text-sm">
          <p className="font-display text-xl text-gold">شكل الملف</p>
          <p className="text-white/70">الصف الأول عناوين الأعمدة، وكل سطر بعده سؤال. أسهل طريقة تنزّل القالب وتكتب عليه.</p>
          <button type="button" className="btn btn-gold" onClick={() => download("قالب-الأسئلة.csv", templateCsv())}>تنزيل القالب</button>
          <ul className="grid gap-1.5 text-white/75">
            {IMPORT_FIELDS.map((f) => <li key={f}>• <b>{IMPORT_HEADERS[f]}</b>{FIELD_NOTES[f] ? `: ${FIELD_NOTES[f]}` : ""}</li>)}
          </ul>
        </aside>
      </div>
    </div>
  );
}

const FIELD_NOTES: Partial<Record<(typeof IMPORT_FIELDS)[number], string>> = {
  type: "منهجي، عام، وزاري، أو تنافسي",
  subject: "للمنهجي والوزاري، بنفس اسم المادة بالمنصة",
  chapter: "إلزامي للمنهجي",
  category: "للعام: شعراء، تاريخ، علوم، جغرافيا، ثقافة عامة، دين، رياضة",
  level: "مثل: الخامس، السادس (أو رقم 1 إلى 6)",
  stream: "علمي، أدبي، أو عام للمتوسط",
  answer: "أ أو ب أو ج أو د (أو نص الخيار)",
  difficulty: "سهل، متوسط، صعب (اختياري)",
  timeLimit: "اختياري، الافتراضي 30",
  points: "اختياري، الافتراضي 10",
};
