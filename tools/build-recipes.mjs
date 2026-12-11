// Builds data/recipes.js from three sources:
//   1. tools/house-recipes.json  — Daily Meal's own hand-written recipes
//   2. TheMealDB (themealdb.com) — recipes with photos and cooking videos
//   3. Wikibooks Cookbook        — open (CC BY-SA) recipes, organised by cuisine
//
// Run:  node tools/build-recipes.mjs
// Needs internet access. Takes a few minutes (requests are throttled to be polite).

import { cleanText } from "./clean-text.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { estimateNutrition } from "./nutrition.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const UA = "DailyMealRecipeApp/1.0 (recipe data builder)";
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Responses are cached in tools/.cache so a re-run doesn't hit the servers again.
const CACHE = path.join(ROOT, "tools/.cache");
fs.mkdirSync(CACHE, { recursive: true });
const cacheFile = url => path.join(CACHE, Buffer.from(url).toString("base64url").slice(-120) + ".json");

async function getJson(url, tries = 8) {
  const file = cacheFile(url);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, "Api-User-Agent": UA } });
      if (res.status === 429 || res.status >= 500) {
        const wait = Number(res.headers.get("retry-after")) || 5 * (i + 1);
        throw Object.assign(new Error(`HTTP ${res.status}`), { wait });
      }
      const data = await res.json();
      fs.writeFileSync(file, JSON.stringify(data));
      return data;
    } catch (e) {
      if (i === tries - 1) throw e;
      await sleep((e.wait || 3 * (i + 1)) * 1000);
    }
  }
}

// ---------- Shared helpers ----------

const NO_SINGULAR = new Set(["molasses", "couscous", "hummus", "asparagus", "swiss", "brussels", "grits", "oats", "lemongrass", "harissa", "tagliatelle", "fusilli", "gnocchi", "penne", "lasagne", "chips", "species", "series", "watercress", "cress", "bass", "glass", "anise", "tortellini", "ravioli", "spaghetti", "noodles"]);

function singular(word) {
  if (NO_SINGULAR.has(word) || word.length < 4) return word === "noodles" ? "noodle" : word;
  if (/ies$/.test(word)) return word.slice(0, -3) + "y";
  if (/(tomato|potato|mango)es$/.test(word)) return word.slice(0, -2);
  if (/(ch|sh|x|ss)es$/.test(word)) return word.slice(0, -2);
  if (/[^su]s$/.test(word)) return word.slice(0, -1);
  return word;
}

// Canonical ingredient name used for matching ("Cherry Tomatoes" -> "cherry tomato").
function canon(name) {
  let s = String(name).toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/\b(to taste|for garnish|to garnish|for serving|to serve|as needed|as required|optional|if desired)\b/g, " ")
    .replace(/[^a-zà-ÿ' -]/g, " ")
    .replace(/\b(fresh|freshly|large|small|medium|chopped|diced|sliced|minced|finely|roughly|ground black|organic|free-range|boneless|skinless|ripe|plain|extra virgin|extra-virgin|raw|whole)\b/g, " ")
    .replace(/\s+/g, " ").trim();
  if (!s) return "";
  const words = s.split(" ");
  words[words.length - 1] = singular(words[words.length - 1]);
  s = words.join(" ");
  const FIX = {
    "egg yolk": "egg yolk", "egg white": "egg white", "eggs": "egg", "garlic clove": "garlic",
    "clove garlic": "garlic", "spring onion": "spring onion", "scallion": "spring onion",
    "minced beef": "ground beef", "beef mince": "ground beef", "lamb mince": "ground lamb",
    "minced lamb": "ground lamb", "pork mince": "ground pork", "caster sugar": "sugar",
    "granulated sugar": "sugar", "white sugar": "sugar", "sea salt": "salt", "kosher salt": "salt",
    "table salt": "salt", "pepper": "black pepper", "olive oil": "olive oil", "coriander leave": "cilantro",
    "coriander leaf": "cilantro", "yoghurt": "yogurt", "greek yoghurt": "greek yogurt",
    "all-purpose flour": "flour", "all purpose flour": "flour", "plain flour": "flour", "aubergine": "eggplant",
    "courgette": "zucchini", "chilli": "chili", "red chilli": "red chili", "green chilli": "green chili",
    "chilli powder": "chili powder", "chili pepper": "chili", "chickpeas": "chickpea", "lemon juice": "lemon",
    "lime juice": "lime", "tomato puree": "tomato paste", "passata": "tomato sauce"
  };
  return FIX[s] || s;
}

function slug(s) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Adds up times mentioned in the method ("simmer 20 minutes", "bake 1 hour") for an estimate.
function estimateMinutes(text, steps) {
  let total = 0;
  const re = /(\d+(?:\.\d+)?)\s*(?:-|–|to)?\s*(\d+(?:\.\d+)?)?\s*(hours?|hrs?|minutes?|mins?)\b/gi;
  let m;
  while ((m = re.exec(text))) {
    const n = Number(m[2] || m[1]);
    total += /^h/i.test(m[3]) ? n * 60 : n;
  }
  total = Math.max(total + 10, steps * 4 + 5);
  return Math.min(Math.round(total / 5) * 5, 360);
}

function parseTime(text) {
  if (!text) return null;
  const t = text.toLowerCase().replace(/½/g, ".5").replace(/¼/g, ".25").replace(/¾/g, ".75");
  let mins = 0, found = false;
  const h = t.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/);
  const mm = t.match(/(\d+)\s*(?:minutes?|mins?|m)\b/);
  if (h) { mins += Number(h[1]) * 60; found = true; }
  if (mm) { mins += Number(mm[1]); found = true; }
  if (!found) return null;
  return Math.min(Math.max(5, Math.round(mins / 5) * 5), 720);
}

