// Checks one language's recipe translations: node lang/src/check.js xx
const fs = require("fs"), path = require("path");
const code = process.argv[2];
const dir = path.join(__dirname, "..", "recipes", code);
let ok = true;
for (const kind of ["names", "ingredients"]) {
  for (let i = 1; i <= 4; i++) {
    const src = JSON.parse(fs.readFileSync(path.join(__dirname, `${kind}-${i}.json`), "utf8"));
    const file = path.join(dir, `${kind}-${i}.json`);
    if (!fs.existsSync(file)) { console.log("MISSING", file); ok = false; continue; }
    let out;
    try { out = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { console.log("BAD JSON", file, e.message); ok = false; continue; }
    if (!Array.isArray(out) || out.length !== src.length) { console.log("LENGTH", file, out.length, "expected", src.length); ok = false; }
    const empty = out.filter(x => typeof x !== "string" || !x.trim()).length;
    if (empty) { console.log("EMPTY", file, empty); ok = false; }
  }
}
console.log(code, ok ? "OK" : "PROBLEMS");
