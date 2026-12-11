// Looks for a sentence that slipped onto the neighbouring line: one translation much longer than
// its English suggests while the next (or previous) is much shorter. node lang/src/steps-shiftcheck.js
const fs = require("fs"), path = require("path");
const rd = f => fs.readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean).map(l => { const i = l.indexOf("\t"); return [l.slice(0, i), l.slice(i + 1)]; });
const srcDir = path.join(__dirname, "steps");
const src = [];
for (const f of fs.readdirSync(srcDir).sort()) src.push(...rd(path.join(srcDir, f)));
const root = path.join(__dirname, "..", "recipes");
let total = 0;
for (const code of fs.readdirSync(root).filter(d => fs.statSync(path.join(root, d)).isDirectory())) {
  const tr = new Map();
  for (const f of fs.readdirSync(path.join(root, code)).filter(f => /^steps-\d/.test(f))) for (const [id, t] of rd(path.join(root, code, f))) tr.set(id, t);
  const ratios = src.filter(([id, t]) => t.length > 60 && tr.has(id)).map(([id, t]) => tr.get(id).length / t.length).sort((a, b) => a - b);
  const med = ratios[ratios.length >> 1];
  const hits = [];
  for (let k = 0; k + 1 < src.length; k++) {
    const [a, ta] = src[k], [b, tb] = src[k + 1];
    if (ta.length < 70 || tb.length < 70 || !tr.has(a) || !tr.has(b)) continue;
    const ra = tr.get(a).length / ta.length / med, rb = tr.get(b).length / tb.length / med;
    if ((ra > 1.3 && rb < 0.7) || (rb > 1.3 && ra < 0.7)) hits.push(`${a}/${b} (${ra.toFixed(2)}, ${rb.toFixed(2)})`);
  }
  total += hits.length;
  console.log(code, `median ${med.toFixed(2)},`, hits.length, "suspect pairs", hits.slice(0, 12).join("  "));
}
console.log("total", total);
