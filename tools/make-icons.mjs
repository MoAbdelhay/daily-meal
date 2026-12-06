// Turns the Daily Meal logo (assets/logo-source.png) into coral app icons and splash screens.
// @capacitor/assets then makes every Android and iOS size from them.
// Run: node tools/make-icons.mjs && npx capacitor-assets generate --android --ios
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "assets");
mkdirSync(out, { recursive: true });

const CORAL = { r: 0xF2, g: 0x6A, b: 0x4B };
const WHITE = { r: 0xFF, g: 0xFF, b: 0xFF };
const CREAM = { r: 0xFF, g: 0xF3, b: 0xDC, alpha: 1 };
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

// The source logo is one colour on a transparent background: keep its shape (alpha), swap the colour.
async function recolor(src, color, region) {
  let img = sharp(src);
  if (region) img = img.extract(region);
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) { data[i] = color.r; data[i + 1] = color.g; data[i + 2] = color.b; }
  return sharp(data, { raw: info }).png().toBuffer().then(b => sharp(b).trim().png().toBuffer());
}

const src = join(out, "logo-source.png");
const meta = await sharp(src).metadata();
// The "D" with knife and fork sits above y=3110; the words are below it.
const coralMark = await recolor(src, CORAL, { left: 0, top: 0, width: meta.width, height: 3110 });
const coralLogo = await recolor(src, CORAL);
const whiteLogo = await recolor(src, WHITE);

// Logos used inside the app itself.
mkdirSync(join(root, "img"), { recursive: true });
await sharp(coralLogo).resize({ height: 480 }).png().toFile(join(root, "img", "logo-coral.png"));
await sharp(whiteLogo).resize({ height: 480 }).png().toFile(join(root, "img", "logo-white.png"));
await sharp(coralMark).resize({ height: 192 }).png().toFile(join(root, "img", "mark-coral.png"));

// Place an image centred on a square canvas, scaled to fit inside `fit` pixels.
async function canvas(size, bg, img, fit) {
  const placed = await sharp(img).resize({ width: fit, height: fit, fit: "inside" }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: bg } })
    .composite([{ input: placed, gravity: "center" }]).png();
}

const save = async (name, pipeline) => { await pipeline.toFile(join(out, name)); console.log("assets/" + name); };

// iOS icon and Android legacy icon: coral D on cream.
await save("icon-only.png", await canvas(1024, CREAM, coralMark, 640));
// Android adaptive icon: the D kept inside the safe zone, cream layer behind it.
await save("icon-foreground.png", await canvas(1024, CLEAR, coralMark, 470));
await save("icon-background.png", sharp({ create: { width: 1024, height: 1024, channels: 4, background: CREAM } }).png());
// Launch screen: the full coral logo on cream.
await save("splash.png", await canvas(2732, CREAM, coralLogo, 1000));
await save("splash-dark.png", await canvas(2732, CREAM, coralLogo, 1000));
