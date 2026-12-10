// Checks that each translated step file is written in the language of its folder:
// node lang/src/steps-langcheck.js
// Catches a file of the wrong language slipping in (the id checker cannot see that).
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "recipes");

const WORDS = {
  es: /\b(el|los|las|con|una|del|hasta|añade|agrega|durante|mezcla|cocina|y)\b/gi,
  pt: /\b(o|os|as|com|uma|do|da|até|adicione|não|em|misture|cozinhe|e)\b/gi,
  fr: /\b(le|les|des|avec|une|du|jusqu|ajoute|pendant|dans|et|mélange|fais)\b/gi,
  it: /\b(il|gli|le|con|una|del|della|fino|aggiungi|aggiungete|per|e|mescola|cuoci)\b/gi,
  de: /\b(der|die|das|und|mit|eine|einen|bis|hinzufügen|den|dem|zum|in|ca)\b/gi,
  nl: /\b(de|het|een|en|met|tot|voeg|toe|van|op|in|het|ongeveer|roer)\b/gi,
};
const SCRIPT = {
  ru: /[Ѐ-ӿ]/g,
  hi: /[ऀ-ॿ]/g,
  ja: /[぀-ヿ]/g,       // kana
  zh: /[一-鿿]/g,       // Han (and no kana, checked below)
  ar: /[؀-ۿ]/g,
  ur: /[؀-ۿ]/g,
};
const URDU_ONLY = /[ٹڈڑںھہےگپچ]/g; // ٹ ڈ ڑ ں ھ ہ ے گ پ چ

const count = (s, re) => (s.match(re) || []).length;
let bad = 0, files = 0;
for (const code of fs.readdirSync(root).filter(d => fs.statSync(path.join(root, d)).isDirectory())) {
  for (const f of fs.readdirSync(path.join(root, code)).filter(f => /^steps-\d+.*\.tsv$/.test(f))) {
    files++;
    const text = fs.readFileSync(path.join(root, code, f), "utf8").split(/\r?\n/).map(l => l.slice(l.indexOf("\t") + 1)).join("\n");
    const letters = count(text, /\p{L}/gu) || 1;
    let verdict = null;
    if (WORDS[code]) {
      const scores = Object.entries(WORDS).map(([c, re]) => [c, count(text, re)]).sort((a, b) => b[1] - a[1]);
      const latin = count(text, /[A-Za-zÀ-ÿ]/g) / letters;
      if (latin < 0.9) verdict = `only ${Math.round(latin * 100)}% Latin letters`;
      else if (scores[0][0] !== code) verdict = `reads like ${scores[0][0]} (${scores.slice(0, 3).map(s => s.join(":")).join(" ")})`;
    } else {
      const share = count(text, SCRIPT[code]) / letters;
      const urdu = count(text, URDU_ONLY) / letters;
      const kana = count(text, SCRIPT.ja) / letters;
      if (code === "zh" ? share < 0.6 || kana > 0.02 : code === "ja" ? share < 0.2 : share < 0.7) verdict = `script share ${share.toFixed(2)}`;
      else if (code === "ur" && urdu < 0.08) verdict = `looks like Arabic, not Urdu (${urdu.toFixed(3)})`;
      else if (code === "ar" && urdu > 0.04) verdict = `looks like Urdu, not Arabic (${urdu.toFixed(3)})`;
    }
    if (verdict) { bad++; console.log(`${code}/${f}: ${verdict}`); }
  }
}
console.log(`${files} files checked, ${bad} suspicious`);
