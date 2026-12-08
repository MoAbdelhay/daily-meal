// Daily Meal — recommends recipes from the ingredients you have.
// Data: RECIPES (data/recipes.js), ALLERGENS / ALIASES / isStaple (ingredients.js),
//       detectAction / detectTimer / cookScene / COOK_ACTIONS (animations.js).

const STORAGE_KEY = "dailyMeal.state.v1";
const PAGE = 20;
const $ = id => document.getElementById(id);

const state = loadState();
let homeLimit = PAGE;
let exploreLimit = PAGE;
const explore = { query: "", cuisine: null };
let currentRecipe = null;
let currentView = null;
let inAppNavigations = 0;
const scrollMemory = {};

const els = {
  views: {
    splash: $("view-splash"), home: $("view-home"), explore: $("view-explore"), saved: $("view-saved"),
    detail: $("view-detail"), cook: $("view-cook"), allergies: $("view-allergies"), plan: $("view-plan")
  },
  tabbar: $("tabbar"),
  getStarted: $("get-started"),
  form: $("ingredient-form"), input: $("ingredient-input"), datalist: $("ingredient-options"),
  kitchenSummary: $("kitchen-summary"), chips: $("pantry-chips"), clear: $("clear-pantry"),
  forYou: $("for-you"), forYouRow: $("for-you-row"), forYouSub: $("for-you-sub"),
  historyCount: $("history-count"), historyClear: $("history-clear"),
  quickWrap: $("quick-wrap"), quick: $("quick-add"), categories: $("categories"), cuisineRow: $("cuisine-row"),
  allergyCount: $("allergy-count"), allergyBanner: $("allergy-banner"),
  resultsTitle: $("results-title"), summary: $("results-summary"), results: $("results"), more: $("more-results"),
  exploreForm: $("explore-form"), exploreInput: $("explore-input"), exploreSub: $("explore-sub"),
  exploreCuisineBar: $("explore-cuisine-bar"), exploreCuisineName: $("explore-cuisine-name"),
  exploreClearCuisine: $("explore-clear-cuisine"), cuisineGrid: $("cuisine-grid"),
  exploreResults: $("explore-results"), exploreMore: $("explore-more"),
  savedResults: $("saved-results"),
  detailBody: $("detail-body"), detailMatch: $("detail-match"), startCooking: $("start-cooking"),
  share: $("share-recipe"), save: $("save-recipe"),
  cookRecipe: $("cook-recipe"), cookCount: $("cook-count"), cookBar: $("cook-progress-bar"),
  cookStage: $("cook-stage"), cookScene: $("cook-scene"), cookAction: $("cook-action"),
  cookText: $("cook-text"), cookTip: $("cook-tip"), cookPrev: $("cook-prev"), cookNext: $("cook-next"),
  cookClose: $("cook-close"), cookTimer: $("cook-timer"), cookTimerDisplay: $("cook-timer-display"),
  cookTimerBtn: $("cook-timer-btn"), cookTimerReset: $("cook-timer-reset"), confetti: $("confetti"),
  allergenGrid: $("allergen-grid"), avoidForm: $("avoid-form"), avoidInput: $("avoid-input"),
  avoidChips: $("avoid-chips"), impact: $("allergy-impact"),
  openFilters: $("open-filters"), sheet: $("filter-sheet"), staples: $("staples-toggle"),
  missing: $("missing-filter"), timeFilter: $("time-filter"), kcalFilter: $("kcal-filter"), sortFilter: $("sort-filter"), toast: $("toast"),
  prefGrid: $("pref-grid"), planGrid: $("plan-grid"), tabDietCount: $("tab-diet-count")
};

// ---------- Static data ----------

const TYPES = [
  { id: "all", emoji: "🍽️" }, { id: "Breakfast", emoji: "🍳" }, { id: "Main", emoji: "🍛" },
  { id: "Soup", emoji: "🍲" }, { id: "Salad", emoji: "🥗" }, { id: "Side", emoji: "🥔" },
  { id: "Snack", emoji: "🥟" }, { id: "Dessert", emoji: "🍰" }, { id: "Bread", emoji: "🍞" },
  { id: "Drink", emoji: "🥤" }, { id: "Sauce", emoji: "🫙" }
].filter(t => t.id === "all" || RECIPES.some(r => r.type === t.id));

const FLAGS = {
  American: "🇺🇸", British: "🇬🇧", Canadian: "🇨🇦", Chinese: "🇨🇳", Croatian: "🇭🇷", Dutch: "🇳🇱", Egyptian: "🇪🇬",
  Filipino: "🇵🇭", French: "🇫🇷", Greek: "🇬🇷", Indian: "🇮🇳", Irish: "🇮🇪", Italian: "🇮🇹", Jamaican: "🇯🇲",
  Japanese: "🇯🇵", Kenyan: "🇰🇪", Malaysian: "🇲🇾", Mexican: "🇲🇽", Moroccan: "🇲🇦", Polish: "🇵🇱", Portuguese: "🇵🇹",
  Russian: "🇷🇺", Spanish: "🇪🇸", Thai: "🇹🇭", Tunisian: "🇹🇳", Turkish: "🇹🇷", Ukrainian: "🇺🇦", Vietnamese: "🇻🇳",
  Argentinian: "🇦🇷", Algerian: "🇩🇿", Australian: "🇦🇺", Venezuelan: "🇻🇪", Norwegian: "🇳🇴", Syrian: "🇸🇾",
  Uruguayan: "🇺🇾", Slovak: "🇸🇰", "Saudi Arabian": "🇸🇦", Afghan: "🇦🇫", Lebanese: "🇱🇧", Persian: "🇮🇷",
  Korean: "🇰🇷", Indonesian: "🇮🇩", German: "🇩🇪", Hungarian: "🇭🇺", Brazilian: "🇧🇷", Peruvian: "🇵🇪",
  Nigerian: "🇳🇬", Ethiopian: "🇪🇹", Pakistani: "🇵🇰", Swedish: "🇸🇪", Danish: "🇩🇰", Finnish: "🇫🇮",
  Austrian: "🇦🇹", Swiss: "🇨🇭", Belgian: "🇧🇪", Czech: "🇨🇿", Romanian: "🇷🇴", Bulgarian: "🇧🇬", Serbian: "🇷🇸",
  Iraqi: "🇮🇶", Cuban: "🇨🇺", "Puerto Rican": "🇵🇷", Colombian: "🇨🇴", Chilean: "🇨🇱",
  Ghanaian: "🇬🇭", "South African": "🇿🇦", "Sri Lankan": "🇱🇰", Nepalese: "🇳🇵", Bangladeshi: "🇧🇩",
  Singaporean: "🇸🇬", Taiwanese: "🇹🇼", Icelandic: "🇮🇸", Georgian: "🇬🇪", Armenian: "🇦🇲", Burmese: "🇲🇲",
  Cambodian: "🇰🇭", Laotian: "🇱🇦", Mongolian: "🇲🇳", Tibetan: "🏔️", Bosnian: "🇧🇦", Slovenian: "🇸🇮",
  Lithuanian: "🇱🇹", Latvian: "🇱🇻", Estonian: "🇪🇪", Belarusian: "🇧🇾", Albanian: "🇦🇱", Maltese: "🇲🇹",
  Cypriot: "🇨🇾", Jordanian: "🇯🇴", Palestinian: "🇵🇸", Yemeni: "🇾🇪", Emirati: "🇦🇪", Kuwaiti: "🇰🇼",
  Somali: "🇸🇴", Sudanese: "🇸🇩", Ugandan: "🇺🇬", Tanzanian: "🇹🇿", Zimbabwean: "🇿🇼", Cameroonian: "🇨🇲",
  Senegalese: "🇸🇳", Ivorian: "🇨🇮", Malagasy: "🇲🇬", Mauritian: "🇲🇺", Haitian: "🇭🇹", Dominican: "🇩🇴",
  Trinidadian: "🇹🇹", Barbadian: "🇧🇧", Guatemalan: "🇬🇹", Salvadoran: "🇸🇻", Honduran: "🇭🇳", Nicaraguan: "🇳🇮",
  "Costa Rican": "🇨🇷", Panamanian: "🇵🇦", Ecuadorian: "🇪🇨", Bolivian: "🇧🇴", Paraguayan: "🇵🇾",
  Hawaiian: "🌺", Cajun: "🇺🇸", Jewish: "✡️", Scandinavian: "🇸🇪", Nordic: "🇳🇴", Caribbean: "🏝️",
  "Middle Eastern": "🕌", Mediterranean: "🫒", African: "🌍", Asian: "🌏", European: "🇪🇺",
  "Latin American": "🌎", "South American": "🌎", "Central American": "🌎", "North American": "🌎",
  "Southeast Asian": "🌏", "East Asian": "🌏", "South Asian": "🌏", "West African": "🌍", "East African": "🌍",
  "North African": "🌍", "Southern African": "🌍", "Eastern European": "🇪🇺", "Western European": "🇪🇺",
  "Central European": "🇪🇺", "Southern European": "🇪🇺", "Northern European": "🇪🇺", Balkan: "🇪🇺",
  "Central Asian": "🌏", Oceanian: "🌏", "Pacific Islander": "🌺", "New Zealand": "🇳🇿", Kiwi: "🇳🇿",
  Rwandan: "🇷🇼", Antiguan: "🇦🇬", Aruban: "🇦🇼", Libyan: "🇱🇾", Botswanan: "🇧🇼", Gambian: "🇬🇲", Zambian: "🇿🇲",
  Angolan: "🇦🇴", Caymanian: "🇰🇾", Chadian: "🇹🇩", Azerbaijani: "🇦🇿", Liberian: "🇱🇷", Togolese: "🇹🇬", Bahamian: "🇧🇸",
  Surinamese: "🇸🇷", Malawian: "🇲🇼", Andorran: "🇦🇩", "Native American": "🪶"
};
const flag = c => FLAGS[c] || "🌐";