const CUISINE_FIX = {
  "India": "Indian", "France": "French", "United States": "American", "Netherlands": "Dutch",
  "Norway": "Norwegian", "Argentina": "Argentinian", "Venezuela": "Venezuelan", "Slovakia": "Slovak",
  "Afghanistan": "Afghan", "Uruguayan": "Uruguayan", "US": "American", "U.S.": "American",
  "Cuisine of the United States": "American", "Southern U.S.": "American", "Cajun": "American",
  "Tex-Mex": "Mexican", "Unknown": null, "null": null,
  "Syria": "Syrian", "Japan": "Japanese", "China": "Chinese", "Italy": "Italian", "Spain": "Spanish",
  "Mexico": "Mexican", "Greece": "Greek", "Turkey": "Turkish", "Egypt": "Egyptian", "Morocco": "Moroccan",
  "Thailand": "Thai", "Vietnam": "Vietnamese", "Philippines": "Filipino", "Malaysia": "Malaysian",
  "Portugal": "Portuguese", "Poland": "Polish", "Russia": "Russian", "Ukraine": "Ukrainian",
  "Ireland": "Irish", "Croatia": "Croatian", "Jamaica": "Jamaican", "Kenya": "Kenyan", "Tunisia": "Tunisian",
  "Canada": "Canadian", "Australia": "Australian", "Algeria": "Algerian", "Saudi Arabia": "Saudi Arabian",
  "United Kingdom": "British", "England": "British", "English": "British", "Scottish": "British", "Welsh": "British",
  "Lebanon": "Lebanese", "Iran": "Persian", "Iranian": "Persian", "Korea": "Korean", "South Korean": "Korean",
  "Indonesia": "Indonesian", "Germany": "German", "Hungary": "Hungarian", "Brazil": "Brazilian",
  "Peru": "Peruvian", "Nigeria": "Nigerian", "Ethiopia": "Ethiopian", "Pakistan": "Pakistani",
  "Dominica": "Dominican", "Cambodia": "Cambodian", "Colombia": "Colombian", "Albania": "Albanian", "Denmark": "Danish",
  "Bulgaria": "Bulgarian", "Cayman Islands": "Caymanian", "Chile": "Chilean", "Barbados": "Barbadian", "Costa Rica": "Costa Rican",
  "Belgium": "Belgian", "Estonia": "Estonian", "Aruba": "Aruban", "Cuba": "Cuban", "Botswana": "Botswanan", "Laos": "Laotian",
  "Austria": "Austrian", "Armenia": "Armenian", "Bangladesh": "Bangladeshi", "Angola": "Angolan", "Azerbaijan": "Azerbaijani",
  "Bahamas": "Bahamian", "Antigua and Barbuda": "Antiguan", "Andorra": "Andorran", "Sweden": "Swedish", "Finland": "Finnish",
  "Switzerland": "Swiss", "Czech Republic": "Czech", "Czechia": "Czech", "Romania": "Romanian", "Serbia": "Serbian",
  "Iraq": "Iraqi", "Ghana": "Ghanaian", "South Africa": "South African", "Sri Lanka": "Sri Lankan",
  "Nepal": "Nepalese", "Singapore": "Singaporean", "Taiwan": "Taiwanese", "Iceland": "Icelandic", "Georgia": "Georgian",
  "Mongolia": "Mongolian", "Jordan": "Jordanian", "Yemen": "Yemeni", "Somalia": "Somali", "Sudan": "Sudanese", "Uganda": "Ugandan",
  "Tanzania": "Tanzanian", "Zimbabwe": "Zimbabwean", "Cameroon": "Cameroonian", "Senegal": "Senegalese", "Haiti": "Haitian",
  "Trinidad and Tobago": "Trinidadian", "Guatemala": "Guatemalan", "El Salvador": "Salvadoran", "Honduras": "Honduran",
  "Nicaragua": "Nicaraguan", "Panama": "Panamanian", "Ecuador": "Ecuadorian", "Bolivia": "Bolivian", "Paraguay": "Paraguayan",
  "Rwanda": "Rwandan", "Zambia": "Zambian", "Liberia": "Liberian", "Libya": "Libyan", "Gambia": "Gambian", "Malawi": "Malawian",
  "Chad": "Chadian", "Togo": "Togolese", "Suriname": "Surinamese", "Lithuania": "Lithuanian", "Malta": "Maltese",
  "Cyprus": "Cypriot", "Slovenia": "Slovenian", "Myanmar": "Burmese", "Burma": "Burmese", "New Zealand": "New Zealand"
};
function fixCuisine(c) {
  if (!c) return null;
  c = String(c).trim();
  if (c in CUISINE_FIX) return CUISINE_FIX[c];
  return c;
}

