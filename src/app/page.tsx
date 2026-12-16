import Image from "next/image";
import Link from "next/link";

// Temporary home page. The full landing page comes in phase 5.
export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
      <Image src="/assets/img/display-bg.jpg" alt="" fill priority className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-navy/40 to-navy" />
      <div className="relative flex flex-col items-center gap-5 rise">
        <Image src="/assets/img/logo.png" alt="تحدي" width={160} height={160} className="rounded-[2rem] shadow-2xl shadow-gold/30" />
        <h1 className="font-display text-6xl gold-text md:text-7xl">منصة تحدي</h1>
        <p className="max-w-xl text-lg text-white/75">
          مسابقات مباشرة بين الشعب على شاشة العرض، يديرها المعلم من حاسوبه، مع ترتيب ونقاط وإحصائيات لكل شعبة.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/login" className="btn btn-gold light-sweep px-8 py-3 text-lg">
            دخول المدرسة
          </Link>
          <Link href="/register" className="btn btn-ghost px-8 py-3 text-lg">
            سجّل مدرستك
          </Link>
        </div>
      </div>
    </main>
  );
}
