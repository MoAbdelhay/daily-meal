// Copies the flag images the app uses (from the flag-icons package, MIT licence) into img/flags/.
// The cuisines' flag emoji in app.js (FLAGS) say which countries are needed. Run: node tools/copy-flags.mjs
import { copyFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "app.js"), "utf8");
const block = src.slice(src.indexOf("const FLAGS = {"), src.indexOf("};", src.indexOf("const FLAGS = {")));
const codes = new Set();
for (const m of block.matchAll(/[\u{1F1E6}-\u{1F1FF}]{2}/gu)) {
  codes.add([...m[0]].map(ch => String.fromCharCode(97 + ch.codePointAt(0) - 0x1F1E6)).join(""));
}
const out = join(root, "img", "flags");
mkdirSync(out, { recursive: true });
let n = 0;
for (const code of codes) {
  const file = join(root, "node_modules", "flag-icons", "flags", "4x3", `${code}.svg`);
  if (existsSync(file)) { copyFileSync(file, join(out, `${code}.svg`)); n++; }
  else console.warn("no flag image for", code);
}
copyFileSync(join(root, "node_modules", "flag-icons", "LICENSE"), join(out, "LICENSE.txt"));
console.log(`${n} flags copied to img/flags/`);
