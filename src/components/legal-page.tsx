import Image from "next/image";
import Link from "next/link";
import { LegalFooter } from "@/components/legal-footer";
import { SITE } from "@/lib/site";

/** Shared layout for the copyright and privacy pages. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-white/10 bg-black/20">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/assets/img/logo.png" alt="" width={40} height={40} className="rounded-xl" />
            <span className="font-display text-2xl gold-text">{SITE.name}</span>
          </Link>
          <Link href="/" className="btn btn-ghost text-sm">
            الصفحة الرئيسية
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <h1 className="font-display text-4xl gold-text md:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-white/50">آخر تحديث: {updated}</p>
        <article className="legal glass mt-8 p-6 leading-loose text-white/80 sm:p-10">{children}</article>
      </main>
      <footer className="border-t border-white/10 bg-black/20">
        <LegalFooter />
      </footer>
    </div>
  );
}
