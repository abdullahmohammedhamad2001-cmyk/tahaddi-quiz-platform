import { fieldErrors, readImageFile, schoolSchema } from "@/lib/validation";
import type { ActionState, School } from "@/lib/types";
import { navigate } from "../../router";
import { getState, newId, pause, readAsDataUrl, row, setState } from "../../store";

async function storeLogo(file: File | null) {
  if (!file) return null;
  const id = newId();
  const url = await readAsDataUrl(file);
  setState((s) => ({ files: { ...s.files, [id]: url } }));
  return id;
}

export async function createSchool(_: ActionState, formData: FormData): Promise<ActionState> {
  if (getState().school) return { error: "لديك مدرسة مسجّلة من قبل" };
  const parsed = schoolSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const logo = readImageFile(formData.get("logo"));
  if (logo.error) return { fieldErrors: { logo: [logo.error] } };
  await pause();
  const logoFileId = await storeLogo(logo.file);
  const s = getState();
  const school: School = row({ ...parsed.data, logoFileId, teamId: "team-" + newId(), createdBy: s.user.id });
  setState(() => ({
    school,
    members: [{ membershipId: newId(), userId: s.user.id, name: s.user.name, email: s.user.email, roles: ["owner", "admin"], confirmed: true }],
  }));
  navigate("/dashboard/grades");
  return {};
}

export async function updateSchool(_: ActionState, formData: FormData): Promise<ActionState> {
  const current = getState().school;
  if (!current) return { error: "لا توجد مدرسة" };
  const parsed = schoolSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const logo = readImageFile(formData.get("logo"));
  if (logo.error) return { fieldErrors: { logo: [logo.error] } };
  await pause();
  const logoFileId = logo.file ? await storeLogo(logo.file) : current.logoFileId;
  setState(() => ({ school: { ...current, ...parsed.data, logoFileId, $updatedAt: new Date().toISOString() } }));
  return { ok: true, message: "تم حفظ بيانات المدرسة" };
}