function typeFrom(category, name) {
  const n = name.toLowerCase();
  if (/\bsoup|chowder|broth|bisque|ramen|pho\b|borscht|gazpacho/.test(n)) return "Soup";
  if (/\bsalad\b/.test(n)) return "Salad";
  if (/hummus|houmous|\bdip\b|guacamole|salsa|baba ganoush|tzatziki|pâté|pate\b|spread|muhammara|tapenade/.test(n)) return "Snack";
  if (/smoothie|lemonade|milkshake|\bshake\b|juice|\btea\b|coffee|punch|cocktail|lassi/.test(n)) return "Drink";
  const map = {
    Dessert: "Dessert", Breakfast: "Breakfast", Side: "Side", Starter: "Snack",
    Beef: "Main", Chicken: "Main", Lamb: "Main", Pork: "Main", Seafood: "Main", Goat: "Main",
    Pasta: "Main", Vegan: "Main", Vegetarian: "Main", Miscellaneous: "Main"
  };
  return map[category] || "Main";
}

const TYPE_EMOJI = { Breakfast: "🍳", Main: "🍽️", Soup: "🍲", Salad: "🥗", Side: "🥔", Snack: "🥟", Dessert: "🍰", Bread: "🍞", Drink: "🥤", Sauce: "🫙" };
function emojiFor(name, type) {
  const n = name.toLowerCase();
  const rules = [
    [/pizza/, "🍕"], [/burger/, "🍔"], [/taco|burrito|fajita|quesadilla|enchilada/, "🌮"],
    [/sushi|maki/, "🍣"], [/ramen|noodle|pho\b|udon|lo mein|chow mein/, "🍜"], [/curry|masala|korma|tikka|dal\b|daal/, "🍛"],
    [/pasta|spaghetti|lasagn|penne|linguine|fettuccine|macaroni|tagliatelle|ravioli|gnocchi/, "🍝"],
    [/rice|risotto|paella|biryani|pilaf|pilau/, "🍚"], [/chicken|wing/, "🍗"], [/beef|steak|lamb|pork|ribs/, "🥩"],
    [/fish|salmon|tuna|cod|haddock|trout|mackerel/, "🐟"], [/prawn|shrimp|lobster|crab/, "🦐"],
    [/cake|gateau|torte/, "🍰"], [/cookie|biscuit/, "🍪"], [/pie|tart/, "🥧"], [/pancake|crepe|waffle/, "🥞"],
    [/bread|loaf|bun|roll|naan|pita|flatbread/, "🍞"], [/egg|omelet|frittata/, "🍳"], [/sandwich|toast/, "🥪"],
    [/ice cream|sorbet|gelato/, "🍨"], [/pudding|custard|flan/, "🍮"], [/chocolate|brownie/, "🍫"],
    [/smoothie|juice|lemonade|shake|tea\b|coffee|punch|cocktail/, "🥤"], [/dumpling|gyoza|wonton|samosa|empanada/, "🥟"],
    [/stew|casserole|chili|tagine|goulash/, "🍲"], [/potato|fries|chips/, "🥔"], [/corn/, "🌽"]
  ];
  for (const [re, e] of rules) if (re.test(n)) return e;
  return TYPE_EMOJI[type] || "🍽️";
}

