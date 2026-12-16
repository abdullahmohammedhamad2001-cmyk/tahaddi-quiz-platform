import { MAX_IMPORT_ROWS } from "@/lib/constants";
import { canEditQuestion, importRowToQuestion, pickBank, questionFromForm, questionKey, questionSchema, type ImportRow } from "@/lib/questions";
import { fieldErrors, readImageFile } from "@/lib/validation";
import type { ActionState, ImportReport, Question } from "@/lib/types";
import { demoQuestions, demoSubjects } from "../../phase2-data";
import { getState, newId, pause, readAsDataUrl, row, setState } from "../../store";

function who() {
  const s = getState();
  return { schoolId: s.school?.$id ?? null, isTeacher: true, isSuperAdmin: s.user.isSuperAdmin };
}

async function storeImage(file: File) {
  const id = newId();
  const url = await readAsDataUrl(file);
  setState((s) => ({ files: { ...s.files, [id]: url } }));
  return id;
}

export async function createQuestion(_: ActionState, formData: FormData): Promise<ActionState> {
  const w = who();
  const bank = pickBank(formData.get("bank"), w);
  if (!bank) return { error: "إضافة الأسئلة للمعلمين ومدير المدرسة فقط" };
  const parsed = questionSchema(demoSubjects()).safeParse(questionFromForm(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const media = readImageFile(formData.get("media"));
  if (media.error) return { fieldErrors: { media: [media.error] } };
  await pause();
  const mediaFileId = media.file ? await storeImage(media.file) : null;
  const q: Question = row({ ...parsed.data, mediaFileId, schoolId: bank === "school" ? w.schoolId : null });
  setState((s) => ({ questions: [q, ...demoQuestions(s)] }));
  return { ok: true, message: bank === "global" ? "أُضيف السؤال إلى البنك العام" : "أُضيف السؤال إلى بنك المدرسة" };
}

export async function updateQuestion(_: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("questionId") || "");
  const question = demoQuestions().find((q) => q.$id === id);
  if (!question) return { error: "السؤال غير موجود" };
  if (!canEditQuestion(question, who())) return { error: "ليست لديك صلاحية على هذا السؤال" };
  const parsed = questionSchema(demoSubjects()).safeParse(questionFromForm(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const media = readImageFile(formData.get("media"));
  if (media.error) return { fieldErrors: { media: [media.error] } };
  await pause();
  let mediaFileId = question.mediaFileId;
  if (media.file) mediaFileId = await storeImage(media.file);
  else if (formData.get("removeMedia") === "on") mediaFileId = null;
  const updated = { ...question, ...parsed.data, mediaFileId, $updatedAt: new Date().toISOString() };
  setState((s) => ({ questions: demoQuestions(s).map((q) => (q.$id === id ? updated : q)) }));
  return { ok: true, message: "تم حفظ التعديل" };
}

export async function deleteQuestion(id: string): Promise<ActionState> {
  const question = demoQuestions().find((q) => q.$id === id);
  if (!question) return { error: "السؤال غير موجود" };
  if (!canEditQuestion(question, who())) return { error: "ليست لديك صلاحية على هذا السؤال" };
  await pause();
  setState((s) => ({ questions: demoQuestions(s).filter((q) => q.$id !== id) }));
  return { ok: true, message: "تم حذف السؤال" };
}

export async function importQuestions(payload: { bank?: "school" | "global"; rows: ImportRow[] }): Promise<ImportReport> {
  const report: ImportReport = { imported: 0, duplicates: [], errors: [] };
  if (payload.rows.length > MAX_IMPORT_ROWS) return { ...report, error: `الملف أكبر من المسموح (${MAX_IMPORT_ROWS} سؤال كحد أعلى)` };
  const w = who();
  const bank = pickBank(payload.bank, w);
  if (!bank) return { ...report, error: "استيراد الأسئلة للمعلمين ومدير المدرسة فقط" };
  const schoolId = bank === "school" ? w.schoolId : null;
  const seen = new Set(demoQuestions().filter((q) => q.schoolId === schoolId).map((q) => questionKey(q.text)));
  const added: Question[] = [];
  for (const r of payload.rows) {
    const res = importRowToQuestion(r, demoSubjects());
    if (!res.ok) {
      report.errors.push({ row: r.row, messages: res.messages });
      continue;
    }
    const key = questionKey(res.data.text);
    if (seen.has(key)) {
      report.duplicates.push(r.row);
      continue;
    }
    seen.add(key);
    added.push(row({ ...res.data, mediaFileId: null, schoolId }));
  }
  await pause(800);
  setState((s) => ({ questions: [...added.reverse(), ...demoQuestions(s)] }));
  return { ...report, imported: added.length, ok: true };
}
