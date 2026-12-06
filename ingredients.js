// Ingredient rules for Daily Meal: pantry staples, allergens and spelling aliases.
// Recipe ingredient names are lowercase and singular ("cherry tomato", "chicken breast").

// Counted as "already in your kitchen" when the pantry-staples switch is on.
function isStaple(name) {
  return /^(?:sea |kosher |table |fine )?salt(?: and (?:black )?pepper)?$/.test(name) ||
    /^(?:ground |cracked )?(?:black |white )?pepper(?:corn)?$/.test(name) ||
    /^(?:cold |hot |warm |boiling |iced )?water$/.test(name) ||
    /^(?:extra virgin |light )?(?:olive|vegetable|sunflower|canola|cooking|rapeseed|corn|neutral)? ?oil$/.test(name) ||
    /^(?:caster |granulated |white )?sugar$/.test(name) ||
    name === "ice";
}

// Common allergens. A recipe ingredient is flagged when it contains one of `terms`
// as a whole word, unless it contains one of the `except` phrases.
// General guide only — product formulations vary, so always check labels.
const ALLERGENS = [
  { id: "gluten", name: "Gluten / Wheat", emoji: "🌾",
    terms: ["flour", "bread", "breadcrumb", "pasta", "spaghetti", "noodle", "macaroni", "penne", "linguine", "fettuccine",
      "tagliatelle", "lasagne", "lasagna", "ravioli", "tortellini", "fusilli", "rigatoni", "farfalle", "orzo", "vermicelli",
      "couscous", "bulgur", "barley", "rye", "semolina", "wheat", "spelt", "tortilla", "pita", "naan", "bun", "bread roll", "bagel",
      "pastry", "filo", "phyllo", "puff pastry", "biscuit", "cracker", "cake", "soy sauce", "beer", "udon", "ramen", "panko",
      "crouton", "muffin", "brioche", "croissant", "baguette", "ciabatta", "dumpling wrapper", "wonton wrapper", "seitan"],
    except: ["rice flour", "corn flour", "cornflour", "almond flour", "coconut flour", "chickpea flour", "gram flour",
      "potato flour", "tapioca flour", "rice noodle", "glass noodle", "corn tortilla", "gluten-free", "gluten free", "buckwheat",
      "cauliflower", "breadfruit", "tamari", "rice paper", "spring roll", "roll of"] },
  { id: "dairy", name: "Dairy / Milk", emoji: "🥛",
    terms: ["milk", "butter", "cheese", "cream", "yogurt", "yoghurt", "parmesan", "parmigiano", "mozzarella", "cheddar",
      "feta", "ricotta", "mascarpone", "ghee", "buttermilk", "crème fraîche", "creme fraiche", "paneer", "halloumi",
      "custard", "ice cream", "gruyere", "gruyère", "brie", "camembert", "gouda", "pecorino", "stilton", "quark", "kefir",
      "labneh", "whey", "casein", "condensed milk", "evaporated milk", "milk powder", "emmental", "manchego"],
    except: ["coconut milk", "coconut cream", "almond milk", "soy milk", "soya milk", "oat milk", "rice milk", "cashew milk",
      "peanut butter", "almond butter", "cashew butter", "cocoa butter", "nut butter", "seed butter", "apple butter",
      "cream of tartar", "vegan", "dairy-free", "dairy free", "butternut", "butter bean", "creamed coconut"] },
  { id: "egg", name: "Eggs", emoji: "🥚",
    terms: ["egg", "egg yolk", "egg white", "mayonnaise", "mayo", "meringue", "aioli", "egg noodle", "hollandaise", "brioche"],
    except: ["eggplant", "egg-free", "vegan mayo"] },
  { id: "fish", name: "Fish", emoji: "🐟",
    terms: ["fish", "salmon", "tuna", "cod", "haddock", "anchovy", "sardine", "mackerel", "trout", "tilapia", "halibut",
      "sea bass", "bass", "snapper", "swordfish", "pollock", "herring", "catfish", "monkfish", "sole", "plaice", "hake",
      "kipper", "fish sauce", "worcestershire sauce", "bonito", "dashi", "caviar", "roe", "codfish", "saltfish", "stockfish",
      "milkfish", "sweetfish", "bangus", "flathead", "barramundi", "mahi", "carp", "pike", "perch", "eel", "skate", "whitebait",
      "bacalao", "bacalhau", "lutefisk", "surimi", "fish fillet", "fillet of fish", "pilchard", "sprat", "brisling",
      "turbot", "bream", "dory", "grouper", "mullet", "sturgeon", "char", "whiting", "coley", "pollack", "smelt", "shad",
      "wahoo", "kingfish", "yellowtail", "hamachi", "unagi", "katsuobushi", "anchovies", "sardines", "pilchards", "gefilte"],
    except: [] },
  { id: "shellfish", name: "Shellfish", emoji: "🦐",
    terms: ["shrimp", "prawn", "crab", "lobster", "mussel", "clam", "oyster", "scallop", "squid", "calamari", "octopus",
      "crayfish", "langoustine", "cockle", "shellfish", "oyster sauce"],
    except: ["oyster mushroom"] },
  { id: "peanut", name: "Peanuts", emoji: "🥜",
    terms: ["peanut", "peanut butter", "groundnut", "satay"], except: [] },
  { id: "tree-nut", name: "Tree nuts", emoji: "🌰",
    terms: ["almond", "walnut", "cashew", "pecan", "pistachio", "hazelnut", "macadamia", "pine nut", "brazil nut",
      "praline", "marzipan", "nutella", "amaretto", "frangipane", "chestnut"],
    except: ["water chestnut"] },
  { id: "soy", name: "Soy", emoji: "🫛",
    terms: ["soy", "soya", "soy sauce", "tofu", "edamame", "miso", "tempeh", "tamari"], except: [] },
  { id: "sesame", name: "Sesame", emoji: "⚪",
    terms: ["sesame", "tahini", "halva", "za'atar", "zaatar"], except: [] },
  { id: "legume", name: "Legumes", emoji: "🫘",
    terms: ["chickpea", "lentil", "bean", "pea", "split pea", "fava", "hummus", "dal", "dhal", "gram flour"],
    except: ["vanilla bean", "coffee bean", "cocoa bean", "jelly bean", "green bean", "runner bean", "snow pea",
      "sugar snap pea", "peanut", "pear", "pearl", "peach", "pecan"] }
];

