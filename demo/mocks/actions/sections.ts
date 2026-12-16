import { fieldErrors, readImageFile, sectionSchema, sectionUpdateSchema } from "@/lib/validation";
import type { ActionState, Section } from "@/lib/types";
import { getState, newId, pause, readAsDataUrl, row, setState } from "../../store";

const patch = (id: string, data: Partial<Section>) =>
  setState((s) => ({ sections: s.sections.map((x) => (x.$id === id ? { ...x, ...data } : x)) }));

export async function createSection(_: ActionState, formData: FormData): Promise<ActionState> {
  const { school, grades, sections } = getState();
  if (!school) return { error: "سجّل المدرسة أولاً" };
  const parsed = sectionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const grade = grades.find((g) => g.$id === parsed.data.gradeId);
  if (!grade) return { error: "هذا الصف لا يتبع مدرستك" };
  if (sections.some((s) => s.gradeId === grade.$id && s.letter === parsed.data.letter)) {
    return { error: "تعذر إضافة الشعبة (الحرف مستخدم في هذا الصف)" };
  }
  await pause(700);
  const section: Section = row({
    schoolId: school.$id,
    gradeId: grade.$id,
    letter: parsed.data.letter,
    color: parsed.data.color,
    displayName: parsed.data.displayName || `${grade.name} - شعبة ${parsed.data.letter}`,
    logoFileId: null,
    logoSource: "generated",
  });
  setState((s) => ({ sections: [...s.sections, section] }));
  return { ok: true, message: "أُضيفت الشعبة وتم توليد شعارها" };
}

export async function updateSection(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = sectionUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  await pause();
  patch(parsed.data.sectionId, { color: parsed.data.color, displayName: parsed.data.displayName });
  return { ok: true, message: "تم الحفظ. اضغط إعادة التوليد إذا غيّرت اللون." };
}

export async function regenerateSectionLogo(sectionId: string): Promise<ActionState> {
  await pause(700);
  patch(sectionId, { logoFileId: null, logoSource: "generated" });
  return { ok: true, message: "تم توليد الشعار" };
}

export async function replaceSectionLogo(_: ActionState, formData: FormData): Promise<ActionState> {
  const sectionId = String(formData.get("sectionId") || "");
  const logo = readImageFile(formData.get("logo"));
  if (logo.error) return { error: logo.error };
  if (!logo.file) return { error: "اختر صورة الشعار" };
  const id = newId();
  const url = await readAsDataUrl(logo.file);
  setState((s) => ({ files: { ...s.files, [id]: url } }));
  patch(sectionId, { logoFileId: id, logoSource: "manual" });
  return { ok: true, message: "تم استبدال الشعار" };
}

export async function deleteSection(sectionId: string): Promise<ActionState> {
  await pause();
  setState((s) => ({ sections: s.sections.filter((x) => x.$id !== sectionId) }));
  return { ok: true, message: "تم حذف الشعبة" };
}
