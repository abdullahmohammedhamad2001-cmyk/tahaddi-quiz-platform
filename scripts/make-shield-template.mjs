// Generates the placeholder shield template (grayscale, transparent PNG).
// The logo Function tints it with the section color, so any grayscale
// shield PNG of 512x600 can replace it later.
// Usage: node scripts/make-shield-template.mjs
import { Resvg } from "@resvg/resvg-js";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const outer =
  "M256 20 C330 60 410 70 476 64 L476 300 C476 440 380 530 256 582 C132 530 36 440 36 300 L36 64 C102 70 182 60 256 20 Z";
const inner =
  "M256 54 C322 90 394 100 446 96 L446 300 C446 420 364 500 256 548 C148 500 66 420 66 300 L66 96 C118 100 190 90 256 54 Z";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="600" viewBox="0 0 512 600">
  <defs>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.5" stop-color="#E9E9E9"/>
      <stop offset="1" stop-color="#BDBDBD"/>
    </linearGradient>
    <radialGradient id="field" cx="0.5" cy="0.3" r="0.75">
      <stop offset="0" stop-color="#F4F4F4"/>
      <stop offset="0.6" stop-color="#C9C9C9"/>
      <stop offset="1" stop-color="#8C8C8C"/>
    </radialGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="clip"><path d="${inner}"/></clipPath>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#000" flood-opacity="0.35"/>
    </filter>
  </defs>
  <path d="${outer}" fill="url(#rim)" stroke="#7A7A7A" stroke-width="4" filter="url(#soft)"/>
  <path d="${inner}" fill="url(#field)" stroke="#6E6E6E" stroke-width="4"/>
  <g clip-path="url(#clip)">
    <path d="M60 60 L256 60 L120 560 L60 560 Z" fill="url(#sheen)"/>
  </g>
  <path d="${inner}" fill="none" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="2" transform="translate(0 3)"/>
</svg>`;

const png = new Resvg(svg, { background: "rgba(0,0,0,0)" }).render().asPng();
const targets = [
  resolve(root, "public/assets/img/shield-template.png"),
  resolve(root, "appwrite/functions/generate-section-logo/assets/shield-template.png"),
];
for (const t of targets) {
  mkdirSync(dirname(t), { recursive: true });
  writeFileSync(t, png);
  console.log("wrote", t);
}