// Two-letter country code from a flag emoji ("🇮🇹" → "it"), or null for region emoji like 🌍.
function flagCode(c) {
  const chars = [...(FLAGS[c] || "")].map(ch => ch.codePointAt(0) - 0x1F1E6);
  return chars.length === 2 && chars.every(n => n >= 0 && n < 26)
    ? String.fromCharCode(97 + chars[0], 97 + chars[1]) : null;
}
// A real flag picture (img/flags, bundled) where the cuisine has a country flag; emoji otherwise.
function flagArt(c, cls = "flag-img") {
  const code = flagCode(c);
  return code
    ? `<img class="${cls}" src="img/flags/${code}.svg" alt="" loading="lazy" decoding="async">`
    : `<span class="flag-emoji">${flag(c)}</span>`;
}

// Cuisine names in the current language: country cuisines use the country's name from Intl
// ("Sudanese" → "السودان"), regions use the lang files; anything else stays in English.
const cuisineNameCache = new Map();
function cuisineName(c) {
  if (LANG === "en") return c;
  const key = `${LANG}|${c}`;
  if (cuisineNameCache.has(key)) return cuisineNameCache.get(key);
  let name = c;
  if (I18N.en[`region.${c}`]) name = t(`region.${c}`);
  else {
    const chars = [...(FLAGS[c] || "")].map(ch => ch.codePointAt(0) - 0x1F1E6);
    if (chars.length === 2 && chars.every(n => n >= 0 && n < 26) && !["Scandinavian", "Nordic", "Cajun"].includes(c)) {
      const code = String.fromCharCode(65 + chars[0], 65 + chars[1]);
      try { if (code !== "EU") name = new Intl.DisplayNames([intlLocale()], { type: "region" }).of(code) || c; } catch { /* keep English */ }
    }
  }
  cuisineNameCache.set(key, name);
  return name;
}
const typeName = type => t(`typeOne.${type}`);
const dietName = d => t(`diet.${d.id}.name`);
const allergenName = a => t(`allergen.${a.id}`);

// Pre-compute per-recipe lookup data once.
for (const r of RECIPES) {
  r._ings = [...new Set(r.ingredients.map(i => i.n))];
  // Diet & allergy checks also read the full ingredient lines ("2 cups chicken stock").
  r._diet = [...new Set([...r._ings, ...r.ingredients.map(i => i.t.toLowerCase())])];
  r._name = r.name.toLowerCase();
  r._search = `${r.name} ${r.cuisine} ${r.type} ${r._ings.join(" ")}`.toLowerCase();
}

const CUISINE_COUNTS = RECIPES.reduce((m, r) => (m[r.cuisine] = (m[r.cuisine] || 0) + 1, m), {});
// Featured cuisines lead every cuisine list and the Popular Recipes list; the rest follow by recipe count.
const FEATURED_CUISINES = ["Italian", "American"];
const featuredRank = c => { const i = FEATURED_CUISINES.indexOf(c); return i < 0 ? FEATURED_CUISINES.length : i; };
const CUISINES = Object.keys(CUISINE_COUNTS).sort((a, b) =>
  featuredRank(a) - featuredRank(b) || CUISINE_COUNTS[b] - CUISINE_COUNTS[a] || a.localeCompare(b));

const INGREDIENT_COUNTS = {};
for (const r of RECIPES) for (const n of r._ings) INGREDIENT_COUNTS[n] = (INGREDIENT_COUNTS[n] || 0) + 1;
const KNOWN_INGREDIENTS = new Set(Object.keys(INGREDIENT_COUNTS));
const QUICK_PICKS = ["egg", "chicken", "rice", "pasta", "tomato", "onion", "garlic", "potato", "cheese", "milk", "bread", "lemon", "butter", "carrot"];
const SOURCE_RANK = { house: 0, mealdb: 1, wikibooks: 2 };
const ACTION_EMOJI = { chop: "🔪", whisk: "🥣", blend: "🌀", knead: "🫓", bake: "🔥", grill: "♨️", fry: "🍳", boil: "🫕", mix: "🥄", pour: "🫗", season: "🧂", chill: "❄️", serve: "🍽️" };

// ---------- State ----------

function loadState() {
  const fallback = { pantry: [], useStaples: true, maxMissing: "2", maxTime: "any", maxKcal: "any", sort: "best", type: "all", cuisine: "all",
    diets: [], allergies: [], avoid: [], saved: [], history: [], seenSplash: false };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.pantry)) {
      const s = { ...fallback, ...saved };
      for (const k of ["diets", "allergies", "avoid", "saved", "pantry", "history"]) if (!Array.isArray(s[k])) s[k] = [];
      delete s.category;
      return s;
    }
  } catch { /* ignore corrupt storage */ }
  return fallback;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  resetCaches();
}

// ---------- Text helpers ----------

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const listText = items => listJoin(items);
const fmt = n => n.toLocaleString("en-US");

const wordRes = new Map();
function containsWord(text, word) {
  let re = wordRes.get(word);
  if (!re) {
    re = new RegExp(`(^|[^a-z])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`);
    wordRes.set(word, re);
  }
  return re.test(text);
}

