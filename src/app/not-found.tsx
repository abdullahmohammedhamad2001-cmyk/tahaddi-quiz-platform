import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "الصفحة غير موجودة" };

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden bg-navy px-4 text-center">
      <Image src="/assets/img/display-bg.jpg" alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-60" />
      <Image src="/assets/img/logo.png" alt="شعار منصة تحدي" width={96} height={96} className="rounded-3xl shadow-2xl shadow-gold/20" />
      <p className="font-display text-8xl leading-none gold-text">404</p>
      <h1 className="font-display text-3xl text-white md:text-4xl">هذه الصفحة غير موجودة</h1>
      <p className="max-w-md text-white/70">ربما تغيّر الرابط أو كُتب بشكل خاطئ. ارجع للصفحة الرئيسية وكمّل التحدي من هناك.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-gold px-8 py-3">
          الصفحة الرئيسية
        </Link>
        <Link href="/dashboard" className="btn btn-ghost px-8 py-3">
          لوحة المدرسة
        </Link>
      </div>
    </main>
  );
}
