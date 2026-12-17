// Landing page settings. Fill in your own links here; an empty link shows the
// icon greyed out and not clickable.
export const SITE = {
  name: "تحدي",
  tagline: "منصة المسابقات المدرسية",
  /** Public address of the live site; emails load the logo from here. */
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://tahaddi-quiz.appwrite.network",
  /** Phone or WhatsApp number shown in the footer, e.g. "+964 770 000 0000". */
  phone: "",
  email: "",
  social: {
    facebook: "",
    instagram: "",
    tiktok: "",
    youtube: "",
    telegram: "",
    whatsapp: "",
  },
} as const;

export type SocialKey = keyof typeof SITE.social;