function singular(word) {
  if (word.length < 4 || /(ss|us|is)$/.test(word)) return word;
  if (/ies$/.test(word)) return word.slice(0, -3) + "y";
  if (/(tomato|potato|mango)es$/.test(word)) return word.slice(0, -2);
  if (/(ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  if (/s$/.test(word)) return word.slice(0, -1);
  return word;
}

// User input → the ingredient name recipes use ("Tomatoes" → "tomato").
function normalize(raw) {
  const s = raw.toLowerCase().trim().replace(/\s+/g, " ");
  if (!s) return "";
  if (ALIASES[s]) return ALIASES[s];
  const local = QUICK_PICKS.find(p => t(`ing.${p}`).toLowerCase() === s) || ingFromLocal(s);
  if (local) return local;
  if (KNOWN_INGREDIENTS.has(s)) return s;
  const words = s.split(" ");
  words[words.length - 1] = singular(words[words.length - 1]);
  const single = words.join(" ");
  return ALIASES[single] || single;
}

// ---------- Matching ----------

// Ingredients made *from* something else: having "chicken" doesn't give you "chicken stock".
const DERIVED = /(^| )(stock|broth|powder|sauce|paste|extract|essence|oil|butter|milk|vinegar|seasoning|flake|syrup|liqueur|wine|flour|cube|granule|jam|jelly|ketchup|cordial|crisp|cream)$/;

let haveCache = new Map();
let blockCache = new Map();
let dietCache = new Map();
let blockGroups = null;
function resetCaches() { haveCache = new Map(); blockCache = new Map(); dietCache = new Map(); blockGroups = null; }

// Remove excepted phrases first, then look for the group's words in what's left:
// "chicken and vegetable stock" → "chicken and " still contains chicken;
// "peanut butter" → "" no longer counts as dairy butter.
function withoutExceptions(n, except) {
  let s = n;
  for (const e of except) if (s.includes(e)) s = s.split(e).join(" ");
  return s;
}

function inGroup(n, g) {
  const s = withoutExceptions(n, g.except);
  return g.terms.some(t => s === t || containsWord(s, t));
}

// Does a recipe fit one diet (preference = ingredient rules, plan = nutrition rules)?
const fitsOneCache = new Map();
function fitsDiet(r, diet) {
  const key = `${diet.id}|${r.id}`;
  if (fitsOneCache.has(key)) return fitsOneCache.get(key);
  let ok = true;
  // The recipe name counts too ("Chicken Fingers" is never vegetarian, even if a list forgets the chicken).
  if (diet.avoid) ok = ![...r._diet, r._name].some(n => diet.avoid.some(g => inGroup(n, g)));
  if (ok && diet.fits) ok = diet.fits(r);
  fitsOneCache.set(key, ok);
  return ok;
}

// Does a recipe fit every diet the user picked?
function fitsDiets(r) {
  if (!state.diets.length) return true;
  if (dietCache.has(r.id)) return dietCache.get(r.id);
  const ok = DIETS.filter(d => state.diets.includes(d.id)).every(d => fitsDiet(r, d));
  dietCache.set(r.id, ok);
  return ok;
}

function userHas(n) {
  if (haveCache.has(n)) return haveCache.get(n);
  const derived = n.match(DERIVED);
  const result = state.pantry.some(item => {
    if (item === n || containsWord(item, n)) return true;            // "cheddar cheese" covers "cheese"
    if (!containsWord(n, item)) return false;                         // "chicken" vs "chicken breast"
    return !derived || containsWord(item, derived[2]);                // but not "chicken stock"
  });
  haveCache.set(n, result);
  return result;
}

function getBlockGroups() {
  if (blockGroups) return blockGroups;
  blockGroups = ALLERGENS.filter(a => state.allergies.includes(a.id)).map(a => ({ terms: a.terms, except: a.except, custom: false }));
  if (state.avoid.length) blockGroups.push({ terms: state.avoid, except: [], custom: true });
  return blockGroups;
}

function isBlocked(n) {
  if (blockCache.has(n)) return blockCache.get(n);
  const result = getBlockGroups().some(g => {
    const s = withoutExceptions(n, g.except);
    return g.terms.some(t => s === t || containsWord(s, t) || (g.custom && containsWord(t, n)));
  });
  blockCache.set(n, result);
  return result;
}

function analyze(r) {
  const staples = [], have = [], missing = [], unsafe = [];
  for (const n of r._ings) {
    if (isBlocked(n)) unsafe.push(n);
    if (state.useStaples && isStaple(n)) staples.push(n);
    else if (userHas(n)) have.push(n);
    else missing.push(n);
  }
  if (getBlockGroups().length) {
    for (const i of r.ingredients) {
      if (!unsafe.includes(i.n) && isBlocked(i.t.toLowerCase())) unsafe.push(i.n);
    }
  }
  const needed = have.length + missing.length;
  const offDiet = !fitsDiets(r);
  return { recipe: r, staples, have, missing, unsafe, offDiet, ok: !unsafe.length && !offDiet,
    match: needed ? have.length / needed : 1 };
}

const fitsTime = r => (state.maxTime === "any" || r.time <= Number(state.maxTime)) &&
  (state.maxKcal === "any" || r.kcal <= Number(state.maxKcal));

// Popular list: featured cuisines' dishes (with photos) first, alternating Italian, American, Italian…
function featuredFirst(list) {
  const groups = FEATURED_CUISINES.map(c => list.filter(a => a.recipe.cuisine === c && a.recipe.photo));
  const lead = [];
  for (let i = 0; groups.some(g => i < g.length); i++) for (const g of groups) if (g[i]) lead.push(g[i]);
  const used = new Set(lead);
  return [...lead, ...list.filter(a => !used.has(a))];
}

// "Sort by" choice: best match keeps each list's own ranking; calories and time sort low to high.
const SORTS = ["best", "kcal", "time"];
function applySort(list) {
  if (state.sort === "kcal") return [...list].sort((a, b) => a.recipe.kcal - b.recipe.kcal || a.recipe.time - b.recipe.time);
  if (state.sort === "time") return [...list].sort((a, b) => a.recipe.time - b.recipe.time || a.recipe.kcal - b.recipe.kcal);
  return list;
}

// Home list: returns { list, hidden } where hidden = removed for allergies.
function recommendations() {
  const pool = RECIPES
    .filter(r => state.type === "all" || r.type === state.type)
    .filter(r => state.cuisine === "all" || r.cuisine === state.cuisine)
    .filter(fitsTime)
    .map(analyze);

  if (!state.pantry.length) {
    const safe = pool.filter(a => a.ok);
    safe.sort((a, b) =>
      (a.recipe.photo ? 0 : 1) - (b.recipe.photo ? 0 : 1) ||
      SOURCE_RANK[a.recipe.src] - SOURCE_RANK[b.recipe.src] ||
      a.recipe.name.localeCompare(b.recipe.name));
    return { list: applySort(featuredFirst(safe)), hidden: pool.length - safe.length };
  }

  const candidates = pool
    .filter(a => a.have.length > 0)
    .filter(a => state.maxMissing === "any" || a.missing.length <= Number(state.maxMissing));
  const safe = candidates.filter(a => a.ok);
  safe.sort((a, b) =>
    a.missing.length - b.missing.length || b.match - a.match ||
    b.have.length - a.have.length || (a.recipe.photo ? 0 : 1) - (b.recipe.photo ? 0 : 1) ||
    a.recipe.time - b.recipe.time);
  return { list: applySort(safe), hidden: candidates.length - safe.length };
}

// ---------- Shared UI ----------

function photoHtml(recipe, className = "") {
  if (!recipe.photo) return `<span class="photo-fallback">${recipe.emoji}</span>`;
  return `<img class="${className}" src="${escapeHtml(recipe.photo)}" alt="${escapeHtml(recipeName(recipe))}" loading="lazy" decoding="async"
    onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'photo-fallback',textContent:'${recipe.emoji}'}))">`;
}

function photoSource(recipe) {
  const url = recipe.photo || "";
  const commons = url.match(/\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)\//);
  if (commons) return { label: "Wikimedia Commons", href: `https://commons.wikimedia.org/wiki/File:${commons[1]}` };
  const wb = url.match(/Special:FilePath\/([^?]+)/);
  if (wb) return { label: "Wikibooks", href: `https://en.wikibooks.org/wiki/File:${wb[1]}` };
  if (url.includes("themealdb.com")) return { label: "TheMealDB", href: "https://www.themealdb.com/" };
  return null;
}

function chip(label, onRemove, extraClass = "") {
  const el = document.createElement("span");
  el.className = `chip ${extraClass}`.trim();
  el.textContent = label;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute("aria-label", t("common.remove", { x: label }));
  btn.textContent = "×";
  btn.addEventListener("click", onRemove);
  el.append(btn);
  return el;
}

let toastTimer;
function toast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2400);
}

