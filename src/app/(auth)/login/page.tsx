import type { Metadata } from "next";
import { googleLoginEnabled } from "@/lib/origin";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { google } = await searchParams;
  return <LoginForm google={googleLoginEnabled()} googleFailed={google === "failed"} />;
}
