import { PageHeader } from "@/components/ui";
import type { DemoRequest, School, Subject } from "@/lib/types";
import { SubjectsManager } from "./subjects-manager";
import { DemoReply } from "./demo-reply";
import { SchoolReviewButtons } from "./school-review";
import { CompetitionsManager, type AdminCompetitionRow } from "./competitions-manager";
import { schoolApproved } from "@/lib/types";
import { StandingsTable } from "@/app/dashboard/leaderboard/leaderboard-view";
import type { Standing } from "@/lib/stats";

const STATUS_LABEL = { pending: "قيد المراجعة", rejected: "مرفوضة", approved: "مقبولة" } as const;

export function AdminView({
  schools,
  counts,
  subjects,
  platform,
  requests,
  competitions,
}: {
  schools: School[];
  counts: { schools: number; grades: number; sections: number; questions: number };
  subjects: Subject[];
  platform: (Standing & { schoolName: string })[];
  requests: DemoRequest[];
  competitions?: AdminCompetitionRow[];
}) {
  const waiting = schools.filter((s) => s.status === "pending");
  return (
    <div className="rise">
      <PageHeader title="إدارة المنصة" subtitle="كل المدارس المسجّلة على تحدي." />
      <section id="school-requests" className="mb-8">
        <h2 className="mb-3 text-xl font-bold">
          طلبات المدارس الجديدة {waiting.length > 0 && <span className="rounded-full bg-gold px-2.5 py-0.5 text-sm text-navy">{waiting.length}</span>}
        </h2>
        {waiting.length ? (
          <div className="glass overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-sm">
              <thead className="bg-white/5 text-xs text-white/60">
                <tr>
                  <th className="px-4 py-3">المدرسة</th>
                  <th className="px-4 py-3">المحافظة</th>
                  <th className="px-4 py-3">المدير</th>
                  <th className="px-4 py-3">الهاتف</th>
                  <th className="px-4 py-3">تاريخ الطلب</th>
                  <th className="px-4 py-3">القرار</th>
                </tr>
              </thead>
              <tbody>
                {waiting.map((s) => (
                  <tr key={s.$id} className="border-t border-white/10 align-middle">
                    <td className="px-4 py-3 font-semibold">{s.name}</td>
                    <td className="px-4 py-3">{s.governorate} · {s.city}</td>
                    <td className="px-4 py-3">{s.principal || "—"}</td>
                    <td className="px-4 py-3" dir="ltr">{s.phone || "—"}</td>
                    <td className="px-4 py-3 text-white/60">{new Date(s.$createdAt).toLocaleDateString("ar-IQ")}</td>
                    <td className="px-4 py-3">
                      <SchoolReviewButtons school={s} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="glass p-5 text-white/60">ماكو طلبات تنتظر. أي مدرسة جديدة تسجّل تظهر هنا حتى توافق عليها.</p>
        )}
      </section>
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
              <th className="px-4 py-3">الحالة</th>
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
                <td className="px-4 py-3">
                  {schoolApproved(s) ? (
                    <span className="text-emerald-300">{STATUS_LABEL.approved}</span>
                  ) : s.status === "rejected" ? (
                    <div className="flex flex-col gap-1">
                      <span className="text-red-300">{STATUS_LABEL.rejected}</span>
                      <SchoolReviewButtons school={s} />
                    </div>
                  ) : (
                    <span className="text-gold">{STATUS_LABEL.pending}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="mt-8">
        <h2 className="mb-3 text-xl font-bold">أفضل الشعب على مستوى المنصة</h2>
        {platform.length ? (
          <StandingsTable rows={platform} showSchool />
        ) : (
          <p className="glass p-5 text-white/60">لا توجد مسابقات منتهية بعد في أي مدرسة.</p>
        )}
      </section>
      {competitions && <CompetitionsManager rows={competitions} schools={schools.map((s) => ({ id: s.$id, name: s.name }))} />}
      <section className="mt-8">
        <h2 className="mb-3 text-xl font-bold">طلبات العرض التجريبي</h2>
        {requests.length ? (
          <div className="glass overflow-x-auto">
            <table className="w-full min-w-[820px] text-right text-sm">
              <thead className="bg-white/5 text-xs text-white/60">
                <tr>
                  <th className="px-4 py-3">الاسم</th>
                  <th className="px-4 py-3">المدرسة</th>
                  <th className="px-4 py-3">الهاتف</th>
                  <th className="px-4 py-3">المحافظة</th>
                  <th className="px-4 py-3">الرسالة</th>
                  <th className="px-4 py-3">التاريخ</th>
                  <th className="px-4 py-3">الرد</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.$id} className="border-t border-white/10 align-top">
                    <td className="px-4 py-3 font-semibold">{r.name}</td>
                    <td className="px-4 py-3">{r.schoolName}</td>
                    <td className="px-4 py-3" dir="ltr">
                      {r.phone}
                      {r.email && <span className="block text-xs text-white/55">{r.email}</span>}
                    </td>
                    <td className="px-4 py-3">{r.governorate || "—"}</td>
                    <td className="max-w-xs px-4 py-3 text-white/75">{r.message || "—"}</td>
                    <td className="px-4 py-3 text-white/60">{new Date(r.$createdAt).toLocaleDateString("ar-IQ")}</td>
                    <td className="px-4 py-3">
                      <DemoReply request={r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="glass p-5 text-white/60">لا توجد طلبات بعد. تصل هنا من نموذج «اطلب عرض تجريبي» في الصفحة الرئيسية.</p>
        )}
      </section>
      <SubjectsManager subjects={subjects.map((s) => ({ id: s.$id, name: s.name, level: s.level, stream: s.stream }))} />
    </div>
  );
}
