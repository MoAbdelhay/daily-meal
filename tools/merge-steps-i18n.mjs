// Combines the translators' step chunks (lang/recipes/<code>/steps-NN*.tsv) into one file per
// language, lang/recipes/<code>-steps.json: { recipeId: { i: [amount lines], s: [steps] } }, aligned
// with each recipe's ingredients and steps. A string not translated yet is null (the app shows the
// English). Run: node tools/merge-steps-i18n.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRecipes } from "./extract-steps.mjs";
import { cleanText, FIXES, STEP_LABEL, stripStepLabel } from "./clean-text.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const recipes = loadRecipes();
// Ids come from the frozen chunk files, so removing or reordering recipes never shifts them.
const ids = new Map();
const labelled = new Set(); // ids whose English began with a stray "step N" label
const srcDir = join(root, "lang", "src", "steps");
for (const f of readdirSync(srcDir).filter(f => /^\d+\.tsv$/.test(f))) {
  for (const line of readFileSync(join(srcDir, f), "utf8").split(/\r?\n/)) {
    const i = line.indexOf("\t");
    if (i < 1) continue;
    const id = Number(line.slice(0, i));
    // The recipe data holds the cleaned (or corrected) English, so each form maps to the id.
    ids.set(line.slice(i + 1), id);
    if (STEP_LABEL.test(line.slice(i + 1))) labelled.add(id);
    ids.set(cleanText(line.slice(i + 1)), id);
    if (FIXES[id]) ids.set(FIXES[id], id);
  }
}

for (const code of ["es", "pt", "ar", "fr", "hi", "ur", "ru", "it", "de", "nl", "ja", "zh"]) {
  const dir = join(root, "lang", "recipes", code);
  const tr = new Map();
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter(f => /^steps-\d+.*\.tsv$/.test(f))) {
      for (const line of readFileSync(join(dir, f), "utf8").replace(/^﻿/, "").split(/\r?\n/)) {
        const i = line.indexOf("\t");
        if (i < 1) continue;
        const text = line.slice(i + 1).trim();
        if (!text) continue;
        const id = Number(line.slice(0, i));
        const clean = cleanText(text);
        tr.set(id, labelled.has(id) ? stripStepLabel(clean) : clean);
      }
    }
  }
  // Re-translations of the corrected English lines (lang/src/steps-fixes-tr.json: { id: { code: text } }).
  const fixesFile = join(root, "lang", "src", "steps-fixes-tr.json");
  if (existsSync(fixesFile)) {
    for (const [id, byLang] of Object.entries(JSON.parse(readFileSync(fixesFile, "utf8")))) {
      if (byLang[code]) tr.set(Number(id), byLang[code]);
    }
  }
  if (!tr.size) { console.log(code, "no steps yet"); continue; }
  const pick = s => tr.get(ids.get(s)) ?? null;
  const out = {};
  for (const r of recipes) {
    const entry = { i: r.ingredients.map(x => pick(x.t)), s: r.steps.map(pick) };
    if ([...entry.i, ...entry.s].some(Boolean)) out[r.id] = entry;
  }
  // Windows sometimes holds the file for a moment (antivirus, sync); try a few times.
  for (let attempt = 1; ; attempt++) {
    try { writeFileSync(join(root, "lang", "recipes", `${code}-steps.json`), JSON.stringify(out)); break; }
    catch (e) { if (attempt === 5) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 800); }
  }
  console.log(code, `${tr.size}/${new Set(ids.values()).size} strings,`, Object.keys(out).length, "recipes");
}
