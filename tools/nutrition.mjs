// Rough nutrition estimates for recipes, from ingredient amounts.
// Values per 100 g: [kcal, protein g, carbs g, fat g], approximate (USDA-style averages).
// piece = grams for "1" of the item (1 egg, 1 onion…); density = grams per ml for cup/spoon measures.

const N = (kcal, p, c, f, piece = 0, density = 1) => ({ kcal, p, c, f, piece, density });

export const FOODS = {
  // Meat & poultry
  "chicken": N(190, 27, 0, 9, 170), "chicken breast": N(165, 31, 0, 3.6, 170), "chicken thigh": N(209, 26, 0, 11, 110),
  "chicken wing": N(203, 30, 0, 8, 35), "chicken leg": N(214, 27, 0, 11, 180), "whole chicken": N(215, 18, 0, 15, 1500),
  "beef": N(250, 26, 0, 17, 250), "ground beef": N(254, 17, 0, 20), "steak": N(271, 25, 0, 19, 250), "brisket": N(250, 25, 0, 17),
  "lamb": N(294, 25, 0, 21, 200), "ground lamb": N(282, 17, 0, 23), "mutton": N(294, 25, 0, 21), "goat": N(143, 27, 0, 3),
  "pork": N(242, 27, 0, 14, 200), "ground pork": N(263, 17, 0, 21), "pork belly": N(518, 9, 0, 53), "bacon": N(541, 37, 1.4, 42, 12),
  "ham": N(145, 21, 1.5, 6, 25), "sausage": N(301, 12, 2, 27, 75), "chorizo": N(455, 24, 2, 38, 80), "salami": N(407, 22, 2, 34, 8),
  "turkey": N(189, 29, 0, 7, 150), "duck": N(337, 19, 0, 28, 300), "veal": N(172, 24, 0, 8, 150), "venison": N(158, 30, 0, 3),
  "liver": N(135, 20, 4, 4), "meatball": N(250, 15, 8, 17, 30), "oxtail": N(262, 30, 0, 15),
  // Fish & seafood
  "salmon": N(208, 20, 0, 13, 150), "tuna": N(116, 26, 0, 1, 140), "cod": N(82, 18, 0, 0.7, 150), "haddock": N(90, 20, 0, 0.6, 150),
  "fish": N(100, 20, 0, 2, 150), "white fish": N(90, 19, 0, 1, 150), "mackerel": N(205, 19, 0, 14, 150), "sardine": N(208, 25, 0, 11, 25),
  "anchovy": N(210, 29, 0, 10, 4), "trout": N(148, 21, 0, 7, 150), "prawn": N(99, 24, 0.2, 0.3, 12), "shrimp": N(99, 24, 0.2, 0.3, 10),
  "mussel": N(172, 24, 7, 4.5, 10), "clam": N(148, 26, 5, 2, 10), "squid": N(92, 16, 3, 1.4, 100), "crab": N(97, 19, 0, 1.5),
  "lobster": N(89, 19, 0, 0.9, 500), "scallop": N(111, 20, 5, 0.8, 20), "smoked salmon": N(117, 18, 0, 4.3),
  // Eggs & dairy
  "egg": N(143, 12.6, 0.7, 9.5, 50), "egg yolk": N(322, 16, 3.6, 27, 17), "egg white": N(52, 11, 0.7, 0.2, 33),
  "milk": N(61, 3.2, 4.8, 3.3, 0, 1.03), "butter": N(717, 0.9, 0.1, 81, 113, 0.96), "cheese": N(403, 25, 1.3, 33, 0, 0.45),
  "cheddar": N(403, 25, 1.3, 33, 0, 0.45), "parmesan": N(431, 38, 4, 29, 0, 0.4), "mozzarella": N(280, 28, 3, 17, 125, 0.45),
  "feta": N(264, 14, 4, 21, 0, 0.6), "cream cheese": N(342, 6, 4, 34, 0, 1), "goat cheese": N(364, 22, 0, 30),
  "ricotta": N(174, 11, 3, 13, 0, 1), "mascarpone": N(429, 4.6, 4.8, 44, 0, 1), "halloumi": N(321, 21, 2, 25, 250),
  "cream": N(340, 2, 3, 36), "double cream": N(340, 2, 3, 36), "heavy cream": N(340, 2, 3, 36), "single cream": N(193, 3, 4, 19),
  "whipping cream": N(340, 2, 3, 36), "sour cream": N(193, 2.4, 4.6, 19), "creme fraiche": N(292, 2.4, 2.6, 30),
  "yogurt": N(61, 3.5, 4.7, 3.3), "greek yogurt": N(97, 9, 4, 5), "buttermilk": N(40, 3.3, 4.8, 0.9),
  "condensed milk": N(321, 8, 54, 9, 0, 1.3), "evaporated milk": N(134, 7, 10, 7.6, 0, 1.05), "ghee": N(900, 0, 0, 100, 0, 0.91),
  "ice cream": N(207, 3.5, 24, 11, 0, 0.55), "custard": N(122, 4, 17, 4.5),
  // Plant milks & coconut
  "coconut milk": N(197, 2, 3, 21, 400), "coconut cream": N(330, 3.6, 6.7, 35, 400), "coconut": N(660, 7, 24, 65, 0, 0.35),
  "almond milk": N(15, 0.6, 0.3, 1.1), "soy milk": N(54, 3.3, 6, 1.8), "oat milk": N(46, 1, 6.7, 1.5),
  // Grains, bread & pasta (dry weights)
  "flour": N(364, 10, 76, 1, 0, 0.53), "self-raising flour": N(350, 9, 74, 1.3, 0, 0.53), "bread flour": N(361, 12, 73, 1.7, 0, 0.53),
  "wholemeal flour": N(340, 13, 72, 2.5, 0, 0.5), "cornflour": N(381, 0.3, 91, 0.1, 0, 0.5), "cornstarch": N(381, 0.3, 91, 0.1, 0, 0.5),
  "bread": N(265, 9, 49, 3.2, 30), "breadcrumb": N(395, 13, 72, 5, 0, 0.45), "bun": N(280, 9, 50, 4.5, 55), "roll": N(280, 9, 50, 4.5, 55),
  "tortilla": N(310, 8, 52, 8, 45), "pita": N(275, 9, 56, 1.2, 60), "naan": N(290, 9, 50, 6, 90), "baguette": N(270, 9, 55, 1.5, 250),
  "pasta": N(371, 13, 75, 1.5, 0, 0.6), "spaghetti": N(371, 13, 75, 1.5), "macaroni": N(371, 13, 75, 1.5, 0, 0.6),
  "penne": N(371, 13, 75, 1.5, 0, 0.45), "lasagne": N(371, 13, 75, 1.5, 20), "noodle": N(360, 12, 72, 2, 0, 0.4),
  "egg noodle": N(384, 14, 71, 4.4), "rice noodle": N(364, 6, 80, 0.6), "rice": N(360, 7, 79, 0.7, 0, 0.85),
  "basmati rice": N(360, 7, 79, 0.7, 0, 0.85), "arborio rice": N(360, 7, 79, 0.7, 0, 0.85), "oat": N(389, 17, 66, 7, 0, 0.4),
  "couscous": N(376, 13, 77, 0.6, 0, 0.7), "bulgur": N(342, 12, 76, 1.3, 0, 0.6), "quinoa": N(368, 14, 64, 6, 0, 0.75),
  "polenta": N(370, 8, 79, 1.8, 0, 0.65), "cornmeal": N(370, 8, 79, 1.8, 0, 0.65), "semolina": N(360, 13, 73, 1, 0, 0.65),
  "barley": N(352, 10, 78, 1.2, 0, 0.8), "puff pastry": N(558, 7, 46, 38, 320), "pastry": N(520, 6, 55, 31, 320),
  "filo": N(299, 7, 53, 6, 20), "cracker": N(430, 9, 70, 13, 8), "biscuit": N(480, 6, 65, 22, 12), "cereal": N(380, 7, 84, 2, 0, 0.15),
  // Vegetables
  "onion": N(40, 1.1, 9, 0.1, 110, 0.6), "spring onion": N(32, 1.8, 7, 0.2, 15), "shallot": N(72, 2.5, 17, 0.1, 30),
  "garlic": N(149, 6.4, 33, 0.5, 5, 0.6), "tomato": N(18, 0.9, 3.9, 0.2, 120, 0.9), "cherry tomato": N(18, 0.9, 3.9, 0.2, 15),
  "chopped tomato": N(21, 1, 4, 0.2, 400), "tomato paste": N(82, 4.3, 19, 0.5, 0, 1.1), "tomato sauce": N(29, 1.3, 6, 0.2, 0, 1.03),
  "potato": N(77, 2, 17, 0.1, 200, 0.65), "sweet potato": N(86, 1.6, 20, 0.1, 200), "carrot": N(41, 0.9, 10, 0.2, 60, 0.55),
  "celery": N(16, 0.7, 3, 0.2, 40, 0.5), "bell pepper": N(31, 1, 6, 0.3, 150, 0.55), "red pepper": N(31, 1, 6, 0.3, 150, 0.55),
  "green pepper": N(20, 0.9, 4.6, 0.2, 150, 0.55), "chili": N(40, 2, 9, 0.4, 15), "jalapeno": N(29, 0.9, 6.5, 0.4, 15),
  "mushroom": N(22, 3, 3.3, 0.3, 18, 0.35), "spinach": N(23, 2.9, 3.6, 0.4, 0, 0.15), "lettuce": N(15, 1.4, 2.9, 0.2, 300, 0.2),
  "cabbage": N(25, 1.3, 6, 0.1, 900, 0.35), "broccoli": N(34, 2.8, 7, 0.4, 300, 0.4), "cauliflower": N(25, 1.9, 5, 0.3, 600, 0.45),
  "zucchini": N(17, 1.2, 3.1, 0.3, 200), "courgette": N(17, 1.2, 3.1, 0.3, 200), "eggplant": N(25, 1, 6, 0.2, 300),
  "aubergine": N(25, 1, 6, 0.2, 300), "cucumber": N(15, 0.7, 3.6, 0.1, 300, 0.55), "pea": N(81, 5, 14, 0.4, 0, 0.6),
  "green bean": N(31, 1.8, 7, 0.2, 0, 0.45), "corn": N(86, 3.3, 19, 1.4, 150, 0.65), "sweetcorn": N(86, 3.3, 19, 1.4, 0, 0.65),
  "avocado": N(160, 2, 9, 15, 150), "leek": N(61, 1.5, 14, 0.3, 150), "pumpkin": N(26, 1, 6.5, 0.1, 0, 0.5),
  "squash": N(45, 1, 12, 0.1, 800), "beetroot": N(43, 1.6, 10, 0.2, 100), "kale": N(49, 4.3, 9, 0.9, 0, 0.1),
  "asparagus": N(20, 2.2, 3.9, 0.1, 16), "okra": N(33, 1.9, 7, 0.2, 12), "ginger": N(80, 1.8, 18, 0.8, 15, 0.6),
  "olive": N(115, 0.8, 6, 11, 4, 0.6), "caper": N(23, 2.4, 4.9, 0.9, 0, 0.6), "pickle": N(11, 0.3, 2.3, 0.2, 35),
  "bean sprout": N(30, 3, 6, 0.2, 0, 0.4), "radish": N(16, 0.7, 3.4, 0.1, 10), "turnip": N(28, 0.9, 6.4, 0.1, 120),
  "parsnip": N(75, 1.2, 18, 0.3, 120), "artichoke": N(47, 3.3, 11, 0.2, 120), "fennel": N(31, 1.2, 7, 0.2, 230),
  // Herbs & spices (tiny amounts)
  "parsley": N(36, 3, 6, 0.8, 30, 0.1), "cilantro": N(23, 2, 4, 0.5, 30, 0.1), "basil": N(23, 3, 2.7, 0.6, 1, 0.1),
  "mint": N(70, 3.8, 15, 0.9, 1, 0.1), "dill": N(43, 3.5, 7, 1.1, 1, 0.1), "thyme": N(101, 5.6, 24, 1.7, 1, 0.2),
  "rosemary": N(131, 3.3, 21, 5.9, 1, 0.2), "oregano": N(265, 9, 69, 4.3, 1, 0.3), "bay leaf": N(313, 7.6, 75, 8.4, 0.2),
  "spice": N(300, 12, 55, 10, 0, 0.5), "powder": N(300, 12, 55, 10, 0, 0.5), "seasoning": N(250, 8, 50, 5, 0, 0.5),
  "cinnamon": N(247, 4, 81, 1.2, 3, 0.5), "vanilla": N(288, 0.1, 13, 0.1, 2, 1), "salt": N(0, 0, 0, 0, 0, 1.2),
  "black pepper": N(251, 10, 64, 3.3, 0, 0.5), "pepper": N(251, 10, 64, 3.3, 0, 0.5), "water": N(0, 0, 0, 0), "ice": N(0, 0, 0, 0),
  // Fruit
  "lemon": N(29, 1.1, 9, 0.3, 60), "lime": N(30, 0.7, 10, 0.2, 45), "orange": N(47, 0.9, 12, 0.1, 130),
  "apple": N(52, 0.3, 14, 0.2, 180, 0.55), "banana": N(89, 1.1, 23, 0.3, 120, 0.6), "berry": N(50, 0.7, 12, 0.3, 0, 0.6),
  "strawberry": N(32, 0.7, 7.7, 0.3, 12, 0.6), "blueberry": N(57, 0.7, 14, 0.3, 0, 0.6), "raspberry": N(52, 1.2, 12, 0.7, 0, 0.5),
  "mango": N(60, 0.8, 15, 0.4, 200), "pineapple": N(50, 0.5, 13, 0.1, 900, 0.65), "pear": N(57, 0.4, 15, 0.1, 180),
  "peach": N(39, 0.9, 10, 0.3, 150), "cherry": N(63, 1, 16, 0.2, 8), "grape": N(69, 0.7, 18, 0.2, 5), "raisin": N(299, 3, 79, 0.5, 0, 0.65),
  "sultana": N(299, 3, 79, 0.5, 0, 0.65), "date": N(282, 2.5, 75, 0.4, 8), "apricot": N(48, 1.4, 11, 0.4, 35),
  "dried apricot": N(241, 3.4, 63, 0.5, 8), "fig": N(74, 0.8, 19, 0.3, 50), "pomegranate": N(83, 1.7, 19, 1.2, 250),
  "orange juice": N(45, 0.7, 10, 0.2), "lemon juice": N(22, 0.4, 7, 0.2), "lime juice": N(25, 0.4, 8, 0.1),
  // Legumes, nuts & seeds (cooked/canned legumes)
  "chickpea": N(160, 8, 25, 2.6, 0, 0.65), "lentil": N(300, 22, 52, 1, 0, 0.8), "red lentil": N(330, 24, 57, 1.5, 0, 0.8),
  "bean": N(130, 8.5, 22, 0.6, 0, 0.7), "kidney bean": N(127, 8.7, 22, 0.5, 0, 0.7), "black bean": N(132, 8.9, 24, 0.5, 0, 0.7),
  "fava bean": N(110, 7.6, 19, 0.4, 0, 0.7), "butter bean": N(115, 7.8, 21, 0.4, 0, 0.7), "baked bean": N(94, 4.8, 16, 0.4, 0, 1),
  "tofu": N(76, 8, 1.9, 4.8, 400), "peanut": N(567, 26, 16, 49, 0, 0.6), "peanut butter": N(588, 25, 20, 50, 0, 1.1),
  "almond": N(579, 21, 22, 50, 1.2, 0.6), "ground almond": N(579, 21, 22, 50, 0, 0.4), "walnut": N(654, 15, 14, 65, 4, 0.5),
  "cashew": N(553, 18, 30, 44, 1.5, 0.6), "pine nut": N(673, 14, 13, 68, 0, 0.6), "pistachio": N(560, 20, 28, 45, 0, 0.6),
  "hazelnut": N(628, 15, 17, 61, 1, 0.6), "pecan": N(691, 9, 14, 72, 0, 0.5), "tahini": N(595, 17, 21, 54, 0, 1),
  "sesame seed": N(573, 18, 23, 50, 0, 0.6), "sesame": N(573, 18, 23, 50, 0, 0.6), "seed": N(550, 20, 25, 45, 0, 0.6),
  // Fats, sugars & condiments
  "oil": N(884, 0, 0, 100, 0, 0.92), "olive oil": N(884, 0, 0, 100, 0, 0.92), "lard": N(902, 0, 0, 100, 0, 0.92),
  "margarine": N(717, 0.2, 0.7, 80, 0, 0.96), "sugar": N(387, 0, 100, 0, 4, 0.85), "brown sugar": N(380, 0, 98, 0, 0, 0.85),
  "icing sugar": N(389, 0, 100, 0, 0, 0.5), "honey": N(304, 0.3, 82, 0, 0, 1.42), "maple syrup": N(260, 0, 67, 0, 0, 1.32),
  "golden syrup": N(325, 0, 81, 0, 0, 1.4), "syrup": N(280, 0, 70, 0, 0, 1.33), "molasses": N(290, 0, 75, 0.1, 0, 1.4),
  "chocolate": N(546, 5, 61, 31, 0, 0.6), "dark chocolate": N(598, 7.8, 46, 43, 0, 0.6), "cocoa": N(228, 20, 58, 14, 0, 0.4),
  "jam": N(250, 0.4, 63, 0, 0, 1.3), "mayonnaise": N(680, 1, 0.6, 75, 0, 0.9), "ketchup": N(112, 1.7, 26, 0.3, 0, 1.1),
  "mustard": N(66, 4.4, 5.8, 4, 0, 1.05), "soy sauce": N(53, 8, 5, 0.6, 0, 1.15), "fish sauce": N(35, 5, 3.6, 0, 0, 1.2),
  "oyster sauce": N(51, 1.4, 11, 0.3, 0, 1.2), "worcestershire sauce": N(78, 0, 19, 0, 0, 1.1), "sauce": N(100, 2, 15, 3, 0, 1.1),
  "hot sauce": N(11, 0.5, 1.8, 0.4, 0, 1), "vinegar": N(18, 0, 0.04, 0, 0, 1), "wine": N(85, 0.1, 2.6, 0, 0, 1),
  "beer": N(43, 0.5, 3.6, 0, 330), "stock": N(5, 0.5, 0.4, 0.2, 0, 1), "broth": N(5, 0.5, 0.4, 0.2, 0, 1),
  "stock cube": N(200, 10, 20, 10, 10), "gelatin": N(335, 86, 0, 0, 7, 0.7), "yeast": N(325, 40, 41, 7.6, 7, 0.6),
  "baking powder": N(53, 0, 28, 0, 0, 0.9), "baking soda": N(0, 0, 0, 0, 0, 1.1), "pesto": N(418, 5, 6, 42, 0, 1),
  "curry paste": N(150, 3, 12, 10, 0, 1.1), "paste": N(150, 4, 18, 6, 0, 1.1), "harissa": N(120, 3, 12, 7, 0, 1.1),
  "hummus": N(166, 8, 14, 10, 0, 1), "salsa": N(36, 1.5, 7, 0.2, 0, 1),
  "shortening": N(884, 0, 0, 100, 0, 0.9), "treacle": N(290, 0, 75, 0, 0, 1.4), "dulce de leche": N(315, 7, 55, 7, 0, 1.3),
  "brandy": N(231, 0, 0, 0, 0, 0.95), "rum": N(231, 0, 0, 0, 0, 0.95), "sherry": N(140, 0.2, 8, 0, 0, 1),
  "rocket": N(25, 2.6, 3.7, 0.7, 0, 0.1), "arugula": N(25, 2.6, 3.7, 0.7, 0, 0.1), "chive": N(30, 3.3, 4.4, 0.7, 1, 0.1),
  "coriander": N(23, 2, 4, 0.5, 30, 0.1), "scotch bonnet": N(40, 2, 9, 0.4, 10), "plantain": N(122, 1.3, 32, 0.4, 250),
  "paprika": N(282, 14, 54, 13, 0, 0.45), "cumin": N(375, 18, 44, 22, 0, 0.45), "turmeric": N(312, 10, 67, 3, 0, 0.45),
  "nutmeg": N(525, 6, 49, 36, 0, 0.45), "cardamom": N(311, 11, 68, 7, 0.2, 0.45), "allspice": N(263, 6, 72, 9, 0, 0.45),
  "garam masala": N(300, 12, 55, 10, 0, 0.45), "saffron": N(310, 11, 65, 6, 0, 0.3), "clove": N(274, 6, 66, 13, 0.1, 0.45),
  "star anise": N(337, 18, 50, 16, 0.3), "marjoram": N(271, 13, 61, 7, 1, 0.2), "sage": N(315, 11, 61, 13, 1, 0.2),
  "lemongrass": N(99, 1.8, 25, 0.5, 15), "tamarind": N(239, 2.8, 63, 0.6, 0, 1.1), "miso": N(198, 12, 26, 6, 0, 1.1),
  "sorghum flour": N(359, 8, 76, 3.5, 0, 0.5), "hibiscus": N(50, 1, 11, 0.6, 0, 0.1),
  "noodles": N(360, 12, 72, 2, 0, 0.4), "flatbread": N(290, 9, 50, 6, 80), "dough": N(280, 8, 50, 5, 0, 0.9)
};

