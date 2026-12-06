// Builds www/, the folder Capacitor packs into the Android and iOS apps.
// It copies the web app, and swaps the Google Fonts link for font files bundled
// inside the app so the app looks right offline. Run: npm run build
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "www");
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "fonts"), { recursive: true });

for (const f of ["styles.css", "animations.css", "animations.js", "app.js", "ingredients.js", "native.js", "i18n.js", "recommend.js", "plan.js"]) {
  copyFileSync(join(root, f), join(out, f));
}
cpSync(join(root, "data"), join(out, "data"), { recursive: true });
cpSync(join(root, "img"), join(out, "img"), { recursive: true });
// Interface text plus one merged recipe-name file per language (not the translators' source chunks).
cpSync(join(root, "lang"), join(out, "lang"), {
  recursive: true,
  filter: src => !/[\\/]lang[\\/](src|recipes[\\/][a-z]{2})([\\/]|$)/.test(src),
});

// Bundle Latin font files from @fontsource. Phones have their own colour emoji (with flags),
// so Noto Color Emoji is left out.
const FONTS = [
  ["dm-serif-display", ["400"]],
  ["inter", ["400", "500", "600", "700"]],
  ["righteous", ["400"]],
];
let css = "";
for (const [pkg, weights] of FONTS) {
  const dir = join(root, "node_modules", "@fontsource", pkg);
  for (const w of weights) {
    const src = readFileSync(join(dir, `${w}.css`), "utf8");
    for (const block of src.match(/@font-face\s*{[^}]*}/g) || []) {
      const files = [...block.matchAll(/url\(\.\/files\/([^)]+)\)/g)].map(m => m[1]);
      if (!files.some(f => /-latin-(ext-)?\d/.test(f))) continue;
      for (const f of files) copyFileSync(join(dir, "files", f), join(out, "fonts", f));
      css += block.replace(/\.\/files\//g, "./") + "\n";
    }
  }
}
writeFileSync(join(out, "fonts", "fonts.css"), css);

let html = readFileSync(join(root, "index.html"), "utf8");
html = html
  .replace(/\s*<link rel="preconnect"[^>]*>/g, "")
  .replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="fonts/fonts.css">');
if (!html.includes("native.js")) {
  html = html.replace(/(\s*)<script src="app\.js/, '$1<script src="native.js"></script>$1<script src="app.js');
}
// Version query strings are only for busting browser caches; the app ships its files.
html = html.replace(/\?v=\d+/g, "");
writeFileSync(join(out, "index.html"), html);
console.log("www/ ready");
