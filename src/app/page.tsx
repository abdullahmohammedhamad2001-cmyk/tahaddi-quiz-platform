import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Champions } from "@/components/landing/champions";
import { ContactForm } from "@/components/landing/contact-form";
import { LegalFooter } from "@/components/legal-footer";
import { IntroVideo } from "@/components/landing/intro-video";
import { ScrollLink } from "@/components/landing/scroll-link";
import { SocialIcons } from "@/components/landing/social-icons";
import { getPublicChampions } from "@/lib/public-board";
import { SITE } from "@/lib/site";
import { turnstileSiteKey } from "@/lib/turnstile";
import { JsonLd } from "@/components/json-ld";
import { homeLd, pageMetadata, SEO_DESCRIPTION } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({ description: SEO_DESCRIPTION, path: "/" }),
  title: { absolute: "تحدي | منصة المسابقات المدرسية بين الشعب وبنك الأسئلة" },
};

// the leaderboard is read on every visit
export const dynamic = "force-dynamic";

const NAV = [
  { to: "champions", label: "الصدارة" },
  { to: "features", label: "المزايا" },
  { to: "how", label: "كيف تعمل" },
  { to: "video", label: "الفيديو" },
  { to: "pricing", label: "الأسعار" },
  { to: "contact", label: "تواصل معنا" },
];

const FEATURES = [
  {
    img: "/assets/img/features/feature-1.jpg",
    title: "كل شعبة بدرعها",
    alt: "دروع الشعب وشعاراتها على شاشة العرض في منصة تحدي",
    text: "سجّل الصفوف والشعب مرة واحدة، وكل شعبة تأخذ درعاً وشعاراً بألوانها يظهر على شاشة العرض.",
  },
  {
    img: "/assets/img/features/feature-2.jpg",
    title: "المعلم يدير والقاعة تشاهد",
    alt: "المعلم يدير المسابقة من حاسوبه والطلاب يشاهدون على البروجكتر",
    text: "شاشة المقدم على حاسوب المعلم، وشاشة العرض على البروجكتر. ضغطة واحدة تنقل المسابقة للخطوة التالية.",
  },
  {
    img: "/assets/img/features/feature-3.jpg",
    title: "مباشر ومتزامن",
    alt: "سؤال ومؤقت ونقاط مباشرة على شاشة عرض المسابقة",
    text: "الأسئلة والمؤقت والإجابات والنقاط تظهر على شاشة العرض لحظة بلحظة، مع وسائل مساعدة ومشاهد متحركة وأصوات.",
  },
  {
    img: "/assets/img/features/feature-4.jpg",
    title: "ترتيب وتقارير",
    alt: "ترتيب الشعب بالنقاط وتقرير المسابقة",
    text: "ترتيب الشعب بالنقاط والانتصارات ونسبة الفوز، وسجل لكل شعبة، وتقرير PDF بعد كل مسابقة.",
  },
];

const STEPS = [
  { n: "١", title: "سجّل مدرستك", text: "أنشئ حساب المدير، ثم أضف الصفوف والشعب والمعلمين والمدرسين." },
  { n: "٢", title: "جهّز الأسئلة", text: "اختر من بنك الأسئلة أو استورد أسئلتك من ملف Excel." },
  { n: "٣", title: "ابدأ التحدي", text: "اختر الشعبتين، شغّل شاشة العرض، وأدر المسابقة من حاسوبك." },
];

const PLANS: { name: string; text: string; points: string[]; price?: string; featured?: boolean }[] = [
  { name: "الفترة المجانية", text: "مسابقة كاملة لتجربة المنصة في مدرستك.", points: ["شعبتان", "بنك الأسئلة", "شاشة العرض"], price: "مجاناً" },
  { name: "مدرسة", text: "لكل صفوف المدرسة وشعبها طوال العام الدراسي.", points: ["شعب بلا حدود", "استيراد Excel", "التقارير والترتيب"], featured: true },
  { name: "مجموعة مدارس", text: "لعدة مدارس أو مديرية، مع ترتيب على مستوى الجميع.", points: ["عدة مدارس", "ترتيب موحّد", "دعم وتدريب"] },
];

