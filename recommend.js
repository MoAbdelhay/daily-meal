// "For You" suggestions: learns from the meals you view, save, cook and rate, and only ever
// suggests recipes that fit your diet, allergies and filters. Everything runs on the device.
//
// 1. History    every event is logged with a weight (view 1, save 3, cooked 5, 👍 6, 👎 -8)
//               that halves every 3 weeks, so recent meals count most.
// 2. Profile    weighted totals per cuisine, meal type and main ingredient, plus the calories
//               and cooking time of the meals you liked.
// 3. Filter     diet, allergies, avoided foods, time and calorie limits are hard rules. Recipes
//               you disliked, and ones you cooked in the last 3 days, are left out.
// 4. Score      cuisine + meal type + ingredient similarity + what's in your kitchen +
//               time of day + calorie/time fit + a small daily shuffle.
// 5. Variety    the list is re-ranked so it doesn't repeat one cuisine or near-identical dishes.
// 6. Reason     each pick says why: "Because you had …", "You often have Italian", and so on.
//
// Depends on app.js: state, saveState, RECIPES, analyze, fitsTime, isStaple, FEATURED_CUISINES.

const HISTORY_LIMIT = 400;
const EVENT_WEIGHT = { view: 1, save: 3, cook: 5, like: 6, dislike: -8 };
const HALF_LIFE_DAYS = 21;
const DAY = 864e5;

// ---------- 1. History ----------

function logMeal(recipeId, kind) {
  if (!Array.isArray(state.history)) state.history = [];
  const now = Date.now();
  // Opening the same recipe again within half an hour is one look, not several.
  if (kind === "view" && state.history.some(e => e.id === recipeId && e.kind === "view" && now - e.at < 30 * 60e3)) return;
  // A new rating replaces the old one for that recipe.
  if (kind === "like" || kind === "dislike") state.history = state.history.filter(e => !(e.id === recipeId && (e.kind === "like" || e.kind === "dislike")));
  state.history.push({ id: recipeId, kind, at: now });
  if (state.history.length > HISTORY_LIMIT) state.history.splice(0, state.history.length - HISTORY_LIMIT);
  saveState();
}

function mealRating(recipeId) {
  const e = [...(state.history || [])].reverse().find(x => x.id === recipeId && (x.kind === "like" || x.kind === "dislike"));
  return e ? e.kind : null;
}

// Meals the person actually had: cooked or rated.
const mealsHad = () => new Set((state.history || []).filter(e => e.kind === "cook" || e.kind === "like").map(e => e.id));

// ---------- 2. Taste profile ----------

let recipeById = null;
const byId = id => (recipeById ||= new Map(RECIPES.map(r => [r.id, r]))).get(id);

// The ingredients that define a dish: no salt, oil, water and other staples.
const keyIngredients = r => (r._key ||= r._ings.filter(n => !isStaple(n)));

function tasteProfile(now = Date.now()) {
  const p = { cuisine: {}, type: {}, ing: {}, positive: 0, kcal: 0, time: 0, liked: [], disliked: new Set(), lastCooked: new Map() };
  const add = (map, key, w) => { map[key] = (map[key] || 0) + w; };
  for (const e of state.history || []) {
    const r = byId(e.id);
    if (!r) continue;
    const w = EVENT_WEIGHT[e.kind] * 0.5 ** ((now - e.at) / DAY / HALF_LIFE_DAYS);
    add(p.cuisine, r.cuisine, w);
    add(p.type, r.type, w);
    const ings = keyIngredients(r);
    for (const n of ings) add(p.ing, n, w / Math.sqrt(ings.length || 1));
    if (e.kind === "dislike") p.disliked.add(r.id);
    if (e.kind === "cook" || e.kind === "like") p.lastCooked.set(r.id, Math.max(p.lastCooked.get(r.id) || 0, e.at));
    if (w > 0) {
      p.positive += w;
      p.kcal += w * r.kcal;
      p.time += w * r.time;
      if (e.kind !== "view") p.liked.push({ r, w });
    }
  }
  // A recipe rated 👍 after an older 👎 is liked again.
  for (const { r } of p.liked) if (mealRating(r.id) === "like") p.disliked.delete(r.id);
  if (p.positive) { p.kcal /= p.positive; p.time /= p.positive; }
  p.maxCuisine = Math.max(1e-9, ...Object.values(p.cuisine).map(Math.abs));
  p.maxType = Math.max(1e-9, ...Object.values(p.type).map(Math.abs));
  p.ingNorm = Math.sqrt(Object.values(p.ing).reduce((s, v) => s + v * v, 0)) || 1;
  p.warm = p.positive >= 3; // enough history to personalise (about one cooked meal)
  return p;
}