const UNIT_ML = { tsp: 5, teaspoon: 5, tbsp: 15, tablespoon: 15, tbs: 15, tblsp: 15, tbls: 15, dessertspoon: 10,
  cup: 240, "fl oz": 30, floz: 30, pint: 473, quart: 946, gallon: 3785, ml: 1, millilitre: 1, milliliter: 1,
  cl: 10, dl: 100, l: 1000, litre: 1000, liter: 1000 };
const UNIT_G = { g: 1, gram: 1, gm: 1, gr: 1, kg: 1000, kilogram: 1000, oz: 28.35, ounce: 28.35, lb: 453.6, lbs: 453.6, pound: 453.6,
  pinch: 0.4, dash: 0.6, handful: 30, bunch: 40, sprig: 1, knob: 15, can: 400, tin: 400, packet: 200, pack: 250, package: 250,
  slice: 30, rasher: 12, fillet: 150, breast: 170, thigh: 110, leg: 180, cube: 10, sheet: 20, stick: 113, head: 500, bulb: 50,
  jar: 300, carton: 300, bag: 250 };
const UNIT_RE = new RegExp(`^(${[...Object.keys(UNIT_ML), ...Object.keys(UNIT_G)].sort((a, b) => b.length - a.length)
  .map(u => u.replace(" ", "\\s?")).join("|")})s?\\b\\.?`, "i");
