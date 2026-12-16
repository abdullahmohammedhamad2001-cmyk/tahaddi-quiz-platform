import { PageHeader } from "@/components/ui";
import type { School, Subject } from "@/lib/types";
import { SubjectsManager } from "./subjects-manager";

export function AdminView({
  schools,
  counts,
  subjects,
}: {
  schools: School[];
  counts: { schools: number; grades: number; sections: number; questions: number };
  subjects: Subject[];
}) {
  return (
    <div className="rise">
      <PageHeader title="إدارة المنصة" subtitle="كل المدارس المسجّلة على تحدي." />
      <div className="grid gap-4 sm:grid-cols-4">
        {[{ n: counts.schools, l: "مدرسة" }, { n: counts.grades, l: "صف" }, { n: counts.sections, l: "شعبة" }, { n: counts.questions, l: "سؤال" }].map((s) => (
          <div key={s.l} className="glass p-5">
            <p className="font-display text-5xl text-gold">{s.n}</p>
            <p className="text-white/70">{s.l}</p>
          </div>
        ))}
      </div>
      <div className="glass mt-6 overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-white/5 text-sm text-white/60">
            <tr>
              <th className="px-4 py-3">المدرسة</th>
              <th className="px-4 py-3">المحافظة</th>
              <th className="px-4 py-3">المدير</th>
              <th className="px-4 py-3">الهاتف</th>
              <th className="px-4 py-3">التسجيل</th>
            </tr>
          </thead>
          <tbody>
            {schools.map((s) => (
              <tr key={s.$id} className="border-t border-white/10">
                <td className="px-4 py-3 font-semibold">{s.name}</td>
                <td className="px-4 py-3">{s.governorate} · {s.city}</td>
                <td className="px-4 py-3">{s.principal || "—"}</td>
                <td className="px-4 py-3" dir="ltr">{s.phone || "—"}</td>
                <td className="px-4 py-3 text-white/60">{new Date(s.$createdAt).toLocaleDateString("ar-IQ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SubjectsManager subjects={subjects.map((s) => ({ id: s.$id, name: s.name, level: s.level, stream: s.stream }))} />
    </div>
  );
}