// ---------- 3–4. Scoring ----------

// What suits this time of day.
function mealSlot(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 11) return { id: "breakfast", types: ["Breakfast", "Bread", "Drink"] };
  if (hour >= 11 && hour < 15) return { id: "lunch", types: ["Main", "Salad", "Soup", "Side"] };
  if (hour >= 15 && hour < 18) return { id: "snack", types: ["Snack", "Dessert", "Drink", "Salad"] };
  if (hour >= 18 && hour < 23) return { id: "dinner", types: ["Main", "Soup", "Side"] };
  return { id: "snack", types: ["Snack", "Dessert", "Drink"] };
}

// Small, stable-for-a-day random number per recipe so the list changes from day to day.
function dailyJitter(id, now) {
  let h = 2166136261 ^ Math.floor(now / DAY);
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

const jaccard = (a, b) => {
  if (!a.length || !b.length) return 0;
  const set = new Set(a);
  const both = b.filter(x => set.has(x)).length;
  return both / (a.length + b.length - both);
};

function scoreRecipe(a, p, slot, now) {
  const r = a.recipe;
  const parts = {};
  const ings = keyIngredients(r);
  if (p.warm) {
    parts.cuisine = 0.30 * Math.max(-1, (p.cuisine[r.cuisine] || 0) / p.maxCuisine);
    parts.type = 0.12 * Math.max(-1, (p.type[r.type] || 0) / p.maxType);
    let dot = 0;
    for (const n of ings) dot += p.ing[n] || 0;
    parts.ingredients = 0.28 * Math.max(-1, Math.min(1, dot / (p.ingNorm * Math.sqrt(ings.length || 1)) * 2.5));
    const kcalFit = 1 - Math.min(1, Math.abs(r.kcal - p.kcal) / Math.max(p.kcal, 150));
    const timeFit = 1 - Math.min(1, Math.abs(r.time - p.time) / Math.max(p.time, 20));
    parts.fit = 0.08 * (kcalFit + timeFit) / 2;
  } else {
    // New user: lean on the featured cuisines and dishes with photos.
    parts.popular = FEATURED_CUISINES.includes(r.cuisine) ? 0.15 : 0;
  }
  parts.pantry = state.pantry.length ? 0.14 * a.match : 0;
  parts.slot = slot.types.includes(r.type) ? (p.warm ? 0.10 : 0.25) : 0;
  parts.photo = r.photo ? 0.06 : 0;
  parts.jitter = 0.05 * dailyJitter(r.id, now);
  // Had it recently: let it rest for a couple of weeks.
  const last = p.lastCooked.get(r.id);
  if (last) parts.repeat = -0.35 * Math.max(0, 1 - (now - last) / (14 * DAY));
  const score = Object.values(parts).reduce((s, v) => s + v, 0);
  return { a, score, parts, ings };
}

// ---------- 5. Variety (maximal marginal relevance) ----------

function diversify(scored, count) {
  const pool = scored.slice(0, 150);
  const picked = [];
  const cuisineCount = {}, typeCount = {};
  while (picked.length < count && pool.length) {
    let best = 0, bestValue = -Infinity;
    pool.forEach((s, i) => {
      const r = s.a.recipe;
      const overlap = picked.reduce((m, x) => Math.max(m, jaccard(s.ings, x.ings)), 0);
      const value = s.score
        - 0.12 * (cuisineCount[r.cuisine] || 0)
        - 0.06 * Math.max(0, (typeCount[r.type] || 0) - 1)
        - 0.25 * overlap;
      if (value > bestValue) { bestValue = value; best = i; }
    });
    const [s] = pool.splice(best, 1);
    picked.push(s);
    cuisineCount[s.a.recipe.cuisine] = (cuisineCount[s.a.recipe.cuisine] || 0) + 1;
    typeCount[s.a.recipe.type] = (typeCount[s.a.recipe.type] || 0) + 1;
  }
  return picked;
}

// ---------- 6. Reasons ----------

function reasonFor(s, p, slot) {
  const { parts } = s;
  const r = s.a.recipe;
  if (p.warm) {
    // The past meal most like this one, if it's close enough to name.
    let twin = null, twinSim = 0;
    for (const { r: past, w } of p.liked) {
      if (past.id === r.id) continue;
      const sim = jaccard(s.ings, keyIngredients(past)) + (past.cuisine === r.cuisine ? 0.15 : 0);
      if (sim * Math.min(1, w) > twinSim) { twinSim = sim * Math.min(1, w); twin = past; }
    }
    const candidates = [
      ["because", twin && twinSim > 0.3 ? 0.5 + twinSim : 0],
      ["cuisine", parts.cuisine > 0.15 ? parts.cuisine * 2 : 0],
      ["pantry", parts.pantry > 0.08 ? parts.pantry * 3 : 0],
      ["slot", parts.slot ? 0.2 : 0],
    ].sort((x, y) => y[1] - x[1]);
    const top = candidates[0][1] > 0 ? candidates[0][0] : "diet";
    if (top === "because") return t("fy.because", { name: recipeName(twin) });
    if (top === "cuisine") return t("fy.cuisine", { cuisine: cuisineName(r.cuisine) });
    if (top === "pantry") return t("fy.pantry");
    if (top === "slot") return t(`fy.${slot.id}`);
  } else {
    if (parts.pantry > 0.08) return t("fy.pantry");
    if (parts.slot) return t(`fy.${slot.id}`);
    if (parts.popular) return t("fy.popular");
  }
  return t(state.diets.length ? "fy.fitsDiet" : "fy.popular");
}

// Pastes, sauces, stocks and spice mixes are ingredients for a meal, not a meal.
const COMPONENT_END = /\b(paste|sauce|seasoning|stock|dressing|spice mix|spice blend|masala powder|marinade|syrup|glaze|rub|ghee|vinaigrette|pesto|salsa|chutney|relish|gravy|aioli|mayonnaise|jam|jelly|pickle|frosting|icing|zhug|zhoug|harissa|chimichurri|tahini|dukkah|gremolata|sambal|ketchup|mustard|hot sauce|condiment|spice mix)s?$/i;
// Only when the dish *is* the component: "Beef Stock", "Pesto II", "(Spicy Avocado Sauce)" — not
// "Cabbage Rolls in Tomato Sauce" or "Biscuits and Gravy", where the sauce is part of a meal.
function isComponentName(name) {
  const parts = [name.replace(/\([^)]*\)/g, " "), ...(name.match(/\(([^)]*)\)/g) || []).map(x => x.slice(1, -1))];
  return parts.some(part => COMPONENT_END.test(part
    .replace(/\b(with|in|and|made|on|over|served|for|en|con|au|aux)\b.*$/i, "")
    .replace(/\b(recipe|[IVX]+)\b/g, "")
    .trim()));
}
const isMeal = r => r.type !== "Sauce" && !isComponentName(r.name);

// ---------- Public ----------

// Every recipe allowed for this person, scored for a meal slot, best first.
// Also used by the weekly planner (plan.js) with its own slot.
function scoredMeals(slot, now = Date.now(), p = tasteProfile(now)) {
  const scored = [];
  for (const r of RECIPES) {
    if (p.disliked.has(r.id) || !isMeal(r)) continue;
    const last = p.lastCooked.get(r.id);
    if (last && now - last < 3 * DAY) continue;
    if (!fitsTime(r)) continue;
    const a = analyze(r);
    if (!a.ok) continue; // diet, allergies and avoided foods are never broken
    scored.push(scoreRecipe(a, p, slot, now));
  }
  return scored.sort((x, y) => y.score - x.score);
}

// Returns [{ a, reason }] — `a` is analyze(recipe) — best first.
function suggestMeals(count = 10, now = Date.now()) {
  const p = tasteProfile(now);
  const slot = mealSlot(new Date(now).getHours());
  const scored = scoredMeals(slot, now, p);
  return { warm: p.warm, items: diversify(scored, count).map(s => ({ a: s.a, reason: reasonFor(s, p, slot), score: s.score })) };
}