function placeholder(emoji, text) {
  return `<div class="placeholder glass"><div class="placeholder-emoji">${emoji}</div><p>${text}</p></div>`;
}

function renderCard(a, { showMatch = state.pantry.length > 0 } = {}) {
  const { recipe, missing, match, unsafe, offDiet } = a;
  const card = document.createElement("article");
  card.className = "food-card glass";
  card.tabIndex = 0;
  card.setAttribute("role", "link");
  card.setAttribute("aria-label", recipeName(recipe));

  let badge = "";
  if (unsafe.length) badge = `<span class="food-badge warn glass">${escapeHtml(t("card.contains", { x: ingName(unsafe[0]) }))}</span>`;
  else if (offDiet) badge = `<span class="food-badge warn glass">${t("card.notDiet")}</span>`;
  else if (showMatch) badge = missing.length === 0
    ? `<span class="food-badge ready glass">${t("card.ready")}</span>`
    : `<span class="food-badge partial glass">${t("card.missing", { n: missing.length })}</span>`;

  const right = showMatch
    ? `<div class="food-pct">${Math.round(match * 100)}<small>%</small></div><div class="food-rating"><b>★</b> ${t("card.match")}</div>`
    : `<div class="food-pct">${recipe._ings.length}</div><div class="food-rating">${t("card.ingredients")}</div>`;

  card.innerHTML = `
    <div class="food-img">
      ${photoHtml(recipe, "food-photo")}
      ${badge}
      <span class="food-time glass">⏱ ${t("card.min", { n: recipe.time })}</span>
      <span class="food-kcal glass">🔥 ${recipe.kcal} ${t("detail.kcal")}</span>
      ${recipe.video ? `<span class="food-video glass" title="${t("card.video")}">▶</span>` : ""}
    </div>
    <div class="food-info">
      <div>
        <h3 class="serif">${escapeHtml(recipeName(recipe))}</h3>
        <div class="food-sub"><span class="flag-i">${flag(recipe.cuisine)}</span> ${escapeHtml(cuisineName(recipe.cuisine))} · ${typeName(recipe.type)}</div>
      </div>
      <div class="food-right">${right}</div>
    </div>
    ${showMatch && missing.length && a.ok ? `<div class="food-missing">${escapeHtml(t("card.need", { list: missing.slice(0, 4).map(ingName).join(", ") + (missing.length > 4 ? "…" : "") }))}</div>` : ""}`;

  const open = () => go(`recipe/${recipe.id}`);
  card.addEventListener("click", open);
  card.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
  });
  return card;
}

// ---------- Home ----------

function addIngredients(text) {
  for (const item of text.split(",").map(normalize).filter(Boolean)) {
    if (!state.pantry.includes(item)) state.pantry.push(item);
  }
  homeLimit = PAGE;
  saveState();
  renderHome();
}

function renderHome() {
  const { list, hidden } = recommendations();
  const ready = state.pantry.length ? list.filter(a => a.missing.length === 0).length : 0;
  els.kitchenSummary.textContent = state.pantry.length
    ? t("home.summaryPantry", { n: state.pantry.length, ready: fmt(ready) })
    : t("home.summaryEmpty", { n: fmt(RECIPES.length) });

  renderAllergyBadge();
  const labels = allergyLabels();
  els.allergyBanner.hidden = !labels.length;
  if (labels.length) {
    els.allergyBanner.innerHTML = `<span>🥗 ${escapeHtml(t("home.yourDiet", { list: listText(labels) }))}</span>`;
    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = t("common.edit");
    edit.addEventListener("click", () => go("allergies"));
    els.allergyBanner.append(edit);
  }

  els.chips.replaceChildren(...state.pantry.map(item =>
    chip(ingName(item), () => {
      state.pantry = state.pantry.filter(p => p !== item);
      homeLimit = PAGE;
      saveState();
      renderHome();
    }, isBlocked(item) ? "warn" : "")
  ));
  els.clear.hidden = !state.pantry.length;

  const picks = QUICK_PICKS.filter(p => !state.pantry.includes(p) && !isBlocked(p));
  els.quickWrap.hidden = !picks.length;
  els.quick.replaceChildren(...picks.map(p => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quick glass";
    btn.textContent = `+ ${t(`ing.${p}`)}`;
    btn.addEventListener("click", () => addIngredients(p));
    return btn;
  }));

  const typeLabel = id => t(`type.${id}`);
  els.categories.replaceChildren(...TYPES.map(t => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cat";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(state.type === t.id));
    btn.innerHTML = `<span class="cat-icon glass">${t.emoji}</span>${typeLabel(t.id)}`;
    btn.addEventListener("click", () => { state.type = t.id; homeLimit = PAGE; saveState(); renderHome(); });
    return btn;
  }));

  const rowCuisines = ["all", ...CUISINES.slice(0, 14)];
  if (state.cuisine !== "all" && !rowCuisines.includes(state.cuisine)) rowCuisines.splice(1, 0, state.cuisine);
  els.cuisineRow.replaceChildren(...rowCuisines.map(c => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cuisine-chip glass";
    btn.setAttribute("aria-pressed", String(state.cuisine === c));
    btn.innerHTML = c === "all"
      ? `<span class="flag">🌍</span>${t("common.all")}`
      : `<span class="flag">${flag(c)}</span>${escapeHtml(cuisineName(c))}`;
    btn.addEventListener("click", () => { state.cuisine = c; homeLimit = PAGE; saveState(); renderHome(); });
    return btn;
  }));

  const where = state.cuisine === "all" ? "" : cuisineName(state.cuisine);
  els.resultsTitle.textContent = state.pantry.length
    ? (where ? t("home.recommendedIn", { cuisine: where }) : t("home.recommended"))
    : (where ? t("home.popularIn", { cuisine: where }) : t("home.popular"));
  const parts = [];
  if (list.length) parts.push(t("home.found", { n: fmt(list.length) }));
  if (hidden) parts.push(t("home.hidden", { n: fmt(hidden) }));
  els.summary.textContent = parts.join(" · ");

  if (!list.length) {
    renderForYou();
    els.results.innerHTML = placeholder("🤔", t(hidden ? "home.noMatchDiet" : "home.noMatch"));
    els.more.hidden = true;
    return;
  }
  renderForYou();
  els.results.replaceChildren(...list.slice(0, homeLimit).map(a => renderCard(a)));
  els.more.hidden = list.length <= homeLimit;
  els.more.textContent = t("common.showMoreLeft", { n: fmt(list.length - homeLimit) });
}

// ---------- Explore ----------

// Search matches English and, when loaded, the translated recipe and ingredient names.
const searchCache = new Map();
function searchText(r) {
  if (LANG === "en" || !RECIPE_TR[LANG]) return r._search;
  const key = `${LANG}|${r.id}`;
  let text = searchCache.get(key);
  if (!text) {
    text = `${r._search} ${recipeName(r)} ${cuisineName(r.cuisine)} ${r._ings.map(ingName).join(" ")}`.toLocaleLowerCase();
    searchCache.set(key, text);
  }
  return text;
}

