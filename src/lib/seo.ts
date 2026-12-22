import type { Metadata } from "next";
import { SITE } from "@/lib/site";

/**
 * Search and sharing settings. The canonical address is always the main
 * domain, so pages opened on the old appwrite.network address point Google
 * to tahaddi.com.de.
 */
export const SITE_URL = "https://tahaddi.com.de";

export const SEO_DESCRIPTION =
  "تحدي منصة مسابقات مدرسية للمدارس العراقية: شعبة ضد شعبة على شاشة العرض، مع بنك أسئلة للسادس والخامس العلمي، مؤقت ونقاط ووسائل مساعدة، وترتيب للشعب وتقارير بعد كل مسابقة.";

export const SEO_KEYWORDS = [
  "تحدي",
  "منصة تحدي",
  "مسابقات مدرسية",
  "منصة مسابقات مدرسية",
  "مسابقة بين الشعب",
  "مسابقات ثقافية للمدارس",
  "بنك أسئلة",
  "أسئلة السادس العلمي",
  "أسئلة الخامس العلمي",
  "أسئلة وزارية",
  "مسابقات المدارس العراقية",
  "شاشة عرض المسابقة",
  "لوحة الصدارة",
];

export const OG_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "منصة تحدي للمسابقات المدرسية",
};

/** Metadata for a page that should not show in search results. */
export const PRIVATE_PAGE: Metadata = {
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

/** Title, description, canonical and share card for one public page. */
export function pageMetadata(opts: { title?: string; description: string; path: string }): Metadata {
  const shareTitle = opts.title ? `${opts.title} | ${SITE.name}` : `${SITE.name} | ${SITE.tagline}`;
  return {
    ...(opts.title ? { title: opts.title } : {}),
    description: opts.description,
    alternates: { canonical: opts.path },
    openGraph: {
      type: "website",
      locale: "ar_IQ",
      siteName: SITE.name,
      url: opts.path,
      title: shareTitle,
      description: opts.description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: opts.description,
      images: [OG_IMAGE.url],
    },
  };
}

type Crumb = { name: string; path: string };

export function breadcrumbLd(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "الرئيسية", path: "/" }, ...items].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${SITE_URL}${c.path === "/" ? "" : c.path}`,
    })),
  };
}

/** Organization, WebSite and the platform itself, for the home page. */
export function homeLd() {
  const org = {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE.name,
    alternateName: "Tahaddi",
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: `${SITE_URL}/assets/img/logo.png`, width: 512, height: 512 },
    image: `${SITE_URL}${OG_IMAGE.url}`,
    description: SEO_DESCRIPTION,
    ...(SITE.email ? { email: SITE.email } : {}),
    ...(SITE.phone ? { telephone: SITE.phone } : {}),
    sameAs: Object.values(SITE.social).filter(Boolean),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      org,
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE.name,
        alternateName: `${SITE.name} | ${SITE.tagline}`,
        inLanguage: "ar",
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#app`,
        name: `${SITE.name} | ${SITE.tagline}`,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        url: SITE_URL,
        inLanguage: "ar",
        image: `${SITE_URL}${OG_IMAGE.url}`,
        description: SEO_DESCRIPTION,
        audience: { "@type": "EducationalAudience", educationalRole: "teacher" },
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}

/** Safe JSON for a <script type="application/ld+json"> tag. */
export function ldJson(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
