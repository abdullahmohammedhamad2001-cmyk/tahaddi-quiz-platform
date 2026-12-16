import { fieldErrors, subjectSchema } from "@/lib/validation";
import type { ActionState, Subject } from "@/lib/types";
import { demoQuestions, demoSubjects } from "../../phase2-data";
import { pause, row, setState } from "../../store";

export async function createSubject(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = subjectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { name, level, stream } = parsed.data;
  if (demoSubjects().some((s) => s.name === name && s.level === level && s.stream === stream)) return { error: "هذه المادة موجودة لهذا الصف والفرع" };
  await pause();
  const subject: Subject = row(parsed.data);
  setState((s) => ({ subjects: [...demoSubjects(s), subject] }));
  return { ok: true, message: "أُضيفت المادة" };
}

export async function deleteSubject(subjectId: string): Promise<ActionState> {
  const used = demoQuestions().filter((q) => q.subjectId === subjectId).length;
  if (used > 0) return { error: `المادة مستخدمة في ${used} سؤال، احذفها أو انقلها أولاً` };
  await pause();
  setState((s) => ({ subjects: demoSubjects(s).filter((x) => x.$id !== subjectId) }));
  return { ok: true, message: "حُذفت المادة" };
}
