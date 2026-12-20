import Image from "next/image";
import Link from "next/link";
import { LegalFooter } from "@/components/legal-footer";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <Image src="/assets/img/display-bg.jpg" alt="" fill priority className="object-cover opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-b from-navy/40 via-navy/60 to-navy" />
      <div className="relative w-full max-w-md rise">
        <Link href="/" className="mx-auto mb-6 flex w-fit flex-col items-center gap-2">
          <Image src="/assets/img/logo.png" alt="تحدي" width={96} height={96} className="rounded-3xl shadow-2xl shadow-gold/20" />
        </Link>
        {children}
        <LegalFooter className="mt-6" />
      </div>
    </main>
  );
}
