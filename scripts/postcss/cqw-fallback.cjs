// Browsers older than Chrome/Edge 105 and Safari 16 don't know container units
// (cqw), so every size on the competition stage would be dropped there.
// For each declaration that uses cqw, this adds the same declaration just
// before it with cqw swapped for var(--cqw), a pixel value the stage sets from
// its own width (see useCqwFallback in components/competition/stage.tsx).
// Browsers that know cqw use the second declaration and ignore the first.
const CQW = /(-?\d*\.?\d+)cqw\b/g;
// Shorthands that old browsers don't know either: the fallback is written as
// longhands, since a shorthand fallback would be dropped there too.
const LONGHANDS = {
  inset: ["top", "right", "bottom", "left"],
  "padding-inline": ["padding-inline-start", "padding-inline-end"],
  "padding-block": ["padding-block-start", "padding-block-end"],
  "margin-inline": ["margin-inline-start", "margin-inline-end"],
  "margin-block": ["margin-block-start", "margin-block-end"],
};

/** Splits a value on spaces that are not inside parentheses. */
function topLevelParts(value) {
  const parts = [];
  let depth = 0;
  let cur = "";
  for (const ch of value.trim()) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (cur) parts.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur) parts.push(cur);
  return parts;
}

module.exports = () => ({
  postcssPlugin: "tahaddi-cqw-fallback",
  Declaration(decl) {
    if (decl.prop.startsWith("--") || !CQW.test(decl.value)) return;
    CQW.lastIndex = 0;
    const prev = decl.prev();
    if (prev && prev.type === "decl" && prev.value.includes("var(--cqw")) return;
    const value = decl.value.replace(CQW, (_, n) => `calc(${n} * var(--cqw, 1vw))`);
    const parts = topLevelParts(value);
    const longhands = LONGHANDS[decl.prop];
    if (longhands && parts.length === 1) {
      for (const prop of longhands) decl.cloneBefore({ prop, value });
    } else {
      decl.cloneBefore({ value });
    }
  },
});
module.exports.postcss = true;
