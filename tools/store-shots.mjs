// Turns emulator captures (store/screenshots/raw) into store-sized screenshots.
// Google Play: phone screenshots as captured. App Store: 1206 × 2622 (iPhone 6.3"),
// with the Android status and navigation bars cropped off. Run: node tools/store-shots.mjs
import sharp from "sharp";
import { mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const raw = join(root, "store", "screenshots", "raw");
const play = join(root, "store", "screenshots", "google-play");
const ios = join(root, "store", "screenshots", "app-store-iphone");
mkdirSync(play, { recursive: true });
mkdirSync(ios, { recursive: true });

for (const f of readdirSync(raw).filter(f => f.endsWith(".png"))) {
  const img = sharp(join(raw, f));
  const { width, height } = await img.metadata();
  await sharp(join(raw, f)).png().toFile(join(play, f));
  const top = Math.round(height * 0.03), bottom = Math.round(height * 0.025);
  const body = await sharp(join(raw, f)).extract({ left: 0, top, width, height: height - top - bottom }).toBuffer();
  const meta = await sharp(body).metadata();
  // Fill the background with the app's own edge colour so the padding is invisible.
  const { data } = await sharp(body).extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  await sharp(body).resize({ width: 1206, height: 2622, fit: "contain", background: { r: data[0], g: data[1], b: data[2], alpha: 1 } })
    .flatten({ background: { r: data[0], g: data[1], b: data[2] } }).png().toFile(join(ios, f));
  console.log(f, `${width}x${height}`, "→", meta.width + "x" + meta.height);
}
