// Renders sample section shields to ./shield-preview/ exactly as the Appwrite
// Function will (same code, same fonts). Handy for checking a new template.
// Usage: npm run shield:preview
import { mkdirSync, writeFileSync } from "node:fs";
import { renderShieldPng } from "../appwrite/functions/generate-section-logo/src/render.js";

const samples = [
  ["#1E88E5", "أ", "الخامس العلمي"],
  ["#E53935", "ب", "الخامس العلمي"],
  ["#43A047", "ج", "السادس العلمي"],
  ["#8E24AA", "د", "الخامس الأدبي"],
];

mkdirSync("shield-preview", { recursive: true });
samples.forEach(([color, letter, gradeName], i) => {
  const file = `shield-preview/shield-${i + 1}.png`;
  writeFileSync(file, renderShieldPng({ color, letter, gradeName }));
  console.log("wrote", file);
});
