import { PageHeader } from "@/components/ui";
import type { CurrentUser, School } from "@/lib/types";

/** What a school's members see while the platform owner hasn't approved it yet (or refused it). */
export function PendingView({ user, school }: { user: CurrentUser; school: School }) {
  const rejected = school.status === "rejected";
  return (
    <div className="rise">
      <PageHeader title={`أهلاً ${user.name || ""}`.trim()} subtitle={school.name} />
      <div className="glass mx-auto max-w-xl p-8 text-center">
        <div className="mb-4 text-6xl" aria-hidden>
          {rejected ? "⛔" : "⏳"}
        </div>
        {rejected ? (
          <>
            <h2 className="mb-3 text-2xl font-bold text-red-300">ما تمت الموافقة على طلب مدرستك</h2>
            <p className="leading-relaxed text-white/75">
              راجعت إدارة المنصة طلب «{school.name}» وما وافقت عليه. إذا تعتقد أكو خطأ، تواصل ويانا من نموذج «اطلب عرض تجريبي» في الصفحة الرئيسية.
            </p>
          </>
        ) : (
          <>
            <h2 className="mb-3 text-2xl font-bold text-gold">طلبك قيد المراجعة</h2>
            <p className="leading-relaxed text-white/75">
              استلمنا بيانات «{school.name}»، وإدارة المنصة تراجعها هسه. بعد الموافقة تكدر تضيف الصفوف والشعب والمعلمين والمدرسين وتبدأ المسابقات.
            </p>
            <p className="mt-4 text-sm text-white/55">راح يوصلك بريد أول ما تتم الموافقة. تكدر تحدّث هاي الصفحة بأي وقت.</p>
          </>
        )}
      </div>
    </div>
  );
}
