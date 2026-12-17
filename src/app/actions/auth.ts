"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppwriteException, ID, OAuthProvider, Query } from "node-appwrite";
import {
  createAdminClient,
  createClientForSecret,
  createSessionClient,
  SESSION_COOKIE,
  setSessionCookie,
} from "@/lib/appwrite/server";
import { arabicError } from "@/lib/errors";
import { phoneEmail, type Identifier } from "@/lib/identity";
import { checkEmailCode, EmailCodeError, sendEmailCode } from "@/lib/email-code";
import { sendWelcome } from "@/lib/notify";
import { googleLoginEnabled, requestOrigin } from "@/lib/origin";
import { emailCodeSchema, fieldErrors, loginSchema, registerSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

async function startSession(email: string, password: string): Promise<string> {
  const { account } = await createAdminClient();
  const session = await account.createEmailPasswordSession({ email, password });
  await setSessionCookie(session.secret, session.expire);
  return session.secret;
}

/** The email Appwrite signs this identifier in with. */
async function signInEmail(id: Identifier): Promise<string> {
  if (id.kind === "email") return id.email;
  const { users } = await createAdminClient();
  const { users: found } = await users.list({ queries: [Query.equal("phone", id.phone), Query.limit(1)] });
  return found[0]?.email || phoneEmail(id.phone);
}

export async function login(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  try {
    await startSession(await signInEmail(parsed.data.identifier), parsed.data.password);
  } catch (e) {
    return { error: arabicError(e) };
  }
  redirect("/dashboard");
}

export async function register(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { name, email, phone, password } = parsed.data;
  try {
    // The server SDK is the one that can set both email and phone on a new account.
    const { users } = await createAdminClient();
    const user = await users.create({ userId: ID.unique(), email, phone, password, name });
    const secret = await startSession(email, password);
    // A 6-digit code goes to the email (from the platform's own domain when the
    // email provider is set up); the dashboard waits until it is entered.
    await sendCode(user.$id, secret).catch(() => undefined); // the code page offers "send again"
  } catch (e) {
    return { error: arabicError(e) };
  }
  redirect("/verify-email");
}

/** Our own code through Resend when possible, otherwise Appwrite's code email. */
async function sendCode(userId: string, secret?: string): Promise<void> {
  if (await sendEmailCode(userId)) return;
  const account = secret ? createClientForSecret(secret).account : (await createSessionClient())?.account;
  await account?.createEmailVerificationOTP();
}

/** Confirms the email with the 6-digit code, then sends the welcome email once. */
export async function verifyEmail(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = emailCodeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const session = await createSessionClient();
  if (!session) redirect("/login");
  try {
    const me = await session.account.get();
    if ((await checkEmailCode(me.$id, parsed.data.code)) === "none") {
      await session.account.updateEmailVerificationOTP({ userId: me.$id, secret: parsed.data.code });
    }
    await sendWelcome(me.$id, await requestOrigin());
  } catch (e) {
    if (e instanceof EmailCodeError) return { error: e.message };
    return { error: arabicError(e) };
  }
  redirect("/dashboard");
}

export async function resendEmailCode(): Promise<ActionState> {
  const session = await createSessionClient();
  if (!session) redirect("/login");
  const me = await session.account.get();
  if (me.emailVerification) redirect("/dashboard");
  try {
    await sendCode(me.$id);
  } catch (e) {
    if (e instanceof EmailCodeError) return { error: e.message };
    if (e instanceof AppwriteException && e.type === "user_email_already_verified") redirect("/dashboard");
    return { error: arabicError(e) };
  }
  return { ok: true, message: "أرسلنا كوداً جديداً إلى بريدك" };
}

/** Sends the browser to Google; Appwrite brings it back to /oauth with a one-time secret. */
export async function signInWithGoogle(): Promise<ActionState> {
  if (!googleLoginEnabled()) return { error: "الدخول بحساب Google غير مفعّل بعد" };
  let url: string;
  try {
    const origin = await requestOrigin();
    const { account } = await createAdminClient();
    url = await account.createOAuth2Token({
      provider: OAuthProvider.Google,
      success: `${origin}/oauth`,
      failure: `${origin}/login?google=failed`,
    });
  } catch (e) {
    return { error: arabicError(e) };
  }
  redirect(url);
}

export async function logout() {
  const session = await createSessionClient();
  try {
    await session?.account.deleteSession({ sessionId: "current" });
  } catch {
    // the session may already be gone; the cookie is cleared below anyway
  }
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
