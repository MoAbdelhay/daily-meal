// Interface languages. Text lives in lang/<code>.js; each file fills I18N.<code>.
// Recipes themselves (names, ingredients, steps) stay in English.
const I18N = {};
const LANGS = ["en", "ar", "fr", "hi", "ur", "ru", "it", "de", "nl", "ja", "zh"];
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

// Locale for Intl APIs ("zh" alone is ambiguous; the app uses Simplified Chinese).
const intlLocale = () => (LANG === "zh" ? "zh-CN" : LANG);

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
  root.lang = LANG === "zh" ? "zh-Hans" : LANG;
  root.dir = RTL_LANGS.has(LANG) ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
}

const langListeners = [];
function setLang(code) {
  if (!LANGS.includes(code) || code === LANG) return;
  LANG = code;
  localStorage.setItem(LANG_KEY, code);
  applyStaticText();
  langListeners.forEach(fn => fn(code));
}
