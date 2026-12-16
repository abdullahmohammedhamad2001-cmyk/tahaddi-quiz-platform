import { phoneEmail } from "@/lib/identity";
import { fieldErrors, teacherSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";
import { getState, newId, pause, setState } from "../../store";

export async function addTeacher(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = teacherSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { name, identifier, role } = parsed.data;
  const email = identifier.kind === "email" ? identifier.email : phoneEmail(identifier.phone);
  const who = identifier.kind === "email" ? identifier.email : identifier.phone;
  if (getState().members.some((m) => m.email === email)) return { error: "هذا المعلم مضاف من قبل" };
  await pause();
  setState((s) => ({ members: [...s.members, { membershipId: newId(), userId: newId(), name, email, roles: [role], confirmed: true }] }));
  return {
    ok: true,
    message: role === "admin" ? `تمت إضافة ${who} كمدير مدرسة` : `تمت إضافة ${who}. إذا كان الحساب جديداً فكلمة المرور هي التي كتبتها.`,
  };
}

export async function removeMember(membershipId: string): Promise<ActionState> {
  const m = getState().members.find((x) => x.membershipId === membershipId);
  if (!m) return { error: "غير موجود" };
  if (m.roles.includes("owner")) return { error: "لا يمكن حذف مالك المدرسة" };
  await pause();
  setState((s) => ({ members: s.members.filter((x) => x.membershipId !== membershipId) }));
  return { ok: true };
}