// ---------- 1. House recipes ----------

function houseRecipes() {
  const list = ["house-recipes.json", "sudanese-recipes.json"]
    .flatMap(f => JSON.parse(fs.readFileSync(path.join(ROOT, "tools", f), "utf8")));
  return list.map(r => ({
    id: r.id,
    name: r.name,
    cuisine: r.cuisine,
    type: r.category === "Lunch" || r.category === "Dinner" ? "Main" : r.category,
    time: r.time,
    emoji: r.emoji,
    photo: r.photo,
    src: "house",
    // Plain names ("egg") or measured lines ({ n: "egg", t: "2 eggs" }).
    ingredients: r.ingredients.map(i => typeof i === "string"
      ? { n: i, t: i.charAt(0).toUpperCase() + i.slice(1) }
      : { n: i.n, t: i.t, m: i.t }),
    steps: r.steps,
    _servings: r.servings || null
  }));
}

// ---------- 2. TheMealDB ----------

function splitSteps(text) {
  const clean = text.replace(/\r/g, "").replace(/ /g, " ");
  let lines = clean.split(/\n+/).map(s => s.trim())
    .map(s => s.replace(/^(step\s*\d+[:.)]?|\d+[.)]|[-•▢])\s*/i, "").trim())
    .filter(s => s && !/^step\s*\d*$/i.test(s) && s.length > 2);
  // One long paragraph? Split into sentence pairs so each step stays short.
  if (lines.length <= 2 && clean.length > 400) {
    const sentences = clean.replace(/\n/g, " ").match(/[^.!?]+[.!?]+(\s|$)/g) || [clean];
    lines = [];
    for (let i = 0; i < sentences.length; i += 2) lines.push(sentences.slice(i, i + 2).join(" ").trim());
  }
  return lines.filter(Boolean);
}

async function mealDbRecipes() {
  const out = [];
  for (const c of "abcdefghijklmnopqrstuvwxyz") {
    const d = await getJson(`https://www.themealdb.com/api/json/v1/1/search.php?f=${c}`);
    for (const m of d.meals || []) {
      const ingredients = [];
      for (let i = 1; i <= 20; i++) {
        const name = (m[`strIngredient${i}`] || "").trim();
        if (!name) continue;
        const measure = (m[`strMeasure${i}`] || "").trim();
        const n = canon(name);
        if (n) ingredients.push({ n, t: measure ? `${measure} ${name}` : name, m: measure });
      }
      const steps = splitSteps(m.strInstructions || "");
      if (ingredients.length < 2 || !steps.length) continue;
      const type = typeFrom(m.strCategory, m.strMeal);
      out.push({
        id: slug(m.strMeal),
        name: m.strMeal.trim(),
        cuisine: fixCuisine(m.strArea || m.strCountry),
        type,
        time: estimateMinutes(m.strInstructions || "", steps.length),
        emoji: emojiFor(m.strMeal, type),
        photo: m.strMealThumb || null,
        video: m.strYoutube || null,
        src: "mealdb",
        url: `https://www.themealdb.com/meal/${m.idMeal}`,
        ingredients,
        steps
      });
    }
    await sleep(250);
  }
  return out;
}

// ---------- 3. Wikibooks Cookbook ----------

const WB = "https://en.wikibooks.org/w/api.php?format=json&formatversion=2&";

// Link targets that are units or techniques, not ingredients.
const NOT_INGREDIENT = new Set(("cup tablespoon teaspoon pound ounce gram kilogram milligram milliliter millilitre liter litre quart pint gallon " +
  "fluid ounce pinch dash inch centimeter centimetre millimeter degree fahrenheit celsius oven chop dice mince slice grate julienne boil " +
  "simmer fry sauté saute deep fry bake roast whisk beat knead peel zest marinate marinating blanch mash puree purée cube shred melt toast " +
  "crush sift steam grill broil stir fry stir-fry pan fry sear poach baste fold cream mix blend strain chill freeze garnish season " +
  "skillet wok saucepan frying pan baking sheet food processor blender mixer bowl measuring cup knife cutting board thermometer " +
  "chiffonade brunoise mirepoix clarify deglaze dredge emulsify reduce temper braise caramelize caramelise flambé grind pound " +
  "can carton package jar stick bunch clove sprig head stalk piece").split(" ").concat([
  "fluid ounce", "deep fry", "stir fry", "frying pan", "baking sheet", "food processor", "measuring cup", "cutting board", "pan fry"]));