function renderExplore() {
  const browsing = !explore.query && !explore.cuisine;
  els.cuisineGrid.hidden = !browsing;
  els.exploreCuisineBar.hidden = !explore.cuisine;
  els.exploreCuisineName.innerHTML = explore.cuisine ? `${flagArt(explore.cuisine, "flag-img small")} ${escapeHtml(cuisineName(explore.cuisine))}` : "";
  els.exploreSub.textContent = t("explore.sub", { n: fmt(RECIPES.length), c: CUISINES.length });

  if (browsing) {
    els.exploreResults.replaceChildren();
    els.exploreMore.hidden = true;
    els.cuisineGrid.replaceChildren(...CUISINES.map(c => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cuisine-tile glass";
      btn.innerHTML = `<span class="tile-flag">${flagArt(c)}</span><span class="tile-name">${escapeHtml(cuisineName(c))}</span><span class="tile-count">${t("explore.tileCount", { n: CUISINE_COUNTS[c] })}</span>`;
      btn.addEventListener("click", () => { explore.cuisine = c; exploreLimit = PAGE; renderExplore(); window.scrollTo({ top: 0 }); });
      return btn;
    }));
    return;
  }

  const tokens = explore.query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const pool = RECIPES
    .filter(r => !explore.cuisine || r.cuisine === explore.cuisine)
    .filter(r => { const text = searchText(r); return tokens.every(tok => text.includes(tok)); })
    .map(analyze);
  const safe = pool.filter(a => a.ok);
  const hidden = pool.length - safe.length;
  const q = tokens.join(" ");
  safe.sort((a, b) =>
    (q && a.recipe.name.toLowerCase().includes(q) ? 0 : 1) - (q && b.recipe.name.toLowerCase().includes(q) ? 0 : 1) ||
    (a.recipe.photo ? 0 : 1) - (b.recipe.photo ? 0 : 1) || a.recipe.name.localeCompare(b.recipe.name));

  if (!safe.length) {
    els.exploreResults.innerHTML = placeholder("🔎", escapeHtml(q
      ? t(hidden ? "explore.noneDietFor" : "explore.noneFor", { q })
      : t(hidden ? "explore.noneDiet" : "explore.none")));
    els.exploreMore.hidden = true;
    return;
  }
  const head = document.createElement("p");
  head.className = "results-note";
  head.textContent = hidden
    ? t("explore.countHidden", { n: fmt(safe.length), h: fmt(hidden) })
    : t("explore.count", { n: fmt(safe.length) });
  const sorted = applySort(safe);
  els.exploreResults.replaceChildren(head, sortRow(), ...sorted.slice(0, exploreLimit).map(a => renderCard(a)));
  els.exploreMore.hidden = sorted.length <= exploreLimit;
  els.exploreMore.textContent = t("common.showMoreLeft", { n: fmt(sorted.length - exploreLimit) });
}

// Sort buttons above Explore results (the same setting as in the Filters sheet).
function sortRow() {
  const row = document.createElement("div");
  row.className = "sort-row";
  row.setAttribute("role", "radiogroup");
  row.setAttribute("aria-label", t("filters.sort"));
  row.append(Object.assign(document.createElement("span"), { className: "sort-label", textContent: t("filters.sort") }));
  for (const id of SORTS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sort-chip glass";
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(state.sort === id));
    btn.textContent = t(`sort.${id}`);
    btn.addEventListener("click", () => { state.sort = id; exploreLimit = PAGE; homeLimit = PAGE; saveState(); renderExplore(); });
    row.append(btn);
  }
  return row;
}

// ---------- For You ----------

function renderForYou() {
  const { warm, items } = suggestMeals(10);
  els.forYou.hidden = !items.length;
  els.forYouSub.textContent = t(warm ? "fy.sub" : "fy.subNew");
  els.forYouRow.replaceChildren(...items.map(({ a, reason }) => {
    const r = a.recipe;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "fy-card glass";
    card.innerHTML = `
      <div class="fy-img">${photoHtml(r)}<span class="food-kcal glass">🔥 ${r.kcal} ${t("detail.kcal")}</span></div>
      <div class="fy-body">
        <span class="fy-reason">✨ ${escapeHtml(reason)}</span>
        <strong class="fy-name serif">${escapeHtml(recipeName(r))}</strong>
        <span class="fy-meta"><span class="flag-i">${flag(r.cuisine)}</span> ${escapeHtml(cuisineName(r.cuisine))} · ${t("card.min", { n: r.time })}</span>
      </div>`;
    card.addEventListener("click", () => go(`recipe/${r.id}`));
    return card;
  }));
}

// "Had this meal?" rating on each recipe; ratings teach the suggestions.
function rateRow(recipe) {
  const rating = mealRating(recipe.id);
  return `<div class="rate-row glass" data-rate-for="${recipe.id}">
      <span class="rate-q">${t("rate.q")}</span>
      <div class="rate-btns">
        <button type="button" class="rate-btn${rating === "like" ? " on" : ""}" data-rate="like" aria-pressed="${rating === "like"}">${t("rate.like")}</button>
        <button type="button" class="rate-btn${rating === "dislike" ? " on bad" : ""}" data-rate="dislike" aria-pressed="${rating === "dislike"}">${t("rate.dislike")}</button>
      </div>
    </div>`;
}

function renderHistoryInfo() {
  const meals = mealsHad().size;
  els.historyCount.textContent = (state.history || []).length ? t("history.count", { n: fmt(meals) }) : t("history.empty");
  els.historyClear.hidden = !(state.history || []).length;
}

// ---------- Saved ----------

function renderSaved() {
  const list = state.saved.map(id => RECIPES.find(r => r.id === id)).filter(Boolean).map(analyze);
  if (!list.length) {
    els.savedResults.innerHTML = placeholder("🤍", t("saved.empty"));
    return;
  }
  els.savedResults.replaceChildren(...list.map(a => renderCard(a)));
}

// ---------- Detail ----------

// Share of calories from one macro, drawn as a thin bar.
function macroBar(r, macro) {
  const kcal = (macro === "fat" ? 9 : 4) * r[macro];
  const share = Math.round((kcal / Math.max(r.kcal, 1)) * 100);
  return `<span class="macro-bar ${macro}" title="${t("detail.macroShare", { n: share })}"><i style="width:${Math.min(share, 100)}%"></i></span>`;
}

// Every diet this recipe fits, shown as small tags.
function dietTags(r) {
  const fits = DIETS.filter(d => fitsDiet(r, d));
  if (!fits.length) return "";
  return `<div class="diet-tags">${fits.map(d => `<span class="diet-tag glass${state.diets.includes(d.id) ? " on" : ""}">${d.emoji} ${dietName(d)}</span>`).join("")}</div>`;
}

