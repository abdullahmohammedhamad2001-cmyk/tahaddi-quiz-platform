import type { Metadata } from "next";
import { connection } from "next/server";
import { googleLoginEnabled } from "@/lib/origin";
import { RegisterForm } from "./register-form";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "سجّل مدرستك",
  description: "أنشئ حساباً مجانياً لمدرستك على منصة تحدي، وأضف الصفوف والشعب والمعلمين، وابدأ أول مسابقة بين الشعب.",
  path: "/register",
});

export default async function RegisterPage() {
  await connection(); // read GOOGLE_LOGIN at request time, not build time
  return <RegisterForm google={googleLoginEnabled()} />;
}
