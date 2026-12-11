// @capacitor/assets insets both adaptive-icon layers. The inset is right for the logo layer, but it
// leaves the beige background short of the edges, so the background is set back to full size.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "android", "app", "src", "main", "res", "mipmap-anydpi-v26");
for (const f of ["ic_launcher.xml", "ic_launcher_round.xml"]) {
  const p = join(dir, f);
  const xml = readFileSync(p, "utf8").replace(/<background>[\s\S]*?<\/background>/, '<background android:drawable="@mipmap/ic_launcher_background" />');
  writeFileSync(p, xml);
}
console.log("android adaptive icon background set to full size");
