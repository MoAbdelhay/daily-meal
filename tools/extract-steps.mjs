// Splits every cooking step and ingredient amount line into numbered chunks for translators.
// Each unique English string gets one id; lines are "id<TAB>text", in recipe order so a
// recipe's text stays together. Output: lang/src/steps/NN.tsv. Run: node tools/extract-steps.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const CHUNK_CHARS = 90_000;

export function loadRecipes() {
  const src = readFileSync(join(root, "data", "recipes.js"), "utf8");
  return new Function(`${src}; return RECIPES;`)();
}

// Unique strings in recipe order: each recipe's ingredient lines, then its steps.
export function stepStrings(recipes) {
  const ids = new Map();
  for (const r of recipes) {
    for (const i of r.ingredients) if (!ids.has(i.t)) ids.set(i.t, ids.size);
    for (const s of r.steps) if (!ids.has(s)) ids.set(s, ids.size);
  }
  return ids;
}

export function chunkOf(ids) {
  const chunks = [[]];
  let size = 0;
  for (const [text, id] of ids) {
    if (size > CHUNK_CHARS) { chunks.push([]); size = 0; }
    chunks.at(-1).push([id, text]);
    size += text.length;
  }
  return chunks;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  // Re-running renumbers every line and breaks existing translations; only do it before translating.
  if (!process.argv.includes("--force")) { console.log("lang/src/steps already exists; pass --force to regenerate (this invalidates translations)"); process.exit(1); }
  const ids = stepStrings(loadRecipes());
  const chunks = chunkOf(ids);
  const dir = join(root, "lang", "src", "steps");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  chunks.forEach((c, n) => {
    const name = String(n + 1).padStart(2, "0");
    writeFileSync(join(dir, `${name}.tsv`), c.map(([id, t]) => `${id}\t${t}`).join("\n") + "\n");
  });
  console.log(`${ids.size} strings in ${chunks.length} chunks`);
}
