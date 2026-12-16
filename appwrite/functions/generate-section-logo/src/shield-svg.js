// Builds the SVG for a section shield logo.
// Shared by the Appwrite Function (rendered to PNG with resvg) and by the
// Next.js dashboard (live preview in the browser). Plain ESM, no deps.

export const SHIELD_WIDTH = 512;
export const SHIELD_HEIGHT = 600;

/** "#1E88E5" -> { r, g, b } in 0..255. Falls back to gold on bad input. */
export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return { r: 245, g: 183, b: 0 };
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function escapeXml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Rough font size so the grade name fits on the ribbon. */
function ribbonFontSize(text) {
  const len = Math.max(1, [...String(text)].length);
  return Math.max(22, Math.min(46, Math.floor(700 / len)));
}

/**
 * @param {object} p
 * @param {string} p.templateHref  URL or data URI of the grayscale shield template (transparent PNG)
 * @param {string} p.color         section color, "#RRGGBB"
 * @param {string} p.letter        section letter, e.g. "أ"
 * @param {string} p.gradeName     e.g. "الخامس العلمي"
 * @param {{display?: string, body?: string}} [p.fonts] CSS font-family values
 * @param {string} [p.idPrefix]    unique prefix for ids when several SVGs share a page
 */
export function buildShieldSvg({
  templateHref,
  color,
  letter,
  gradeName,
  fonts = {},
  idPrefix = "sh",
}) {
  const { r, g, b } = hexToRgb(color);
  const display = fonts.display || "Lalezar";
  const body = fonts.body || "Cairo";
  const k = (v) => (v / 255).toFixed(4);
  const W = SHIELD_WIDTH;
  const H = SHIELD_HEIGHT;
  const id = (s) => `${idPrefix}-${s}`;
  const name = escapeXml(gradeName);
  const fs = ribbonFontSize(gradeName);

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <filter id="${id("tint")}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="${k(r)} 0 0 0 0  0 ${k(g)} 0 0 0  0 0 ${k(b)} 0 0  0 0 0 1 0"/>
    </filter>
    <filter id="${id("shadow")}" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity="0.45"/>
    </filter>
    <linearGradient id="${id("gold")}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFD54A"/>
      <stop offset="0.55" stop-color="#F5B700"/>
      <stop offset="1" stop-color="#C98F00"/>
    </linearGradient>
    <linearGradient id="${id("goldDark")}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#B07D00"/>
      <stop offset="1" stop-color="#7A5600"/>
    </linearGradient>
  </defs>

  <image href="${templateHref}" xlink:href="${templateHref}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid meet" filter="url(#${id("tint")})"/>

  <path d="M256 64 l10 21 23 3 -17 16 4 23 -20 -11 -20 11 4 -23 -17 -16 23 -3z" fill="url(#${id("gold")})" stroke="#7A5600" stroke-width="2" filter="url(#${id("shadow")})"/>

  <text x="256" y="338" text-anchor="middle" direction="rtl"
    style="font-family: ${display}; font-size: 205px"
    fill="#FFFFFF" stroke="#0B1026" stroke-opacity="0.35" stroke-width="10" paint-order="stroke"
    filter="url(#${id("shadow")})">${escapeXml(letter)}</text>

  <g filter="url(#${id("shadow")})">
    <path d="M14 436 L58 436 L58 512 L14 512 L34 474 Z" fill="url(#${id("goldDark")})"/>
    <path d="M498 436 L454 436 L454 512 L498 512 L478 474 Z" fill="url(#${id("goldDark")})"/>
    <rect x="44" y="424" width="424" height="78" rx="10" fill="url(#${id("gold")})" stroke="#7A5600" stroke-width="2"/>
  </g>
  <text x="256" y="${463 + Math.round(fs * 0.36)}" text-anchor="middle" direction="rtl"
    style="font-family: ${body}; font-weight: 800; font-size: ${fs}px"
    fill="#0B1026">${name}</text>
</svg>`;
}
