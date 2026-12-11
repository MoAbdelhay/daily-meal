// Applies tools/clean-text.mjs to data/recipes.js in place: decodes HTML entities, drops stray
// markup and replaces the few broken English lines with their corrected text.
// Safe to run again. Run: node tools/fix-recipes-text.mjs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanText, FIXES } from "./clean-text.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "data", "recipes.js");
const src = readFileSync(file, "utf8");
const m = src.match(/const RECIPES = (\[[\s\S]*\]);\s*$/);
const recipes = JSON.parse(m[1]);

// The broken lines are found by their original text in the frozen chunk files.
const broken = new Map();
const srcDir = join(root, "lang", "src", "steps");
for (const f of readdirSync(srcDir).filter(f => /^\d+\.tsv$/.test(f))) {
  for (const line of readFileSync(join(srcDir, f), "utf8").split(/\r?\n/)) {
    const i = line.indexOf("\t");
    const id = line.slice(0, i);
    if (i > 0 && FIXES[id]) broken.set(line.slice(i + 1), FIXES[id]);
  }
}

let changed = 0;
const fix = s => {
  const out = broken.get(s) ?? cleanText(s);
  if (out !== s) changed++;
  return out;
};
for (const r of recipes) {
  r.name = fix(r.name);
  r.steps = r.steps.map(fix);
  r.ingredients = r.ingredients.map(i => ({ ...i, t: fix(i.t) }));
}
writeFileSync(file, src.slice(0, m.index) + `const RECIPES = ${JSON.stringify(recipes)};\n`);
console.log(`${changed} strings cleaned in ${recipes.length} recipes`);
