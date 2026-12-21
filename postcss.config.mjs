// Tailwind itself runs through the @tailwindcss/turbopack loader (next.config.ts).
// These two plugins only add support for older browsers (Edge/Chrome before 99):
// - cascade-layers flattens @layer, which old browsers ignore with everything inside it.
// - cqw-fallback gives the competition stage sizes that work without container units.
import { fileURLToPath } from "node:url";

const config = {
  plugins: ["@csstools/postcss-cascade-layers", fileURLToPath(new URL("./scripts/postcss/cqw-fallback.cjs", import.meta.url))],
};

export default config;
