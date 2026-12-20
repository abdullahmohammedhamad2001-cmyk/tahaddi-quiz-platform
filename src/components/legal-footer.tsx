import Link from "next/link";
import { SITE } from "@/lib/site";

/** The copyright line with links to the legal pages, shown at the bottom of every page. */
export function LegalFooter({ className = "" }: { className?: string }) {
  return (
    <div className={`print:hidden flex flex-col items-center gap-2 py-4 text-center text-xs text-white/45 ${className}`}>
      <p>© {SITE.name}. جميع الحقوق محفوظة.</p>
      <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <Link href="/copyright" className="hover:text-gold">
          الحقوق والملكية الفكرية
        </Link>
        <span aria-hidden className="text-white/20">|</span>
        <Link href="/privacy" className="hover:text-gold">
          سياسة الخصوصية
        </Link>
      </nav>
    </div>
  );
}