// Gerund pages ("Chopping", "Boiling") are techniques — except these real ingredients.
const ING_WORDS = /^(icing|stuffing|pudding|dressing|filling|frosting|seasoning|shortening|dumpling|herring|whiting|nutmeg|ketchup|catsup)$/;
const UNITS_EXTRA = new Set(["each", "ea", "ml", "g", "kg", "oz", "lb", "lbs", "tbsp", "tsp", "fl oz", "cl", "dl", "l", "mg",
  "dash", "pinch", "to taste", "as needed", "optional", "garnish", "serving", "servings", "juice", "zest", "temperature",
  "degree", "minute", "hour", "stove", "microwave", "pot", "pan", "tray", "sheet pan", "dutch oven", "slow cooker",
  "pressure cooker", "grater", "sieve", "colander", "whisk", "spatula", "ladle", "tongs", "foil", "aluminium foil",
  "parchment paper", "plastic wrap", "kitchen string", "skewer", "mortar and pestle", "rolling pin", "cookbook"]);
function isIngredientLink(target) {
  if (NOT_INGREDIENT.has(target) || UNITS_EXTRA.has(target)) return false;
  if (/ing$/.test(target) && !ING_WORDS.test(target)) return false;
  return true;
}

// Ingredient name from a plain text line: "1 ea. (1 kg) inside skirt steak, cut into strips" → "inside skirt steak".
function headNoun(text) {
  const s = text.replace(/\(.*?\)/g, " ")
    .replace(/^[\d\s½¼¾⅓⅔⅛/.,–-]+/, "")
    .replace(/^(ea\.?|each|x|cups?|tbsps?\.?|tablespoons?|tsps?\.?|teaspoons?|g|kg|ml|l|oz|lbs?|pounds?|ounces?|grams?|pinch(es)?|dash(es)?|cans?|tins?|cloves?|large|small|medium|heaping|level|packets?|bunch(es)?|handfuls?|slices?|pieces?|sticks?)\b\.?\s*(of\s+)?/i, "")
    .replace(/^[\d\s½¼¾⅓⅔⅛/.,–-]+/, "")
    .split(/,|\bor\b|\bfor\b|\bto\b|;|:/)[0].trim();
  return canon(s.split(" ").slice(-3).join(" "));
}

function stripWiki(s) {
  return s
    .replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\{\{convert\|([^|}]+)\|([^|}]+)[^}]*\}\}/gi, "$1 $2")
    .replace(/\{\{frac\|(\d+)\|(\d+)\|(\d+)\}\}/gi, "$1 $2/$3").replace(/\{\{frac\|(\d+)\|(\d+)\}\}/gi, "$1/$2")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, "")
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, "$1").replace(/\[\[([^\]]*)\]\]/g, "$1")
    .replace(/\[https?:\/\/\S+\s([^\]]+)\]/g, "$1").replace(/\[https?:\/\/\S+\]/g, "")
    .replace(/'{2,}/g, "").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&ndash;/g, "–").replace(/&deg;/g, "°")
    .replace(/\s+/g, " ").trim();
}

function section(text, names) {
  const re = new RegExp(`^==\\s*(?:${names})\\s*==\\s*$`, "im");
  const m = re.exec(text);
  if (!m) return null;
  const rest = text.slice(m.index + m[0].length);
  const end = rest.search(/^==[^=]/m);
  return end === -1 ? rest : rest.slice(0, end);
}

