// Builds the offline demo (sample data, no Appwrite) into ./demo-dist.
// It reuses the real screens and swaps only the data layer and Next.js glue.
//   npm run demo:build
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "demo-dist");
const demo = (p) => path.join(root, "demo", p);

const swaps = {
  "next/link": demo("shims/next-link.tsx"),
  "next/image": demo("shims/next-image.tsx"),
  "next/navigation": demo("shims/next-navigation.ts"),
  "server-only": demo("shims/empty.ts"),
  "@/lib/files": demo("shims/files.ts"),
  "@/components/section-logo": demo("shims/section-logo.tsx"),
  "@/lib/competition/use-live": demo("shims/use-live.ts"),
};

const swapPlugin = {
  name: "demo-swaps",
  setup(b) {
    b.onResolve({ filter: /.*/ }, (args) => {
      if (swaps[args.path]) return { path: swaps[args.path] };
      // server actions -> in-browser mocks with the same exports
      const m = args.path.match(/^@\/app\/actions\/(.+)$/);
      if (m) return { path: demo(`mocks/actions/${m[1]}.ts`) };
      // relative imports of the section logo from inside src/components
      if (args.path === "./section-logo" && args.importer.includes(`${path.sep}src${path.sep}components`)) {
        return { path: swaps["@/components/section-logo"] };
      }
      return undefined;
    });
  },
};

const check = process.argv.includes("--check");
if (check) {
  // npm run demo:check: render every page in Node with browser globals stubbed.
  await build({
    entryPoints: [demo("smoke.tsx")],
    bundle: true,
    platform: "node",
    format: "esm",
    banner: { js: "import { createRequire as __demoRequire } from 'node:module'; const require = __demoRequire(import.meta.url);" },
    jsx: "automatic",
    outfile: path.join(root, "node_modules/.cache/demo-smoke.mjs"),
    tsconfig: path.join(root, "tsconfig.json"),
    define: { "process.env.NEXT_PUBLIC_ASSET_PREFIX": '"."' },
    plugins: [swapPlugin],
    logLevel: "error",
  });
  Object.assign(globalThis, {
    window: globalThis,
    location: { hash: "" },
    history: { pushState() {}, replaceState() {} },
    scrollTo() {},
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    addEventListener() {},
  });
  await import(path.join(root, "node_modules/.cache/demo-smoke.mjs"));
  process.exit(0);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: [demo("main.tsx")],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  outfile: path.join(out, "app.js"),
  tsconfig: path.join(root, "tsconfig.json"),
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_ASSET_PREFIX": '"."',
    "process.env.NEXT_PUBLIC_DEMO": '"1"',
  },
  plugins: [swapPlugin],
  logLevel: "warning",
  logOverride: { "unsupported-directive": "silent" },
});

execFileSync(path.join(root, "node_modules/.bin/tailwindcss"), ["-i", demo("demo.css"), "-o", path.join(out, "app.css"), "--minify"], {
  cwd: root,
  stdio: "inherit",
});

cpSync(path.join(root, "src/fonts"), path.join(out, "fonts"), { recursive: true });
mkdirSync(path.join(out, "assets/img"), { recursive: true });
for (const f of ["logo.png", "display-bg.jpg", "stage-bg.jpg", "trophy.webp", "shield-template.png", "hero.jpg", "video-poster.jpg", "features"]) {
  cpSync(path.join(root, "public/assets/img", f), path.join(out, "assets/img", f), { recursive: true });
}
for (const extra of ["assets/audio"]) {
  try {
    cpSync(path.join(root, "public", extra), path.join(out, extra), { recursive: true });
  } catch {
    /* added in later phases */
  }
}

writeFileSync(
  path.join(out, "index.html"),
  `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>منصة تحدي (نسخة عرض)</title>
<meta name="claude:search" content="نسخة عرض تفاعلية من منصة تحدي للمسابقات المدرسية، تعمل ببيانات تجريبية داخل المتصفح. فيها لوحة المدرسة والصفوف والشعب مع دروعها الملونة والمعلمين، وبنك الأسئلة، وإنشاء مسابقة بين شعبتين وتشغيلها من شاشة المقدم مع شاشة عرض للبروجكتر. تصميم داكن كحلي وذهبي بالعربية، يشبه لوحات إدارة المدارس وبرامج المسابقات التلفزيونية.">
<link rel="stylesheet" href="app.css">
</head>
<body class="min-h-full antialiased">
<div id="root"><p style="padding:2rem;text-align:center;font-family:sans-serif;color:#f5b700">جارٍ التحميل…</p></div>
<script src="app.js"></script>
</body>
</html>
`,
);
console.log("demo built in", path.relative(root, out));
