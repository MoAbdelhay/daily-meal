// Checks translated step chunks: node lang/src/steps-check.js xx [chunk numbers...]
// A translation of chunk NN is every file lang/recipes/xx/steps-NN*.tsv (parts may be split
// across several files). Each must hold every id of lang/src/steps/NN.tsv exactly once, non-empty,
// with the same numbers as the English.
const fs = require("fs"), path = require("path");
const args = process.argv.slice(2);
// --todo writes lang/recipes/xx/todo-NN.tsv: the English lines of chunk NN not translated yet.
const todo = args.includes("--todo");
const [code, ...only] = args.filter(a => a !== "--todo");
if (!code) { console.log("usage: node lang/src/steps-check.js xx [01 02 ...]"); process.exit(1); }
const srcDir = path.join(__dirname, "steps");
const outDir = path.join(__dirname, "..", "recipes", code);
const chunks = fs.readdirSync(srcDir).filter(f => /^\d+\.tsv$/.test(f)).map(f => f.slice(0, -4))
  .filter(n => !only.length || only.some(o => Number(o) === Number(n)));

const readTsv = file => fs.readFileSync(file, "utf8").replace(/^﻿/, "").split(/\r?\n/).filter(l => l.trim());
const FRACTIONS = { "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8", "⅕": "1/5", "⅙": "1/6" };
const numbers = s => (s.replace(/&frac(\d)(\d);/g, " $1/$2").replace(/[½⅓⅔¼¾⅛⅜⅝⅞⅕⅙]/g, f => ` ${FRACTIONS[f]}`).match(/\d+(?:[.,]\d+)?/g) || []).map(n => n.replace(",", ".")).sort().join(" ");

let allOk = true;
for (const n of chunks) {
  const src = new Map(readTsv(path.join(srcDir, `${n}.tsv`)).map(l => { const i = l.indexOf("\t"); return [l.slice(0, i), l.slice(i + 1)]; }));
  const files = fs.existsSync(outDir) ? fs.readdirSync(outDir).filter(f => f.startsWith(`steps-${n}`) && f.endsWith(".tsv")) : [];
  if (!files.length) {
    console.log(`${n}: MISSING`); allOk = false;
    if (todo) console.log(`  translate the whole of lang/src/steps/${n}.tsv`);
    continue;
  }
  const seen = new Map(), problems = [];
  for (const f of files) for (const line of readTsv(path.join(outDir, f))) {
    const i = line.indexOf("\t");
    const id = i > 0 ? line.slice(0, i).trim() : "";
    const text = i > 0 ? line.slice(i + 1).trim() : "";
    if (!src.has(id)) { problems.push(`unknown id/line in ${f}: ${line.slice(0, 60)}`); continue; }
    if (seen.has(id)) problems.push(`duplicate id ${id}`);
    if (!text) problems.push(`empty ${id}`);
    seen.set(id, text);
  }
  const missing = [...src.keys()].filter(id => !seen.has(id));
  const todoFile = path.join(outDir, `todo-${n}.tsv`);
  if (todo && missing.length) {
    fs.writeFileSync(todoFile, missing.map(id => `${id}\t${src.get(id)}`).join("\n") + "\n");
    console.log(`  ${missing.length} lines still to translate are in lang/recipes/${code}/todo-${n}.tsv`);
  } else if (fs.existsSync(todoFile) && !missing.length) fs.unlinkSync(todoFile);
  if (missing.length) problems.push(`${missing.length} missing ids, first: ${missing.slice(0, 8).join(", ")}`);
  const numberDiffs = [...seen].filter(([id, t]) => src.has(id) && numbers(src.get(id)) !== numbers(t)).map(([id]) => id);
  // Units sometimes get converted or written as words, so a few number differences are only a warning.
  const warn = numberDiffs.length ? ` (number differences in ${numberDiffs.length}: ${numberDiffs.slice(0, 6).join(", ")})` : "";
  if (problems.length) { allOk = false; console.log(`${n}: PROBLEMS\n  ` + problems.slice(0, 12).join("\n  ") + warn); }
  else console.log(`${n}: OK ${seen.size}/${src.size}${warn}`);
}
console.log(code, allOk ? "ALL OK" : "NOT DONE");