function parseWikibook(title, text, categories, cuisine) {
  const name = title.replace(/^Cookbook:/, "").trim();
  if (name.includes("/") || /^(cuisine|recipes|table|category)/i.test(name)) return null;

  const ingSection = section(text, "Ingredients");
  const procSection = section(text, "Procedure|Directions|Method|Preparation|Instructions|Steps");
  if (!ingSection || !procSection) return null;

  // Ingredients: bullet lines, skipping "Optional" / "Garnish" sub-sections.
  const ingredients = [];
  let skipping = false;
  for (const raw of ingSection.split("\n")) {
    const line = raw.trim();
    if (/^===/.test(line)) { skipping = /optional|garnish|serving|to serve/i.test(line); continue; }
    if (skipping || !/^\*/.test(line)) continue;
    const t = stripWiki(line.replace(/^\*+\s*/, ""));
    if (!t || t.length > 160) continue;
    let n = "";
    for (const lm of line.matchAll(/\[\[Cookbook:([^\]|#]+)(?:\|([^\]]*))?\]\]/g)) {
      const target = lm[1].toLowerCase().replace(/_/g, " ").trim();
      if (!isIngredientLink(target)) continue;
      n = canon(target);
      // Prefer the more specific link text: [[Cookbook:Stock|chicken stock]] → "chicken stock".
      const shown = canon(stripWiki(lm[2] || ""));
      if (shown && shown !== n && shown.endsWith(n) && shown.split(" ").length <= 3) n = shown;
      break;
    }
    if (!n) n = headNoun(t);
    if (n && n.length > 1) ingredients.push({ n, t, m: t });
  }

  // Steps: numbered lines ("#"), with "##" sub-steps merged into the previous step.
  const steps = [];
  for (const raw of procSection.split("\n")) {
    const line = raw.trim();
    if (/^#[#:*]/.test(line) && steps.length) {
      const extra = stripWiki(line.replace(/^#[#:*]+\s*/, ""));
      if (extra) steps[steps.length - 1] += " " + extra;
    } else if (/^[#*]/.test(line)) {
      const s = stripWiki(line.replace(/^[#*]+\s*/, ""));
      if (s) steps.push(s);
    }
  }

  if (ingredients.length < 3 || steps.length < 2 || steps.some(s => s.length > 700)) return null;

  const summary = (text.match(/\{\{recipesummary([\s\S]*?)\n?\}\}/i) || [])[1] || "";
  const timeText = (summary.match(/\|\s*time\s*=\s*([^|\n]+)/i) || [])[1];
  const servingsText = (summary.match(/\|\s*servings\s*=\s*([^|\n]+)/i) || [])[1] || "";
  const servingsNum = Number((servingsText.match(/\d+/) || [])[0]) || null;
  const imageName = (summary.match(/\[\[(?:File|Image):([^|\]]+)/i) || text.match(/\[\[(?:File|Image):([^|\]]+)/i) || [])[1];

  // Ingredient categories ("Recipes using soy sauce") say nothing about the dish type.
  const cats = categories.map(c => c.replace(/^Category:/, "").toLowerCase()).filter(c => !/^recipes (using|with)\b/.test(c));
  const has = re => cats.some(c => re.test(c));
  let type = "Main";
  if (has(/soup|chowder/)) type = "Soup";
  else if (has(/salad(?! dressing)/)) type = "Salad";
  else if (has(/dessert|cake|cookie|pudding|pastr|pie|confection|custard|brownie|candy|frosting|meringue|caramel/)) type = "Dessert";
  else if (has(/beverage|tea and|soda|alcoholic|smoothie|drink/)) type = "Drink";
  else if (has(/recipes for bread|flatbread|muffin/)) type = "Bread";
  else if (has(/breakfast|pancake|porridge|omelette/)) type = "Breakfast";
  else if (has(/sauce|condiment|dip|spice mix|dressing|chutney|pickle/)) type = "Sauce";
  else if (has(/appetizer|snack|fritter|side dish/)) type = has(/side dish/) ? "Side" : "Snack";

  return {
    id: slug(name),
    name,
    cuisine,
    type,
    time: parseTime(timeText) || estimateMinutes(steps.join(" "), steps.length),
    _servings: servingsNum && servingsNum <= 24 ? servingsNum : null,
    emoji: emojiFor(name, type),
    photo: imageName ? `https://en.wikibooks.org/wiki/Special:FilePath/${encodeURIComponent(imageName.trim().replace(/ /g, "_"))}?width=500` : null,
    src: "wikibooks",
    url: `https://en.wikibooks.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
    ingredients,
    steps
  };
}

// Cuisine names that appear in Wikibooks categories such as "Category:Thai recipes".
// Regions are only used when a recipe has no country-level cuisine.
const WB_REGIONS = new Set(["Asian", "European", "African", "Middle Eastern", "Caribbean", "Latin American", "South American",
  "Central American", "North American", "Southeast Asian", "East Asian", "South Asian", "West African", "East African",
  "North African", "Southern African", "Central African", "Eastern European", "Western European", "Central European",
  "Southern European", "Northern European", "Balkan", "Central Asian", "Oceanian", "Pacific Islander", "Mediterranean",
  "Scandinavian", "Nordic", "Arab", "Levantine", "Polynesian", "Oceania", "Latin", "Native American"]);
const WB_COUNTRIES = new Set(("American British Canadian Chinese Croatian Dutch Egyptian Filipino French Greek Indian Irish Italian " +
  "Jamaican Japanese Kenyan Malaysian Mexican Moroccan Polish Portuguese Russian Spanish Thai Tunisian Turkish Ukrainian Vietnamese " +
  "Argentinian Argentine Algerian Australian Venezuelan Norwegian Syrian Uruguayan Slovak Afghan Lebanese Persian Iranian Korean " +
  "Indonesian German Hungarian Brazilian Peruvian Nigerian Ethiopian Pakistani Swedish Danish Finnish Austrian Swiss Belgian Czech " +
  "Romanian Bulgarian Serbian Iraqi Cuban Colombian Chilean Ghanaian Nepalese Bangladeshi Singaporean Taiwanese " +
  "Icelandic Georgian Armenian Burmese Cambodian Laotian Mongolian Tibetan Bosnian Slovenian Lithuanian Latvian Estonian Belarusian " +
  "Albanian Maltese Cypriot Jordanian Palestinian Yemeni Emirati Kuwaiti Somali Sudanese Ugandan Tanzanian Zimbabwean Cameroonian " +
  "Senegalese Ivorian Malagasy Mauritian Haitian Dominican Trinidadian Barbadian Guatemalan Salvadoran Honduran Nicaraguan " +
  "Panamanian Ecuadorian Bolivian Paraguayan Hawaiian Cajun Creole Jewish English Scottish Welsh Sri Lankan South African " +
  "Puerto Rican Costa Rican New Zealand Saudi Arabian Tex-Mex Southern U.S. Bengali Punjabi Gujarati Sichuan Cantonese " +
  "Hong Kong Okinawan Sicilian Tuscan Neapolitan Basque Catalan Provençal Bavarian Malay Hmong Goan Kerala Hyderabadi Mughlai " +
  "Rwandan Zambian Malawian Congolese Eritrean Liberian Sierra Leonean Gambian Beninese Togolese Burkinabe Malian Nigerien " +
  "Guyanese Surinamese Belizean Bahamian Bermudian Fijian Samoan Tongan Uzbek Kazakh Kyrgyz Tajik Turkmen Azerbaijani Bhutanese " +
  "Maldivian Omani Qatari Bahraini Libyan Mauritanian Chadian Angolan Mozambican Namibian Botswanan Basotho Swazi Luxembourgish " +
  "Monegasque Andorran Macedonian Montenegrin Moldovan Kosovar Faroese Greenlandic Inuit Chamorro Aboriginal").split(" ")
  .concat(["Sri Lankan", "South African", "Puerto Rican", "Costa Rican", "New Zealand", "Saudi Arabian", "Southern U.S.",
    "Hong Kong", "Sierra Leonean"]));
const WB_ALIAS = { Argentine: "Argentinian", Iranian: "Persian", English: "British", Scottish: "British", Welsh: "British",
  Creole: "American", Cajun: "American", "Tex-Mex": "Mexican", "Southern U.S.": "American", Bengali: "Indian", Punjabi: "Indian",
  Gujarati: "Indian", Goan: "Indian", Kerala: "Indian", Hyderabadi: "Indian", Mughlai: "Indian", Sichuan: "Chinese",
  Cantonese: "Chinese", "Hong Kong": "Chinese", Okinawan: "Japanese", Sicilian: "Italian", Tuscan: "Italian", Neapolitan: "Italian",
  Basque: "Spanish", Catalan: "Spanish", "Provençal": "French", Bavarian: "German", Malay: "Malaysian", Arab: "Middle Eastern",
  Levantine: "Middle Eastern", Oceania: "Oceanian", Latin: "Latin American" };

function cuisineFromCategories(categories) {
  let region = null;
  for (const c of categories) {
    const m = c.match(/^Category:(.+?) recipes$/);
    if (!m) continue;
    const adj = m[1].replace(/^Cuisine of (the )?/i, "").trim();
    if (WB_COUNTRIES.has(adj)) return fixCuisine(WB_ALIAS[adj] || adj);
    if (WB_REGIONS.has(adj) && !region) region = WB_ALIAS[adj] || adj;
  }
  return region;
}

// Fetches every page in Category:Recipes (50 at a time, with wikitext and categories).
async function wikibooksRecipes() {
  const out = [];
  const pages = new Map();
  let cont = {};
  let requests = 0;
  do {
    const params = new URLSearchParams({
      action: "query", generator: "categorymembers", gcmtitle: "Category:Recipes", gcmnamespace: "102", gcmlimit: "50",
      prop: "revisions|categories", rvprop: "content", rvslots: "main", cllimit: "max", ...cont
    });
    const d = await getJson(`${WB}${params}`);
    requests++;
    for (const p of d.query?.pages || []) {
      const page = pages.get(p.pageid) || { title: p.title, text: null, categories: [] };
      if (p.revisions?.[0]?.slots?.main?.content) page.text = p.revisions[0].slots.main.content;
      if (p.categories) page.categories.push(...p.categories.map(c => c.title));
      pages.set(p.pageid, page);
    }
    cont = d.continue ? Object.fromEntries(Object.entries(d.continue).filter(([k]) => k !== "continue")) : null;
    if (d.continue?.continue) cont.continue = d.continue.continue;
    process.stdout.write(`\r  Wikibooks: ${pages.size} pages fetched (${requests} requests)`);
    await sleep(700);
  } while (cont);
  process.stdout.write("\n");

  let noCuisine = 0;
  for (const page of pages.values()) {
    if (!page.text || /^#redirect/i.test(page.text.trim())) continue;
    const cuisine = cuisineFromCategories(page.categories);
    if (!cuisine) { noCuisine++; continue; }
    const r = parseWikibook(page.title, page.text, page.categories, cuisine);
    if (r) out.push(r);
  }
  console.log(`  Wikibooks: ${noCuisine} pages skipped (no cuisine category)`);
  return out;
}

// ---------- Build ----------

const norm = s => s.toLowerCase().replace(/[^a-z]/g, "");

console.log("Loading house recipes…");
const house = houseRecipes();
console.log("Loading TheMealDB…");
const mealdb = await mealDbRecipes();
console.log(`  TheMealDB: ${mealdb.length}`);
console.log("Loading Wikibooks Cookbook…");
const wikibooks = await wikibooksRecipes();
console.log(`  Wikibooks usable: ${wikibooks.length}`);

// Merge, preferring TheMealDB (photo + video) when names collide.
const byName = new Map();
for (const r of [...mealdb, ...house, ...wikibooks]) {
  if (!r.cuisine) continue;
  // Israeli cuisine is excluded from Daily Meal by request.
  if (r.cuisine === "Israeli" || /\bisraeli\b/i.test(r.name)) continue;
  // Dishes many users and store reviewers find upsetting (dog meat, shark fin, horse) are left out.
  if (/\b(dog|shark fin|horse|cavallo)\b/i.test(r.name) && !/hot ?dog/i.test(r.name)) continue;
  const key = norm(r.name);
  if (!byName.has(key)) byName.set(key, r);
}
const ids = new Set();
const recipes = [...byName.values()].map(r => {
  let id = r.id || slug(r.name);
  while (ids.has(id)) id += "-2";
  ids.add(id);
  // Estimated nutrition per serving (see tools/nutrition.mjs), then drop build-only fields.
  const servingsHint = r._servings || (r.src === "house" ? 2 : null);
  const nutrition = estimateNutrition(r, servingsHint);
  const { _servings, ...rest } = r;
  // Decode HTML entities and drop stray markup the sources left in the text.
  return { ...rest, name: cleanText(r.name), steps: r.steps.map(cleanText), id, ...nutrition, ingredients: r.ingredients.map(({ n, t }) => ({ n, t: cleanText(t) })) };
}).sort((a, b) => a.name.localeCompare(b.name));

const cuisines = {};
for (const r of recipes) cuisines[r.cuisine] = (cuisines[r.cuisine] || 0) + 1;

const header = `// Generated by tools/build-recipes.mjs on ${new Date().toISOString().slice(0, 10)} — do not edit by hand.\n` +
  `// Sources: Daily Meal house recipes; TheMealDB (themealdb.com); Wikibooks Cookbook (CC BY-SA 4.0, en.wikibooks.org/wiki/Cookbook).\n`;
fs.mkdirSync(path.join(ROOT, "data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "data/recipes.js"), `${header}const RECIPES = ${JSON.stringify(recipes)};\n`);

console.log(`\nTotal recipes: ${recipes.length}`);
console.log(`With photos: ${recipes.filter(r => r.photo).length}, with videos: ${recipes.filter(r => r.video).length}`);
console.log(`Cuisines (${Object.keys(cuisines).length}):`, Object.entries(cuisines).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(", "));
