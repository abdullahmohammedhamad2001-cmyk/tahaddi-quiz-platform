import { fieldErrors, gradeSchema } from "@/lib/validation";
import type { ActionState, Grade } from "@/lib/types";
import { getState, pause, row, setState } from "../../store";

export async function createGrade(_: ActionState, formData: FormData): Promise<ActionState> {
  const { school, grades } = getState();
  if (!school) return { error: "سجّل المدرسة أولاً" };
  const parsed = gradeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  if (grades.some((g) => g.name === parsed.data.name)) return { error: "هذا الصف موجود من قبل" };
  await pause();
  const grade: Grade = row({ ...parsed.data, schoolId: school.$id });
  setState((s) => ({ grades: [...s.grades, grade].sort((a, b) => a.level - b.level) }));
  return { ok: true, message: `تمت إضافة ${parsed.data.name}` };
}

export async function deleteGrade(gradeId: string): Promise<ActionState> {
  await pause();
  if (getState().sections.some((s) => s.gradeId === gradeId)) return { error: "احذف شعب هذا الصف أولاً" };
  setState((s) => ({ grades: s.grades.filter((g) => g.$id !== gradeId) }));
  return { ok: true, message: "تم حذف الصف" };
}
