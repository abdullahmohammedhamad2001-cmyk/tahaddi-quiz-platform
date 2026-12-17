import { phoneEmail } from "@/lib/identity";
import { fieldErrors, loginSchema, registerSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";
import { navigate } from "../../router";
import { getState, pause, setState } from "../../store";

export async function login(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  await pause();
  setState(() => ({ loggedIn: true }));
  navigate("/dashboard");
  return {};
}

export async function register(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  await pause();
  // A fresh account starts without a school, so the onboarding form shows.
  const { name, identifier } = parsed.data;
  const email = identifier.kind === "email" ? identifier.email : phoneEmail(identifier.phone);
  setState((s) => ({
    loggedIn: true,
    user: { ...s.user, name, email },
    school: null,
    grades: [],
    sections: [],
    members: [],
  }));
  navigate("/dashboard");
  return {};
}

export async function logout() {
  await pause(150);
  setState(() => ({ loggedIn: false }));
  navigate("/login");
  void getState;
}

export async function verifyEmail(): Promise<ActionState> {
  await pause();
  navigate("/dashboard");
  return {};
}

export async function resendEmailCode(): Promise<ActionState> {
  await pause();
  return { ok: true, message: "أرسلنا كوداً جديداً إلى بريدك" };
}

export async function signInWithGoogle(): Promise<ActionState> {
  await pause();
  return { error: "الدخول بحساب Google يشتغل على المنصة الحقيقية فقط" };
}