// Ingredient groups used by food preferences.
const MEAT = {
  terms: ["chicken", "beef", "pork", "lamb", "mutton", "veal", "goat", "bacon", "ham", "sausage", "chorizo", "salami",
    "pepperoni", "prosciutto", "pancetta", "turkey", "duck", "goose", "venison", "rabbit", "steak", "mince", "meatball",
    "meat", "gelatin", "gelatine", "lard", "suet", "oxtail", "liver", "brisket", "rib", "ribs", "chop", "pheasant", "quail",
    "kidney", "tripe", "bone marrow", "dripping", "jerky", "hot dog", "frankfurter", "bratwurst", "merguez", "pastrami"],
  except: ["vegetable stock", "vegetarian", "vegan", "meat-free", "plant-based", "mincemeat", "kidney bean", "meat substitute",
    "mushroom", "chickpea", "lamb's lettuce", "chop suey", "jackfruit"]
};
const SEAFOOD = {
  terms: [...ALLERGENS.find(a => a.id === "fish").terms, ...ALLERGENS.find(a => a.id === "shellfish").terms],
  except: ["oyster mushroom", "vegan fish sauce"]
};
const ANIMAL_PRODUCTS = {
  terms: ["honey", "gelatin", "gelatine", "lard", "suet", "anchovy"], except: []
};
const PORK_ALCOHOL = {
  terms: ["pork", "bacon", "ham", "lard", "chorizo", "salami", "pepperoni", "prosciutto", "pancetta", "gelatin", "gelatine",
    "wine", "beer", "rum", "brandy", "vodka", "whisky", "whiskey", "sherry", "liqueur", "sake", "mirin", "cider", "port",
    "marsala", "gin", "tequila", "bourbon", "cognac", "kirsch", "amaretto", "cointreau", "grand marnier", "champagne",
    "prosecco", "vermouth", "stout", "ale", "lager", "madeira", "calvados", "schnapps", "kahlua", "baileys", "triple sec"],
  except: ["wine vinegar", "cider vinegar", "rice vinegar", "ginger ale", "non-alcoholic", "hamburger bun"]
};
const NOT_PALEO = {
  terms: [...ALLERGENS.find(a => a.id === "gluten").terms, ...ALLERGENS.find(a => a.id === "dairy").terms,
    ...ALLERGENS.find(a => a.id === "legume").terms, "rice", "oat", "corn", "sugar", "syrup", "quinoa", "potato",
    "cornflour", "cornstarch", "soy", "tofu", "peanut", "margarine", "ketchup"],
  except: ["sweet potato", "coconut", "ghee", "almond flour", "coconut flour", "cauliflower rice", "maple syrup", "honey"]
};
const allergen = id => ALLERGENS.find(a => a.id === id);

