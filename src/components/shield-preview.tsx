"use client";

import { useId, useMemo } from "react";
import { asset } from "@/lib/asset";
import { buildShieldSvg } from "../../appwrite/functions/generate-section-logo/src/shield-svg.js";

/**
 * Live preview of a section shield, drawn in the browser with the same SVG
 * the Appwrite Function renders to PNG.
 */
export function ShieldPreview({
  color,
  letter,
  gradeName,
  className = "",
}: {
  color: string;
  letter: string;
  gradeName: string;
  className?: string;
}) {
  const rid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const svg = useMemo(
    () =>
      buildShieldSvg({
        templateHref: asset("/assets/img/shield-template.png"),
        color,
        letter,
        gradeName,
        fonts: { display: "var(--font-lalezar), Lalezar", body: "var(--font-cairo), Cairo" },
        idPrefix: `p${rid}`,
      }),
    [color, letter, gradeName, rid],
  );
  return (
    <div
      className={`[&>svg]:h-auto [&>svg]:w-full ${className}`}
      role="img"
      aria-label={`شعار ${gradeName} شعبة ${letter}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