function renderDetail(recipe) {
  currentRecipe = recipe;
  logMeal(recipe.id, "view");
  const a = analyze(recipe);
  const pct = Math.round(a.match * 100);
  const total = a.have.length + a.missing.length;
  const savedNow = state.saved.includes(recipe.id);
  els.save.setAttribute("aria-pressed", String(savedNow));
  els.save.setAttribute("aria-label", t(savedNow ? "detail.unsave" : "detail.save"));

  const desc = state.pantry.length
    ? a.missing.length
      ? t("detail.descMissing", { have: a.have.length, total, list: escapeHtml(a.missing.length > 6
          ? t("detail.andMore", { list: a.missing.slice(0, 6).map(ingName).join(", ") })
          : listText(a.missing.map(ingName))) })
      : t("detail.descReady", { n: recipe.time })
    : t("detail.descNone", { cuisine: escapeHtml(cuisineName(recipe.cuisine)), type: typeName(recipe.type), n: recipe.time });

  const status = n => a.unsafe.includes(n) ? "unsafe" : a.staples.includes(n) ? "staple" : a.have.includes(n) ? "have" : "miss";
  const icon = { have: "✓", miss: "+", staple: "•", unsafe: "⚠" };
  const seen = new Set();
  const rows = recipe.ingredients.map((i, k) => [i, k]).filter(([i]) => !seen.has(i.t) && seen.add(i.t)).map(([i, k]) => {
    const s = status(i.n);
    const line = amountText(recipe, k);
    // When only the name is translated, show it in bold before the English amount line.
    const tr = LANG !== "en" && line === i.t && ingName(i.n) !== i.n ? `<b class="ing-tr">${escapeHtml(ingName(i.n))}</b> ` : "";
    return `<li class="ing-row ${s}"><span class="ing-icon">${icon[s]}</span><span>${tr}${escapeHtml(line)}</span></li>`;
  }).join("");

  // The action icon comes from the English step; the text shown is the translation.
  const steps = recipe.steps.map((s, n) => {
    const act = detectAction(s);
    return `<li class="step"><span class="step-act" title="${t(`action.${act}.label`)}">${ACTION_EMOJI[act]}</span><span>${escapeHtml(stepText(recipe, n))}</span></li>`;
  }).join("");

  const photo = photoSource(recipe);
  const source = recipe.src === "mealdb"
    ? `${t("detail.recipeBy")} <a href="${recipe.url}" target="_blank" rel="noopener">TheMealDB</a>`
    : recipe.src === "wikibooks"
      ? `${t("detail.recipeBy")} <a href="${recipe.url}" target="_blank" rel="noopener">Wikibooks Cookbook</a> (CC BY-SA 4.0)`
      : `${t("detail.recipeBy")} Daily Meal`;

  els.detailBody.innerHTML = `
    <div class="detail-hero"><div class="plate photo-plate">${photoHtml(recipe)}</div></div>
    <div class="detail-card">
      <div class="detail-title-row">
        <h2 class="serif">${escapeHtml(recipeName(recipe))}</h2>
        <div class="ring" style="--p:${pct}" aria-label="${t("detail.ringAria", { n: pct })}"><span>${pct}%</span></div>
      </div>
      ${recipeName(recipe) !== recipe.name ? `<p class="orig-name">${escapeHtml(recipe.name)}</p>` : ""}
      <div class="detail-meta"><span class="flag-i">${flag(recipe.cuisine)}</span> ${escapeHtml(cuisineName(recipe.cuisine))} · ${typeName(recipe.type)} · ${t("card.min", { n: recipe.time })} · ${t("detail.serves", { n: recipe.servings })}</div>
      ${LANG !== "en" && !hasStepTr(recipe) ? `<p class="lang-note">🌐 ${t("lang.recipeNote")}</p>` : ""}
      ${dietTags(recipe)}
      <button type="button" class="plan-add-btn glass" data-plan-add>${t("plan.add")}</button>
      ${rateRow(recipe)}
      ${a.unsafe.length ? `<div class="unsafe-note">${t("detail.unsafe", { list: escapeHtml(listText(a.unsafe.map(ingName))) })}</div>` : ""}
      ${a.offDiet ? `<div class="unsafe-note">${escapeHtml(t("detail.offDiet", { list: listText(DIETS.filter(d => state.diets.includes(d.id) && !fitsDiet(recipe, d)).map(dietName)) }))}</div>` : ""}

      <h3>${t("detail.nutrition")}</h3>
      <div class="stat-row">
        <div class="stat glass kcal"><small>${t("detail.calories")}</small><strong>${recipe.kcal}</strong><em>${t("detail.kcal")}</em></div>
        <div class="stat glass"><small>${t("detail.protein")}</small><strong>${t("detail.grams", { n: recipe.protein })}</strong>${macroBar(recipe, "protein")}</div>
        <div class="stat glass"><small>${t("detail.carbs")}</small><strong>${t("detail.grams", { n: recipe.carbs })}</strong>${macroBar(recipe, "carbs")}</div>
        <div class="stat glass"><small>${t("detail.fat")}</small><strong>${t("detail.grams", { n: recipe.fat })}</strong>${macroBar(recipe, "fat")}</div>
      </div>
      <p class="nutrition-note">${t("detail.perServing")}</p>

      <h3>${t("detail.ingredients")}</h3>
      <p class="detail-desc">${desc}</p>

      <h3>${t("detail.whatYouNeed")}</h3>
      <ul class="ing-list-detail">${rows}</ul>

      ${recipe.video ? `<a class="video-btn glass" href="${escapeHtml(recipe.video)}" target="_blank" rel="noopener"><span class="play">▶</span><span><strong>${t("detail.video")}</strong><small>${t("detail.videoSub")}</small></span></a>` : ""}

      <h3>${t("detail.steps")}</h3>
      <ol class="steps">${steps}</ol>
      <p class="photo-credit">${source}${photo ? ` · 📷 ${t("detail.photoBy")} <a href="${photo.href}" target="_blank" rel="noopener">${photo.label}</a>` : ""}</p>
    </div>`;

  els.detailMatch.innerHTML = `${pct}% <small>${t("card.match")}</small>`;
}

// ---------- Cook mode ----------

const cook = { recipe: null, step: 0, timer: null, wakeLock: null };

function openCook(recipe) {
  cook.recipe = recipe;
  cook.step = 0;
  els.cookRecipe.textContent = recipeName(recipe);
  renderCookStep(true);
  navigator.wakeLock?.request("screen").then(l => { cook.wakeLock = l; }).catch(() => {});
}

function closeCook() {
  stopTimer();
  cook.wakeLock?.release?.().catch(() => {});
  cook.wakeLock = null;
}

function renderCookStep(first = false) {
  const { recipe, step } = cook;
  const text = recipe.steps[step];
  const action = detectAction(text);
  const total = recipe.steps.length;

  els.cookCount.textContent = t("cook.stepOf", { n: step + 1, total });
  els.cookBar.style.width = `${((step + 1) / total) * 100}%`;
  els.cookText.textContent = stepText(recipe, step);
  els.cookTip.textContent = `💡 ${t(`action.${action}.tip`)}`;
  // The retro font draws "&" like "€", so the label uses "+".
  els.cookAction.innerHTML = `<span>${ACTION_EMOJI[action]}</span> ${escapeHtml(t(`action.${action}.label`).replace(" & ", " + "))}`;
  els.cookPrev.disabled = step === 0;
  els.cookNext.textContent = t(step === total - 1 ? "cook.finish" : "cook.next");

  // Swap the animated scene with a small liquid "pop" transition.
  els.cookStage.classList.remove("swap");
  void els.cookStage.offsetWidth;
  if (!first) els.cookStage.classList.add("swap");
  els.cookScene.innerHTML = cookScene(action);

  stopTimer();
  const secs = detectTimer(text);
  els.cookTimer.hidden = !secs;
  if (secs) {
    cook.timer = { total: secs, left: secs, id: null };
    updateTimer();
  }
}

function cookMove(delta) {
  const next = cook.step + delta;
  if (next < 0) return;
  if (next >= cook.recipe.steps.length) return finishCooking();
  cook.step = next;
  renderCookStep();
}

function finishCooking() {
  stopTimer();
  logMeal(cook.recipe.id, "cook");
  celebrate();
  toast(t("cook.enjoy"));
  const id = cook.recipe.id;
  setTimeout(() => { if (currentView === "cook") go(`recipe/${id}`, true); }, 2200);
}