// Food preferences: a recipe fits when it contains nothing from the listed groups.
// Diet plans: a recipe fits when its estimated nutrition per serving matches the rule.
const DIETS = [
  { id: "vegetarian", kind: "pref", name: "Vegetarian", emoji: "🥦", desc: "No meat or fish", avoid: [MEAT, SEAFOOD] },
  { id: "vegan", kind: "pref", name: "Vegan", emoji: "🌱", desc: "No animal products",
    avoid: [MEAT, SEAFOOD, allergen("dairy"), allergen("egg"), ANIMAL_PRODUCTS] },
  { id: "pescatarian", kind: "pref", name: "Pescatarian", emoji: "🐟", desc: "Fish, but no meat", avoid: [MEAT] },
  { id: "gluten-free", kind: "pref", name: "Gluten-free", emoji: "🌾", desc: "No wheat, barley or rye", avoid: [allergen("gluten")] },
  { id: "dairy-free", kind: "pref", name: "Dairy-free", emoji: "🥛", desc: "No milk, cheese or butter", avoid: [allergen("dairy")] },
  { id: "halal", kind: "pref", name: "No pork & alcohol", emoji: "☪️", desc: "Pork- and alcohol-free", avoid: [PORK_ALCOHOL] },
  { id: "keto", kind: "plan", name: "Keto", emoji: "🥑", desc: "≤ 20 g carbs per serving",
    fits: r => r.carbs <= 20 && (r.carbs * 4) / Math.max(r.kcal, 1) <= 0.12 },
  { id: "low-carb", kind: "plan", name: "Low-carb", emoji: "🥩", desc: "Under 26% of calories from carbs",
    fits: r => (r.carbs * 4) / Math.max(r.kcal, 1) < 0.26 },
  { id: "high-protein", kind: "plan", name: "High-protein", emoji: "💪", desc: "25 g+ protein per serving",
    fits: r => r.protein >= 25 && (r.protein * 4) / Math.max(r.kcal, 1) >= 0.2 },
  { id: "low-calorie", kind: "plan", name: "Low-calorie", emoji: "🔥", desc: "Under 450 kcal per serving", fits: r => r.kcal < 450 },
  { id: "paleo", kind: "plan", name: "Paleo", emoji: "🍖", desc: "No grains, dairy, legumes or sugar", avoid: [NOT_PALEO] }
];

// Maps common user spellings/synonyms to the names recipes use.
const ALIASES = {
  eggs: "egg", mince: "ground beef", "minced beef": "ground beef", "beef mince": "ground beef",
  scallion: "spring onion", "green onion": "spring onion", capsicum: "bell pepper", peppers: "bell pepper",
  aubergine: "eggplant", courgette: "zucchini", coriander: "cilantro", chilli: "chili", chillies: "chili",
  yoghurt: "yogurt", mayo: "mayonnaise", garbanzo: "chickpea", "garbanzo beans": "chickpea",
  "fava beans": "fava bean", ful: "fava bean", "lemon juice": "lemon", "lime juice": "lime",
  "plain flour": "flour", "all-purpose flour": "flour", "all purpose flour": "flour",
  broth: "stock", oats: "oat", oatmeal: "oat", "rolled oats": "oat", "spring onions": "spring onion",
  prawns: "prawn", shrimps: "shrimp", "heavy cream": "double cream", "whipping cream": "double cream",
  soy: "soy sauce", "tomato puree": "tomato paste", passata: "tomato sauce", noodles: "noodle"
};