export default async function Home() {
  const champions = await getPublicChampions();
  return (
    <div className="min-h-screen bg-navy">
      <JsonLd data={homeLd()} />
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy/85 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/assets/img/logo.png" alt="شعار منصة تحدي" width={40} height={40} className="rounded-xl" />
            <span className="font-display text-2xl gold-text">{SITE.name}</span>
          </Link>
          <ul className="mx-auto hidden items-center gap-5 text-sm text-white/75 lg:flex">
            {NAV.map((n) => (
              <li key={n.to}>
                <ScrollLink to={n.to} className="hover:text-gold">
                  {n.label}
                </ScrollLink>
              </li>
            ))}
          </ul>
          <div className="ms-auto flex items-center gap-2 lg:ms-0">
            <Link href="/login" className="btn btn-ghost px-4 py-2 text-sm">
              دخول
            </Link>
            <ScrollLink to="contact" className="btn btn-gold hidden px-4 py-2 text-sm sm:inline-flex">
              اطلب عرض تجريبي
            </ScrollLink>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative isolate flex min-h-[78vh] items-end overflow-hidden">
          <Image src="/assets/img/hero.jpg" alt="مسابقة بين شعبتين على مسرح المدرسة" fill priority sizes="100vw" className="-z-10 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/60 to-navy/10" />
          <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-40 rise">
            <p className="mb-3 inline-block rounded-full border border-gold/40 bg-navy/60 px-4 py-1 text-sm text-gold">{SITE.tagline}</p>
            <h1 className="max-w-3xl font-display text-5xl leading-tight gold-text md:text-7xl">مسابقات مدرسية على المسرح، تديرها بضغطة زر</h1>
            <p className="mt-4 max-w-2xl text-lg text-white/80">
              شعبة ضد شعبة، أسئلة على الشاشة الكبيرة، مؤقت ونقاط وتصفيق. المعلم يدير كل شيء من حاسوبه، والمنصة تحفظ الترتيب والنتائج.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ScrollLink to="contact" className="btn btn-gold light-sweep px-8 py-3 text-lg">
                اطلب عرض تجريبي
              </ScrollLink>
              <Link href="/register" className="btn btn-ghost px-8 py-3 text-lg">
                سجّل مدرستك
              </Link>
            </div>
          </div>
        </section>

        <Champions list={champions} />

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
          <h2 className="text-center font-display text-4xl gold-text md:text-5xl">كل ما تحتاجه مسابقة المدرسة</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {FEATURES.map((f) => (
              <article key={f.title} className="glass overflow-hidden p-0">
                <Image src={f.img} alt={f.alt} width={800} height={600} className="aspect-[4/3] w-full object-cover" />
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gold">{f.title}</h3>
                  <p className="mt-2 text-white/75">{f.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-20 border-y border-white/10 bg-white/[.03] py-20">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-center font-display text-4xl gold-text md:text-5xl">كيف تعمل</h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((s) => (
                <li key={s.n} className="glass flex flex-col items-center gap-3 p-7 text-center">
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-gold font-display text-3xl text-navy">{s.n}</span>
                  <h3 className="text-xl font-bold">{s.title}</h3>
                  <p className="text-white/70">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="video" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-20">
          <h2 className="mb-8 text-center font-display text-4xl gold-text md:text-5xl">شاهد تحدي في دقيقة</h2>
          <IntroVideo />
        </section>

        <section id="pricing" className="scroll-mt-20 border-y border-white/10 bg-white/[.03] py-20">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-center font-display text-4xl gold-text md:text-5xl">الأسعار</h2>
            <p className="mt-3 text-center text-white/65">ابدأ بالفترة المجانية وجرّب المنصة في مدرستك، أو اطلب عرضاً تجريبياً ونرسل لك ما يناسب مدرستك.</p>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {PLANS.map((p) => (
                <div key={p.name} className={`glass flex flex-col gap-4 p-7 ${p.featured ? "border-gold/60 ring-1 ring-gold/40" : ""}`}>
                  <h3 className="text-2xl font-bold text-gold">{p.name}</h3>
                  <p className="text-white/70">{p.text}</p>
                  {p.price && <p className="font-display text-3xl text-white/90">{p.price}</p>}
                  <ul className="flex flex-col gap-1.5 text-sm text-white/75">
                    {p.points.map((x) => (
                      <li key={x}>✓ {x}</li>
                    ))}
                  </ul>
                  <ScrollLink to="contact" className={`btn mt-auto ${p.featured ? "btn-gold" : "btn-ghost"}`}>
                    تواصل معنا
                  </ScrollLink>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-20">
          <h2 className="text-center font-display text-4xl gold-text md:text-5xl">اطلب عرض تجريبي</h2>
          <p className="mb-8 mt-3 text-center text-white/65">اترك بياناتك ونتواصل معك لترتيب عرض قصير للمنصة في مدرستك.</p>
          <ContactForm turnstileSiteKey={turnstileSiteKey()} />
        </section>
      </main>

      <footer className="border-t border-white/10 bg-black/20">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:flex-row md:items-start md:justify-between">
          <div className="flex max-w-sm flex-col gap-3">
            <div className="flex items-center gap-2">
              <Image src="/assets/img/logo.png" alt="شعار منصة تحدي" width={44} height={44} className="rounded-xl" />
              <span className="font-display text-3xl gold-text">{SITE.name}</span>
            </div>
            <p className="text-sm text-white/60">{SITE.tagline}: مسابقات مباشرة بين الشعب على شاشة العرض، مع ترتيب ونقاط وتقارير.</p>
            {(SITE.phone || SITE.email) && (
              <p className="text-sm text-white/70" dir="ltr">
                {[SITE.phone, SITE.email].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm text-white/70">
            {NAV.map((n) => (
              <li key={n.to}>
                <ScrollLink to={n.to} className="hover:text-gold">
                  {n.label}
                </ScrollLink>
              </li>
            ))}
            <li>
              <Link href="/login" className="hover:text-gold">
                دخول المدرسة
              </Link>
            </li>
          </ul>
          <SocialIcons />
        </div>
        <LegalFooter className="border-t border-white/5" />
      </footer>
    </div>
  );
}