function celebrate() {
  const colors = ["#F26A4B", "#FFC94D", "#7FB069", "#7CC6EE", "#F27C9B", "#fff"];
  els.confetti.replaceChildren(...Array.from({ length: 60 }, (_, i) => {
    const p = document.createElement("span");
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${Math.random() * 0.4}s`;
    p.style.setProperty("--drift", `${(Math.random() - 0.5) * 160}px`);
    p.style.setProperty("--spin", `${Math.random() * 720 - 360}deg`);
    return p;
  }));
  setTimeout(() => els.confetti.replaceChildren(), 2600);
}

function formatClock(s) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const mm = String(m).padStart(2, "0"), ss = String(sec).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function updateTimer() {
  const tm = cook.timer;
  if (!tm) return;
  els.cookTimerDisplay.textContent = formatClock(tm.left);
  els.cookTimer.style.setProperty("--done", `${((tm.total - tm.left) / tm.total) * 100}%`);
  els.cookTimerBtn.textContent = t(tm.id ? "cook.pause" : tm.left === tm.total ? "cook.startTimer" : tm.left === 0 ? "cook.done" : "cook.resume");
  els.cookTimer.classList.toggle("running", Boolean(tm.id));
}

function toggleTimer() {
  const t = cook.timer;
  if (!t || t.left === 0) return;
  if (t.id) { clearInterval(t.id); t.id = null; updateTimer(); return; }
  t.id = setInterval(() => {
    t.left = Math.max(0, t.left - 1);
    if (t.left === 0) { clearInterval(t.id); t.id = null; timerDone(); }
    updateTimer();
  }, 1000);
  updateTimer();
}

function stopTimer() {
  if (cook.timer?.id) clearInterval(cook.timer.id);
  cook.timer = null;
}

function timerDone() {
  toast(t("cook.timesUp"));
  navigator.vibrate?.([300, 150, 300]);
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.3);
    });
  } catch { /* audio not available */ }
}

// ---------- Allergies ----------

function allergyLabels() {
  return [
    ...DIETS.filter(d => state.diets.includes(d.id)).map(dietName),
    ...ALLERGENS.filter(a => state.allergies.includes(a.id)).map(a => t("diet.no", { x: allergenName(a).split(" /")[0].toLocaleLowerCase(intlLocale()) })),
    ...state.avoid.map(x => t("diet.no", { x: ingName(x) }))
  ];
}

function renderAllergyBadge() {
  const n = allergyLabels().length;
  for (const badge of [els.allergyCount, els.tabDietCount]) {
    badge.hidden = !n;
    badge.textContent = n;
  }
}

function dietButton(d) {
  const label = document.createElement("label");
  label.className = "diet-option glass";
  const count = RECIPES.filter(r => fitsDiet(r, d)).length;
  label.innerHTML = `
    <input type="checkbox" value="${d.id}" aria-label="${dietName(d)}" ${state.diets.includes(d.id) ? "checked" : ""}>
    <span class="diet-emoji">${d.emoji}</span>
    <span class="diet-text"><span class="diet-name">${dietName(d)}</span><span class="diet-desc">${t(`diet.${d.id}.desc`)} · ${t("diet.recipes", { n: fmt(count) })}</span></span>
    <span class="allergen-check" aria-hidden="true"></span>`;
  label.querySelector("input").addEventListener("change", e => {
    state.diets = e.target.checked ? [...state.diets, d.id] : state.diets.filter(id => id !== d.id);
    saveState();
    renderAllergies();
  });
  return label;
}

function renderAllergies() {
  els.prefGrid.replaceChildren(...DIETS.filter(d => d.kind === "pref").map(dietButton));
  els.planGrid.replaceChildren(...DIETS.filter(d => d.kind === "plan").map(dietButton));

  els.allergenGrid.replaceChildren(...ALLERGENS.map(a => {
    const label = document.createElement("label");
    label.className = "allergen glass";
    label.innerHTML = `
      <input type="checkbox" value="${a.id}" aria-label="${allergenName(a)}" ${state.allergies.includes(a.id) ? "checked" : ""}>
      <span class="allergen-emoji">${a.emoji}</span>
      <span class="allergen-name">${allergenName(a)}</span>
      <span class="allergen-examples">${escapeHtml(a.terms.slice(0, 3).map(ingName).join(", "))}…</span>
      <span class="allergen-check" aria-hidden="true"></span>`;
    label.querySelector("input").addEventListener("change", e => {
      state.allergies = e.target.checked ? [...state.allergies, a.id] : state.allergies.filter(id => id !== a.id);
      saveState();
      renderAllergies();
    });
    return label;
  }));

  els.avoidChips.replaceChildren(...state.avoid.map(item =>
    chip(ingName(item), () => { state.avoid = state.avoid.filter(x => x !== item); saveState(); renderAllergies(); })
  ));

  const active = getBlockGroups().length || state.diets.length;
  const excluded = active ? RECIPES.filter(r => !fitsDiets(r) || r._diet.some(isBlocked)).length : 0;
  const conflicts = state.pantry.filter(isBlocked);
  els.impact.innerHTML = active
    ? `${t("diet.impact", { fit: fmt(RECIPES.length - excluded), total: fmt(RECIPES.length), hidden: fmt(excluded) })}
       ${conflicts.length ? `<span class="conflict">${escapeHtml(t("diet.conflict", { list: listText(conflicts.map(ingName)) }))}</span>` : ""}`
    : t("diet.impactNone", { n: fmt(RECIPES.length) });
  renderAllergyBadge();
  renderHistoryInfo();
}

// ---------- Filters ----------

function renderFilters() {
  els.staples.checked = state.useStaples;
  for (const [group, value] of [[els.missing, state.maxMissing], [els.timeFilter, state.maxTime], [els.kcalFilter, state.maxKcal], [els.sortFilter, state.sort]]) {
    group.querySelectorAll("button").forEach(b => {
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(b.dataset.value === value));
    });
  }
}

// ---------- Tab bar ----------

function updateTabbar(view) {
  const tabView = ["home", "explore", "plan", "saved", "allergies"].includes(view);
  els.tabbar.hidden = !tabView;
  if (!tabView) return;
  const tabs = [...els.tabbar.querySelectorAll(".tab")];
  const active = tabs.find(t => t.dataset.tab === view);
  tabs.forEach(t => t.setAttribute("aria-current", String(t === active)));
  requestAnimationFrame(() => {
    const blob = els.tabbar.querySelector(".tab-blob");
    const prevX = parseFloat(els.tabbar.style.getPropertyValue("--x")) || active.offsetLeft;
    els.tabbar.style.setProperty("--x", `${active.offsetLeft}px`);
    els.tabbar.style.setProperty("--w", `${active.offsetWidth}px`);
    if (Math.abs(prevX - active.offsetLeft) > 2) {
      blob.classList.remove("moving");
      void blob.offsetWidth;
      blob.classList.add("moving");
    }
  });
}

// ---------- Routing ----------

function go(route, replace = false) {
  inAppNavigations++;
  if (replace) { history.replaceState(null, "", `#${route}`); handleRoute(); }
  else location.hash = route;
}

function handleRoute() {
  const hash = decodeURIComponent(location.hash.slice(1));
  let view = "home";

  if (!state.seenSplash) view = "splash";
  else if (hash.startsWith("recipe/") || hash.startsWith("cook/")) {
    const [kind, id] = hash.split("/");
    const recipe = RECIPES.find(r => r.id === id);
    if (recipe) {
      view = kind === "cook" ? "cook" : "detail";
      if (view === "cook") openCook(recipe); else renderDetail(recipe);
    }
  } else if (["explore", "plan", "saved", "allergies"].includes(hash)) view = hash;

  if (currentView === "cook" && view !== "cook") closeCook();
  if (currentView) scrollMemory[currentView] = window.scrollY;

  if (view === "home") renderHome();
  if (view === "explore") renderExplore();
  if (view === "saved") renderSaved();
  if (view === "allergies") renderAllergies();
  if (view === "plan") renderPlan();

  for (const [name, el] of Object.entries(els.views)) el.hidden = name !== view;
  updateTabbar(view);
  const keepScroll = ["home", "explore", "plan", "saved", "allergies"].includes(view) && currentView !== view;
  window.scrollTo({ top: keepScroll ? scrollMemory[view] || 0 : 0 });
  currentView = view;
}

// ---------- Wiring ----------

if (navigator.userAgentData?.brands?.some(b => /Chromium/i.test(b.brand))) {
  document.documentElement.classList.add("liquid-ok");
}

// Ingredient suggestions while typing, in the current language (typed names are mapped back to English).
function renderIngredientOptions() {
  els.datalist.replaceChildren(...Object.entries(INGREDIENT_COUNTS)
    .filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1]).slice(0, 700)
    .map(([n]) => Object.assign(document.createElement("option"), { value: ingName(n) })));
}
renderIngredientOptions();

// ---------- Language ----------

function renderLanguageText() {
  $("splash-text").textContent = t("splash.text", {
    count: `${fmt(Math.floor(RECIPES.length / 100) * 100)}+`, cuisines: CUISINES.length });
  document.querySelectorAll("[data-time]").forEach(b => {
    const m = Number(b.dataset.time);
    b.textContent = m < 60 ? t("filters.minutes", { n: m }) : t("filters.hours", { n: m / 60 });
  });
  for (const select of [$("lang-select"), $("splash-lang")]) {
    select.replaceChildren(...LANGS.map(code => Object.assign(document.createElement("option"), {
      value: code, textContent: select.id === "splash-lang" ? `🌐 ${I18N[code]?.["lang.name"] || code}` : I18N[code]?.["lang.name"] || code,
      selected: code === LANG })));
  }
}

for (const select of [$("lang-select"), $("splash-lang")]) {
  select.addEventListener("change", e => setLang(e.target.value));
}
// Re-draw the current screen in the new language, keeping the scroll position and cooking progress.
langListeners.push(() => {
  renderLanguageText();
  renderIngredientOptions();
  cuisineNameCache.clear();
  if (currentView === "cook") { renderCookStep(true); return; }
  const y = window.scrollY;
  currentView = null;
  handleRoute();
  window.scrollTo({ top: y });
});
initPlanner();
applyStaticText();
renderLanguageText();
// Recipe names for a non-English language load in the background, then the screen redraws.
loadRecipeTranslations(LANG).then(() => { if (RECIPE_TR[LANG]) langListeners.forEach(fn => fn(LANG)); })
  .then(() => loadStepTranslations(LANG)).then(() => { if (STEP_TR[LANG]) langListeners.forEach(fn => fn(LANG)); });
const splashRecipe = RECIPES.find(r => r.id === "tabbouleh") || RECIPES.find(r => r.photo);
document.querySelector(".splash-plate").innerHTML = photoHtml(splashRecipe);

els.getStarted.addEventListener("click", () => {
  state.seenSplash = true;
  saveState();
  if (location.hash === "#home") handleRoute(); else go("home");
});

els.form.addEventListener("submit", e => {
  e.preventDefault();
  addIngredients(els.input.value);
  els.input.value = "";
  els.input.focus();
});
els.clear.addEventListener("click", () => { state.pantry = []; homeLimit = PAGE; saveState(); renderHome(); });
els.more.addEventListener("click", () => { homeLimit += PAGE; renderHome(); });

let exploreDebounce;
els.exploreInput.addEventListener("input", () => {
  clearTimeout(exploreDebounce);
  exploreDebounce = setTimeout(() => { explore.query = els.exploreInput.value.trim(); exploreLimit = PAGE; renderExplore(); }, 180);
});
els.exploreForm.addEventListener("submit", e => { e.preventDefault(); els.exploreInput.blur(); });
els.exploreClearCuisine.addEventListener("click", () => { explore.cuisine = null; exploreLimit = PAGE; renderExplore(); });
els.exploreMore.addEventListener("click", () => { exploreLimit += PAGE; renderExplore(); });

els.avoidForm.addEventListener("submit", e => {
  e.preventDefault();
  for (const item of els.avoidInput.value.split(",").map(normalize).filter(Boolean)) {
    if (!state.avoid.includes(item)) state.avoid.push(item);
  }
  els.avoidInput.value = "";
  saveState();
  renderAllergies();
});

document.querySelectorAll("[data-go]").forEach(btn => btn.addEventListener("click", () => go(btn.dataset.go)));
document.querySelectorAll("[data-back]").forEach(btn => btn.addEventListener("click", () => {
  if (inAppNavigations > 0 && history.length > 1) history.back(); else go("home");
}));
els.tabbar.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
  if (currentView === t.dataset.tab) window.scrollTo({ top: 0, behavior: "smooth" });
  else go(t.dataset.tab);
}));

