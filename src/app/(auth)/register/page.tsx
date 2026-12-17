import type { Metadata } from "next";
import { connection } from "next/server";
import { googleLoginEnabled } from "@/lib/origin";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "إنشاء حساب" };

export default async function RegisterPage() {
  await connection(); // read GOOGLE_LOGIN at request time, not build time
  return <RegisterForm google={googleLoginEnabled()} />;
}
