// Builds app icons, launch screens and in-app logos from the brand files:
//   assets/icon-source.png  square icon (coral D with knife and fork on beige)
//   assets/logo-full.png    full logo (the D plus "DAILY MEAL"), coral on transparent
// @capacitor/assets then makes every Android and iOS size from the outputs.
// Run: npm run icons
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "assets");
const img = join(root, "img");
mkdirSync(img, { recursive: true });

const BEIGE = { r: 0xEA, g: 0xD9, b: 0xC6, alpha: 1 };
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
const WHITE = { r: 255, g: 255, b: 255 };

const iconSrc = join(out, "icon-source.png");
const logoSrc = join(out, "logo-full.png");
const meta = await sharp(logoSrc).metadata();

// The "D" mark is the top part of the full logo (above the words).
const markRaw = await sharp(logoSrc).extract({ left: 0, top: 0, width: meta.width, height: 1270 }).png().toBuffer();
const mark = await sharp(markRaw).trim().png().toBuffer();

// Same shape in another colour: keep the alpha, swap the colour.
async function recolor(buf, color) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) { data[i] = color.r; data[i + 1] = color.g; data[i + 2] = color.b; }
  return sharp(data, { raw: info }).png().toBuffer();
}

async function canvas(size, bg, image, fit) {
  const placed = await sharp(image).resize({ width: fit, height: fit, fit: "inside" }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: bg } })
    .composite([{ input: placed, gravity: "center" }]).png();
}
const save = async (path, pipeline) => { await pipeline.toFile(path); console.log(path.replace(root + "\\", "").replace(root + "/", "")); };

// App icon: the supplied square icon, flattened onto beige (its edge pixels are partly transparent).
await save(join(out, "icon-only.png"), sharp(iconSrc).flatten({ background: BEIGE }).resize(1024, 1024));
// Android adaptive icon. @capacitor/assets insets this layer by 16.7% on each side (to 2/3 size), so
// the mark is drawn at 750 of 1024 here and ends up about half the icon tall: as large as the round
// safe zone allows (its corners just reach the 66% circle that every launcher shape keeps).
await save(join(out, "icon-foreground.png"), await canvas(1024, CLEAR, mark, 750));
await save(join(out, "icon-background.png"), sharp({ create: { width: 1024, height: 1024, channels: 4, background: BEIGE } }).png());
// Launch screens: the full coral logo on beige.
await save(join(out, "splash.png"), await canvas(2732, BEIGE, logoSrc, 1100));
await save(join(out, "splash-dark.png"), await canvas(2732, BEIGE, logoSrc, 1100));

// Logos used inside the app.
await save(join(img, "logo-white.png"), sharp(await recolor(logoSrc, WHITE)).resize({ height: 600 }).png());
await save(join(img, "logo-coral.png"), sharp(logoSrc).resize({ height: 600 }).png());
await save(join(img, "mark-coral.png"), sharp(mark).resize({ height: 192 }).png());
