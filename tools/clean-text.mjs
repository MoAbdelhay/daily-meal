// Cleans glitches the recipe sources left in the text: HTML entities ("&frac12;" → "½") and stray
// wiki markup. Used on the English recipe data and on the translations, so both read the same.
const NAMED = {
  frac12: "½", frac14: "¼", frac34: "¾", frac13: "⅓", frac23: "⅔", frac18: "⅛",
  mdash: "—", ndash: "–", times: "×", deg: "°", amp: "&", nbsp: " ", quot: '"', apos: "'",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", eacute: "é", egrave: "è", ntilde: "ñ",
};

// Some source steps begin with a stray "step 2 " label (the app numbers steps itself).
export const STEP_LABEL = /^step\s*\d+\s*[:.]?\s*/i;
// The same label as translators rendered it ("paso 2 ", "ステップ2 ", "第2步 ", "الخطوة 2 ").
const STEP_WORDS = "step|paso|passo|étape|etape|schritt|шаг|ステップ|手順|工程|步骤|步驟|第|الخطوة|خطوة|चरण|स्टेप|مرحلہ|قدم|مرحلة|passaggio|fase|stap";
const STEP_LABEL_TR = new RegExp(`^(?:${STEP_WORDS})\\s*\\d+\\s*[步歩]?\\s*[:.：:،-]?\\s*`, "iu");
export const stripStepLabel = s => s.replace(STEP_LABEL_TR, "");

export function cleanText(s) {
  return String(s)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+\d*);/gi, (m, name) => NAMED[name] ?? NAMED[name.toLowerCase()] ?? m)
    .replace(/\s*\{\{Recipe summary.*$/i, "")
    .replace(STEP_LABEL, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

// English lines that were broken in the source (spliced text, typos, a lost temperature unit),
// by their id in lang/src/steps/*.tsv → the corrected English.
export const FIXES = {
  7029: "You can use chicken broth in place of the chicken bouillon powder. Add 1/4 cup of broth followed by 2 teaspoons of cornstarch dissolved in 1 tablespoon of water, plus salt to taste.",
  7037: "Add the eggs back to the pan with the tomatoes. Stir-fry for about 2 minutes to heat through and combine. Taste, adding salt only if needed. Sprinkle with the green onions and serve with steamed rice.",
  24676: "Meanwhile, melt 1 TBSP butter (2 TBSP for 4 servings) in pan used for pork over medium-high heat. Add apple and season with salt and pepper. Cook, scraping up any browned bits from bottom of pan, until apple is slightly softened, 2-3 minutes. Add garlic; cook until fragrant, 30 seconds. Add 1/2 cup water (3/4 cup for 4), stock concentrate, and 1 1/2 tsp sugar (3 tsp for 4). Cook, stirring, until sauce has thickened and apple is very tender, 3-5 minutes. Season with salt and pepper.",
  27031: "Spread out the tofu on a cookie sheet and bake for 20–25 minutes at 170 °C. This releases the extra water from the tofu and dries it out to be able to absorb the marinade.",
};
