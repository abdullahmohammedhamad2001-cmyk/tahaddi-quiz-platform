import { removeMember } from "@/app/actions/teachers";
import { ActionButton } from "@/components/action-button";
import { PageHeader } from "@/components/ui";
import { displayContact } from "@/lib/identity";
import type { Member } from "@/lib/types";
import { TeacherForm } from "./teacher-form";

function roleLabel(roles: string[]) {
  if (roles.includes("owner")) return "مالك المدرسة";
  if (roles.includes("admin")) return "مدير مدرسة";
  return "معلم";
}

export function TeachersView({ members, currentUserId }: { members: Member[]; currentUserId: string }) {
  return (
    <div className="rise">
      <PageHeader title="المعلمون" subtitle="أضف المعلم بكلمة مرور أولية وسلّمها له. يقدر يدخل فوراً ويغيّرها لاحقاً." />
      <TeacherForm />
      <div className="glass mt-6 overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-white/5 text-sm text-white/60">
            <tr>
              <th className="px-4 py-3 font-semibold">الاسم</th>
              <th className="px-4 py-3 font-semibold">البريد أو الهاتف</th>
              <th className="px-4 py-3 font-semibold">الصلاحية</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.membershipId} className="border-t border-white/10">
                <td className="px-4 py-3 font-semibold">{m.name || "—"}</td>
                <td className="px-4 py-3 text-white/70" dir="ltr">{displayContact(m.email)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${m.roles.includes("teacher") ? "bg-white/10" : "bg-gold/20 text-gold"}`}>
                    {roleLabel(m.roles)}
                  </span>
                </td>
                <td className="px-4 py-3 text-left">
                  {m.userId !== currentUserId && !m.roles.includes("owner") && (
                    <ActionButton action={removeMember} arg={m.membershipId} className="btn btn-danger text-xs" confirmText={`حذف ${m.name || displayContact(m.email)} من المدرسة؟`}>
                      حذف
                    </ActionButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
