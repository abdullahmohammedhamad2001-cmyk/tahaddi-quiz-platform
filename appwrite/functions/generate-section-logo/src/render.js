// Renders a section shield to PNG with resvg (fonts bundled, no system fonts needed).
import { Resvg } from "@resvg/resvg-js";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildShieldSvg, SHIELD_WIDTH } from "./shield-svg.js";

const here = dirname(fileURLToPath(import.meta.url));
const base = resolve(here, "..");

const FONT_FILES = [
  resolve(base, "fonts/Lalezar-Regular.ttf"),
  resolve(base, "fonts/Cairo-ExtraBold.ttf"),
  resolve(base, "fonts/Cairo-Bold.ttf"),
];

let templateDataUri;
function templateUri(customPath) {
  if (customPath) {
    return "data:image/png;base64," + readFileSync(customPath).toString("base64");
  }
  if (!templateDataUri) {
    const buf = readFileSync(resolve(base, "assets/shield-template.png"));
    templateDataUri = "data:image/png;base64," + buf.toString("base64");
  }
  return templateDataUri;
}

/**
 * @param {{color: string, letter: string, gradeName: string, width?: number, templatePath?: string}} p
 * @returns {Buffer} PNG bytes
 */
export function renderShieldPng({ color, letter, gradeName, width = SHIELD_WIDTH, templatePath }) {
  const svg = buildShieldSvg({
    templateHref: templateUri(templatePath),
    color,
    letter,
    gradeName,
  });
  const resvg = new Resvg(svg, {
    background: "rgba(0,0,0,0)",
    fitTo: { mode: "width", value: width },
    font: {
      loadSystemFonts: false,
      fontFiles: FONT_FILES,
      defaultFontFamily: "Cairo",
    },
  });
  return resvg.render().asPng();
}
