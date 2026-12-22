import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { OLD_BROWSER_NOTICE } from "@/lib/old-browser-notice";
import { Analytics } from "@/components/analytics";
import { OG_IMAGE, SEO_DESCRIPTION, SEO_KEYWORDS, SITE_URL } from "@/lib/seo";

const lalezar = localFont({
  src: "../fonts/Lalezar-Regular.ttf",
  variable: "--font-lalezar",
  display: "swap",
});

const cairo = localFont({
  src: [
    { path: "../fonts/Cairo-Regular.ttf", weight: "400" },
    { path: "../fonts/Cairo-SemiBold.ttf", weight: "600" },
    { path: "../fonts/Cairo-Bold.ttf", weight: "700" },
    { path: "../fonts/Cairo-ExtraBold.ttf", weight: "800" },
  ],
  variable: "--font-cairo",
  display: "swap",
});

// Google Search Console code (the content of its google-site-verification tag),
// set as the site variable GOOGLE_SITE_VERIFICATION. Empty = no tag.
const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "تحدي | منصة المسابقات المدرسية", template: "%s | تحدي" },
  description: SEO_DESCRIPTION,
  keywords: SEO_KEYWORDS,
  applicationName: "تحدي",
  authors: [{ name: "Abdullah Tech AM" }],
  creator: "Abdullah Tech AM",
  publisher: "تحدي",
  category: "education",
  formatDetection: { telephone: false, email: false, address: false },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  openGraph: {
    type: "website",
    locale: "ar_IQ",
    siteName: "تحدي",
    title: "تحدي | منصة المسابقات المدرسية",
    description: SEO_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "تحدي | منصة المسابقات المدرسية",
    description: SEO_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${lalezar.variable} ${cairo.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: OLD_BROWSER_NOTICE }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
