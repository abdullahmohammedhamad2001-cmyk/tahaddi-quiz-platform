import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { VerifyEmailForm } from "./verify-email-form";

export const metadata: Metadata = { title: "تأكيد البريد", ...PRIVATE_PAGE };

export default async function VerifyEmailPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.needsEmailCode) redirect("/dashboard");
  return <VerifyEmailForm email={user.email} />;
}