els.openFilters.addEventListener("click", () => { renderFilters(); els.sheet.showModal(); });
els.staples.addEventListener("change", () => { state.useStaples = els.staples.checked; saveState(); renderHome(); });
for (const [group, key] of [[els.missing, "maxMissing"], [els.timeFilter, "maxTime"], [els.kcalFilter, "maxKcal"], [els.sortFilter, "sort"]]) {
  group.addEventListener("click", e => {
    const btn = e.target.closest("button[data-value]");
    if (!btn) return;
    state[key] = btn.dataset.value;
    homeLimit = PAGE;
    saveState();
    renderFilters();
    renderHome();
  });
}
els.sheet.addEventListener("click", e => {
  if (e.target === els.sheet || e.target.closest("[data-close-sheet]")) els.sheet.close();
});

els.detailBody.addEventListener("click", e => {
  if (e.target.closest("[data-plan-add]") && currentRecipe) { openPlanSheet(currentRecipe); return; }
  const btn = e.target.closest("[data-rate]");
  if (!btn || !currentRecipe) return;
  const kind = btn.dataset.rate;
  if (mealRating(currentRecipe.id) === kind) {
    state.history = state.history.filter(x => !(x.id === currentRecipe.id && x.kind === kind));
    saveState();
  } else {
    logMeal(currentRecipe.id, kind);
    toast(t("rate.thanks"));
  }
  btn.closest(".rate-row").outerHTML = rateRow(currentRecipe);
});

els.historyClear.addEventListener("click", () => {
  state.history = [];
  saveState();
  renderHistoryInfo();
  toast(t("history.cleared"));
});

els.save.addEventListener("click", () => {
  if (!currentRecipe) return;
  const id = currentRecipe.id;
  const on = !state.saved.includes(id);
  state.saved = on ? [id, ...state.saved] : state.saved.filter(x => x !== id);
  saveState();
  if (on) logMeal(id, "save");
  els.save.setAttribute("aria-pressed", String(on));
  els.save.classList.remove("pulse"); void els.save.offsetWidth; els.save.classList.add("pulse");
  toast(t(on ? "saved.added" : "saved.removed"));
});

els.startCooking.addEventListener("click", () => { if (currentRecipe) go(`cook/${currentRecipe.id}`); });
els.cookPrev.addEventListener("click", () => cookMove(-1));
els.cookNext.addEventListener("click", () => cookMove(1));
els.cookClose.addEventListener("click", () => go(`recipe/${cook.recipe.id}`, true));
els.cookTimerBtn.addEventListener("click", toggleTimer);
els.cookTimerReset.addEventListener("click", () => {
  if (!cook.timer) return;
  if (cook.timer.id) clearInterval(cook.timer.id);
  cook.timer = { ...cook.timer, left: cook.timer.total, id: null };
  updateTimer();
});
document.addEventListener("keydown", e => {
  if (currentView !== "cook") return;
  if (e.key === "ArrowRight") cookMove(1);
  else if (e.key === "ArrowLeft") cookMove(-1);
  else if (e.key === "Escape") els.cookClose.click();
});
let touchX = null;
els.views.cook.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; }, { passive: true });
els.views.cook.addEventListener("touchend", e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 60) cookMove(dx < 0 ? 1 : -1);
  touchX = null;
});

els.share.addEventListener("click", async () => {
  if (!currentRecipe) return;
  const r = currentRecipe;
  const text = `${recipeName(r)} (${cuisineName(r.cuisine)})\n\n${t("detail.shareIngredients")}:\n${r.ingredients.map((_, k) => `• ${amountText(r, k)}`).join("\n")}\n\n${t("detail.shareSteps")}:\n` +
    r.steps.map((_, i) => `${i + 1}. ${stepText(r, i)}`).join("\n");
  try {
    if (navigator.share) await navigator.share({ title: recipeName(r), text });
    else { await navigator.clipboard.writeText(text); toast(t("detail.copied")); }
  } catch { /* cancelled */ }
});

window.addEventListener("resize", () => updateTabbar(currentView));
window.addEventListener("hashchange", handleRoute);
handleRoute();