const SIZE = { small: 0.7, medium: 1, large: 1.4, big: 1.4, "extra large": 1.7, jumbo: 1.7 };
const KEYS = Object.keys(FOODS).sort((a, b) => b.length - a.length);
const VULGAR = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };

const keyRes = new Map();
const hasWord = (text, w) => {
  let re = keyRes.get(w);
  if (!re) keyRes.set(w, (re = new RegExp(`(^|[^a-z])${w}([^a-z]|$)`)));
  return re.test(text);
};

export function foodFor(name) {
  if (FOODS[name]) return FOODS[name];
  // Prefer the item's head noun at the end ("chicken stock" → stock), then any match.
  const end = KEYS.find(k => name.endsWith(" " + k) || name.endsWith(k) && hasWord(name, k));
  if (end) return FOODS[end];
  const any = KEYS.find(k => hasWord(name, k));
  return any ? FOODS[any] : null;
}

function parseQuantity(s) {
  s = s.replace(/(\d)([½¼¾⅓⅔⅛])/g, "$1 $2");
  const m = s.match(/^\s*(\d+(?:[.,]\d+)?)?\s*(?:(\d+)\/(\d+))?\s*([½¼¾⅓⅔⅛])?(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?/);
  if (!m || !(m[1] || m[2] || m[4])) return { qty: null, rest: s.trim() };
  let qty = 0;
  if (m[1] && !m[2]) qty += Number(m[1].replace(",", "."));
  if (m[1] && m[2]) qty += Number(m[1]) + Number(m[2]) / Number(m[3]);
  else if (m[2]) qty += Number(m[2]) / Number(m[3]);
  if (m[4]) qty += VULGAR[m[4]];
  if (m[5]) qty = (qty + Number(m[5])) / 2;
  return { qty, rest: s.slice(m[0].length).trim() };
}

// Grams of an ingredient from its measure text ("2 tbsp", "200g", "1 large", "(225 g)").
export function grams(measure, name, food) {
  const text = String(measure || "").toLowerCase().replace(/\s+/g, " ").trim()
    .replace(/^(about|approx\.?|approximately|roughly|around|scant|heaped|heaping|generous|a good|up to|at least)\s+/, "");
  if (/to taste|garnish|to serve|optional|for frying|for greasing|as needed|as required/.test(text) && !/\d/.test(text)) return 0;

  const explicit = text.match(/(\d+(?:\.\d+)?)\s?(g|kg|ml|l)\b/);
  if (explicit) {
    const n = Number(explicit[1]);
    const unit = explicit[2];
    if (unit === "g") return n;
    if (unit === "kg") return n * 1000;
    return n * (unit === "l" ? 1000 : 1) * (food?.density || 1);
  }

  let { qty, rest } = parseQuantity(text);
  rest = rest.replace(/^(x|×)\s*/, "");
  const unitMatch = rest.match(UNIT_RE);
  if (qty === null) {
    if (unitMatch) qty = 1;
    else if (/pinch|dash|sprinkle|drizzle|splash/.test(text)) return 1;
    else if (!text) qty = 1;
    else return food?.piece ? food.piece * 0.5 : 10;
  }
  if (unitMatch) {
    const unit = unitMatch[1].toLowerCase().replace(/\s/g, " ").replace(/s$/, "");
    const key = Object.keys(UNIT_ML).find(u => u === unit || u.replace(" ", "") === unit.replace(" ", ""));
    if (key) return qty * UNIT_ML[key] * (food?.density || 1);
    const gk = Object.keys(UNIT_G).find(u => u === unit);
    if (gk) {
      if (gk === "can" || gk === "tin") return qty * (food?.piece >= 200 ? food.piece : 400);
      return qty * UNIT_G[gk];
    }
  }
  const sizeWord = Object.keys(SIZE).find(sz => rest.startsWith(sz));
  const factor = sizeWord ? SIZE[sizeWord] : 1;
  if (/clove/.test(rest) || /clove/.test(name)) return qty * 5;
  return qty * (food?.piece || 50) * factor;
}

// Default amounts for recipes that list ingredients without measures (per recipe of 2 servings).
const DEFAULT_G = { egg: 100, chicken: 300, beef: 300, "ground beef": 300, salmon: 300, tuna: 150, pasta: 200, rice: 150,
  noodle: 200, bread: 90, cheese: 60, parmesan: 30, feta: 80, milk: 150, butter: 20, cream: 100, oil: 15, "olive oil": 20,
  "vegetable oil": 15, flour: 120, sugar: 20, potato: 400, onion: 110, garlic: 8, tomato: 240, lentil: 150, chickpea: 240 };

export function estimateNutrition(recipe, servingsHint) {
  let kcal = 0, p = 0, c = 0, f = 0, mass = 0;
  for (const ing of recipe.ingredients) {
    const food = foodFor(ing.n);
    let g;
    if (ing.m === undefined) g = DEFAULT_G[ing.n] ?? (food?.piece ? Math.min(food.piece, 150) : 30);
    else g = grams(ing.m, ing.n, food);
    g = Math.min(g, 3000);
    if (!food) { kcal += g * 0.8; c += g * 0.12; p += g * 0.03; f += g * 0.02; mass += g; continue; }
    // Lemons/limes: mostly just the juice gets used.
    const used = /^(lemon|lime)$/.test(ing.n) ? 0.4 : 1;
    kcal += (food.kcal * g * used) / 100; p += (food.p * g * used) / 100; c += (food.c * g * used) / 100; f += (food.f * g * used) / 100;
    mass += g;
  }
  let servings = servingsHint;
  if (!servings) {
    // Dry grains/pulses weigh little but cook up big, so also cap calories per portion.
    if (recipe.type === "Dessert" || recipe.type === "Bread") servings = Math.round(kcal / 320);
    else if (recipe.type === "Drink") servings = Math.round(mass / 300);
    else if (recipe.type === "Sauce") servings = Math.max(Math.round(mass / 60), Math.round(kcal / 150));
    else if (recipe.type === "Snack" || recipe.type === "Side") servings = Math.max(Math.round(mass / 150), Math.round(kcal / 300));
    else servings = Math.max(Math.round(mass / 380), Math.round(kcal / 700));
  }
  servings = Math.min(Math.max(servings || 1, 1), 16);
  const per = x => x / servings;
  return {
    servings,
    kcal: Math.round(Math.min(Math.max(per(kcal), 15), 2000) / 5) * 5,
    protein: Math.round(per(p)), carbs: Math.round(per(c)), fat: Math.round(per(f))
  };
}
