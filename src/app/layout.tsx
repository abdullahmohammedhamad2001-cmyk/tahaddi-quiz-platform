import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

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

export const metadata: Metadata = {
  title: { default: "تحدي | منصة المسابقات المدرسية", template: "%s | تحدي" },
  description: "منصة مسابقات مدرسية بين الشعب للمدارس الثانوية العراقية",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${lalezar.variable} ${cairo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
