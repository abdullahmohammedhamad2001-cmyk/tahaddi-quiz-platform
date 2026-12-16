import { siFacebook, siInstagram, siTelegram, siTiktok, siWhatsapp, siYoutube, type SimpleIcon } from "simple-icons";
import { SITE, type SocialKey } from "@/lib/site";

const ICONS: { key: SocialKey; label: string; icon: SimpleIcon }[] = [
  { key: "facebook", label: "فيسبوك", icon: siFacebook },
  { key: "instagram", label: "إنستغرام", icon: siInstagram },
  { key: "tiktok", label: "تيك توك", icon: siTiktok },
  { key: "youtube", label: "يوتيوب", icon: siYoutube },
  { key: "telegram", label: "تيليغرام", icon: siTelegram },
  { key: "whatsapp", label: "واتساب", icon: siWhatsapp },
];

/** Footer social icons; links come from src/lib/site.ts. */
export function SocialIcons() {
  return (
    <ul className="flex flex-wrap gap-2">
      {ICONS.map(({ key, label, icon }) => {
        const url: string = SITE.social[key];
        const svg = (
          <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 fill-current">
            <path d={icon.path} />
          </svg>
        );
        const cls = "grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/5 transition";
        return (
          <li key={key}>
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={`${cls} text-white/80 hover:border-gold hover:text-gold`}>
                {svg}
              </a>
            ) : (
              <span aria-label={label} title={label} className={`${cls} text-white/30`}>
                {svg}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
