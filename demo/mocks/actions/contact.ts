import { demoRequestSchema, fieldErrors } from "@/lib/validation";
import type { ActionState, DemoRequest } from "@/lib/types";
import { pause, row, setState } from "../../store";

export async function requestDemo(_: ActionState, formData: FormData): Promise<ActionState> {
  if (String(formData.get("website") ?? "").trim()) return { ok: true, message: "وصل طلبك، سنتواصل معك قريباً." };
  const parsed = demoRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  await pause();
  const d = parsed.data;
  const req: DemoRequest = row({ name: d.name, schoolName: d.schoolName, phone: d.phone, email: d.email || null, governorate: d.governorate || null, message: d.message || null, status: "new" });
  setState((s) => ({ demoRequests: [req, ...((s.demoRequests as DemoRequest[] | undefined) ?? [])] }));
  return { ok: true, message: "وصل طلبك، سنتواصل معك قريباً." };
}
