"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ID, Query } from "node-appwrite";
import { createAdminClient, createSessionClient, SESSION_COOKIE } from "@/lib/appwrite/server";
import { arabicError } from "@/lib/errors";
import { phoneEmail, type Identifier } from "@/lib/identity";
import { fieldErrors, loginSchema, registerSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

async function startSession(email: string, password: string) {
  const { account } = await createAdminClient();
  const session = await account.createEmailPasswordSession({ email, password });
  (await cookies()).set(SESSION_COOKIE, session.secret, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(session.expire),
  });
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
  const { name, identifier, password } = parsed.data;
  try {
    let email: string;
    if (identifier.kind === "email") {
      email = identifier.email;
      const { account } = await createAdminClient();
      await account.create({ userId: ID.unique(), email, password, name });
    } else {
      // Phone accounts get a stand-in email so they can sign in with a password.
      email = phoneEmail(identifier.phone);
      const { users } = await createAdminClient();
      await users.create({ userId: ID.unique(), email, phone: identifier.phone, password, name });
    }
    await startSession(email, password);
  } catch (e) {
    return { error: arabicError(e) };
  }
  redirect("/dashboard");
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
