// Combines the translators' chunk files (lang/recipes/<code>/names-N.json, ingredients-N.json)
// into one file per language, lang/recipes/<code>.json: { names: { id: name }, ingredients: { en: name } }.
// Run: node tools/merge-recipe-i18n.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "lang", "src");
const read = f => JSON.parse(readFileSync(f, "utf8"));
const order = read(join(src, "names-order.json"));
const ingredientsEn = [1, 2, 3, 4].flatMap(i => read(join(src, `ingredients-${i}.json`)));

for (const code of ["es", "pt", "ar", "fr", "hi", "ur", "ru", "it", "de", "nl", "ja", "zh"]) {
  const dir = join(root, "lang", "recipes", code);
  const files = [1, 2, 3, 4].flatMap(i => [join(dir, `names-${i}.json`), join(dir, `ingredients-${i}.json`)]);
  if (!files.every(existsSync)) { console.log(code, "not ready"); continue; }
  const names = [1, 2, 3, 4].flatMap(i => read(join(dir, `names-${i}.json`)));
  const ings = [1, 2, 3, 4].flatMap(i => read(join(dir, `ingredients-${i}.json`)));
  if (names.length !== order.length || ings.length !== ingredientsEn.length) { console.log(code, "length mismatch", names.length, ings.length); continue; }
  const out = {
    names: Object.fromEntries(order.map((id, i) => [id, String(names[i]).trim()])),
    ingredients: Object.fromEntries(ingredientsEn.map((en, i) => [en, String(ings[i]).trim()])),
  };
  writeFileSync(join(root, "lang", "recipes", `${code}.json`), JSON.stringify(out));
  console.log(code, "ok", names.length, "names,", ings.length, "ingredients");
}
