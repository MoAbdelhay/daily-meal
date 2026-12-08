// Interface languages. Text lives in lang/<code>.js; each file fills I18N.<code>.
// Recipes themselves (names, ingredients, steps) stay in English.
const I18N = {};
const LANGS = ["en", "es", "pt", "ar", "fr", "hi", "ur", "ru", "it", "de", "nl", "ja", "zh"];
const RTL_LANGS = new Set(["ar", "ur"]);
const LANG_KEY = "dailyMeal.lang";

let LANG = (() => {
  const saved = localStorage.getItem(LANG_KEY);
  if (LANGS.includes(saved)) return saved;
  for (const l of navigator.languages || [navigator.language]) {
    const base = String(l || "").slice(0, 2).toLowerCase();
    if (LANGS.includes(base)) return base;
  }
  return "en";
})();

// Locale for Intl APIs ("zh" alone is ambiguous; the app uses Simplified Chinese and Brazilian Portuguese).
const intlLocale = () => (LANG === "zh" ? "zh-CN" : LANG === "pt" ? "pt-BR" : LANG);

// t("home.found", { n: 12 }) → "12 found", in the current language, falling back to English.
function t(key, vars) {
  let s = I18N[LANG]?.[key] ?? I18N.en?.[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return s;
}

// "a, b and c" with the right word and punctuation for the language.
function listJoin(items) {
  try { return new Intl.ListFormat(intlLocale(), { type: "conjunction" }).format(items); }
  catch { return items.join(", "); }
}

// Fill every element marked in index.html.
function applyStaticText() {
  const root = document.documentElement;
  root.lang = LANG === "zh" ? "zh-Hans" : LANG === "pt" ? "pt-BR" : LANG;
  root.dir = RTL_LANGS.has(LANG) ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
}

// Recipe and ingredient names per language (lang/recipes/<code>.json), loaded only for the language in use.
// Cooking steps and amount lines are in a second, larger file (lang/recipes/<code>-steps.json).
const RECIPE_TR = {};
const STEP_TR = {};
async function loadStepTranslations(code) {
  if (code === "en" || STEP_TR[code]) return;
  try {
    const res = await fetch(`lang/recipes/${code}-steps.json`);
    if (res.ok) STEP_TR[code] = await res.json();
  } catch { /* offline or missing file: steps stay in English */ }
}
// Step n of a recipe / amount line k, in the current language when translated.
const stepText = (r, n) => STEP_TR[LANG]?.[r.id]?.s[n] || r.steps[n];
const amountText = (r, k) => STEP_TR[LANG]?.[r.id]?.i[k] || r.ingredients[k].t;
const hasStepTr = r => Boolean(STEP_TR[LANG]?.[r.id]?.s.some(Boolean));
async function loadRecipeTranslations(code) {
  if (code === "en" || RECIPE_TR[code]) return;
  try {
    const res = await fetch(`lang/recipes/${code}.json`);
    if (!res.ok) return;
    const d = await res.json();
    const ings = new Map(Object.entries(d.ingredients || {}));
    RECIPE_TR[code] = {
      names: new Map(Object.entries(d.names || {})),
      ings,
      // Typed in the user's language → the English name recipes use.
      rev: new Map([...ings].map(([en, tr]) => [tr.toLocaleLowerCase(), en])),
    };
  } catch { /* offline or missing file: names stay in English */ }
}
const recipeName = r => RECIPE_TR[LANG]?.names.get(r.id) || r.name;
const ingName = n => RECIPE_TR[LANG]?.ings.get(n) || n;
const ingFromLocal = s => RECIPE_TR[LANG]?.rev.get(s.toLocaleLowerCase());

const langListeners = [];
function setLang(code) {
  if (!LANGS.includes(code) || code === LANG) return;
  LANG = code;
  localStorage.setItem(LANG_KEY, code);
  applyStaticText();
  langListeners.forEach(fn => fn(code));
  loadRecipeTranslations(code).then(() => { if (LANG === code && RECIPE_TR[code]) langListeners.forEach(fn => fn(code)); })
    .then(() => loadStepTranslations(code)).then(() => { if (LANG === code && STEP_TR[code]) langListeners.forEach(fn => fn(code)); });
}
