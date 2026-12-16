import { ShieldPreview } from "./shield-preview";
import { fileUrl } from "@/lib/files";
import type { Section } from "@/lib/types";

/** The stored logo if there is one, otherwise a live preview of the shield. */
export function SectionLogo({ section, gradeName }: { section: Section; gradeName: string }) {
  if (section.logoFileId) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={fileUrl("section-logos", section.logoFileId)}
        alt={`شعار ${section.displayName}`}
        className="mx-auto aspect-[512/600] w-full object-contain drop-shadow-xl"
      />
    );
  }
  return <ShieldPreview color={section.color} letter={section.letter} gradeName={gradeName} className="opacity-90" />;
}
