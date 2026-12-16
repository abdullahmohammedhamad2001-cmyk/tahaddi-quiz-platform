/* eslint-disable @next/next/no-img-element */
import { ShieldPreview } from "@/components/shield-preview";
import type { Section } from "@/lib/types";
import { getState } from "../store";

/** Demo: generated logos are drawn live; uploaded ones are data URLs. */
export function SectionLogo({ section, gradeName }: { section: Section; gradeName: string }) {
  const uploaded = section.logoFileId ? getState().files[section.logoFileId] : undefined;
  if (uploaded) {
    return <img src={uploaded} alt={`شعار ${section.displayName}`} className="mx-auto aspect-[512/600] w-full object-contain drop-shadow-xl" />;
  }
  return <ShieldPreview color={section.color} letter={section.letter} gradeName={gradeName} />;
}
