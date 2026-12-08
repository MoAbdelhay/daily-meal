// Combines the translators' step chunks (lang/recipes/<code>/steps-NN*.tsv) into one file per
// language, lang/recipes/<code>-steps.json: { recipeId: { i: [amount lines], s: [steps] } }, aligned
// with each recipe's ingredients and steps. A string not translated yet is null (the app shows the
// English). Run: node tools/merge-steps-i18n.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRecipes, stepStrings } from "./extract-steps.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const recipes = loadRecipes();
const ids = stepStrings(recipes);

for (const code of ["es", "pt", "ar", "fr", "hi", "ur", "ru", "it", "de", "nl", "ja", "zh"]) {
  const dir = join(root, "lang", "recipes", code);
  const tr = new Map();
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter(f => /^steps-\d+.*\.tsv$/.test(f))) {
      for (const line of readFileSync(join(dir, f), "utf8").replace(/^﻿/, "").split(/\r?\n/)) {
        const i = line.indexOf("\t");
        if (i < 1) continue;
        const text = line.slice(i + 1).trim();
        if (text) tr.set(Number(line.slice(0, i)), text);
      }
    }
  }
  if (!tr.size) { console.log(code, "no steps yet"); continue; }
  const pick = s => tr.get(ids.get(s)) ?? null;
  const out = {};
  for (const r of recipes) {
    const entry = { i: r.ingredients.map(x => pick(x.t)), s: r.steps.map(pick) };
    if ([...entry.i, ...entry.s].some(Boolean)) out[r.id] = entry;
  }
  writeFileSync(join(root, "lang", "recipes", `${code}-steps.json`), JSON.stringify(out));
  console.log(code, `${tr.size}/${ids.size} strings,`, Object.keys(out).length, "recipes");
}
