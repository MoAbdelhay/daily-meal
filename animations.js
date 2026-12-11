// Animated "how to cook" scenes for Cook Mode.
// detectAction(stepText) picks the main action of a step; cookScene(action) returns an animated SVG.

const COOK_ACTIONS = {
  chop:   { label: "Chop & Slice",  tip: "Keep fingertips tucked in and let the knife do the work." },
  whisk:  { label: "Whisk",         tip: "Tilt the bowl slightly and whisk in quick circles." },
  blend:  { label: "Blend",         tip: "Start slow, then increase speed until smooth." },
  knead:  { label: "Knead & Roll",  tip: "Push with the heel of your hand, fold, turn and repeat." },
  bake:   { label: "Bake & Roast",  tip: "Let the oven fully preheat before the food goes in." },
  grill:  { label: "Grill",         tip: "Don't move it too soon — let the grill marks form." },
  fry:    { label: "Fry & Sauté",   tip: "Heat the pan first, then the oil, then the food." },
  boil:   { label: "Boil & Simmer", tip: "Boil = big rolling bubbles. Simmer = small, gentle bubbles." },
  mix:    { label: "Mix & Stir",    tip: "Scrape the sides so everything combines evenly." },
  pour:   { label: "Pour & Drain",  tip: "Pour slowly and steadily to avoid splashes." },
  season: { label: "Season",        tip: "Season a little at a time and taste as you go." },
  chill:  { label: "Chill & Rest",  tip: "Resting lets flavours settle and textures firm up." },
  serve:  { label: "Serve",         tip: "Wipe the plate rim for a clean, finished look." }
};

// Specific cooking verbs win; the earliest one in the sentence is usually the main action.
const STRONG_ACTIONS = [
  ["chop",   /\b(chop|dic(e|ing)|slic(e|ing)|minc(e|ing)|cut|julienne|peel|grat(e|ing)|shred|trim|halve|quarter|crush|score)/i],
  ["whisk",  /\b(whisk|beat(en)?|whip)/i],
  ["blend",  /\b(blend|pur[eé]e|food processor|blitz|liquidi[sz]e|process until)/i],
  ["knead",  /\b(knead|roll (it )?out|rolling pin|shape (the|into)|form (the|into) (dough|balls?))/i],
  ["bake",   /\b(bake|preheat|roast|broil)/i],
  ["grill",  /\b(grill|barbecue|bbq|griddle|char)/i],
  ["fry",    /\b(fry|fried|frying|saut[eé]|sear|brown(ed)?|stir-fry|caramelis|caramelize|sizzl|heat (the |some |a little |\w+ )?(oil|butter|ghee|pan|skillet|wok|griddle))/i],
  ["boil",   /\b(boil|simmer|poach|blanch|steam|stew)/i],
  ["pour",   /\b(pour|drizzle|ladle|strain|drain)/i],
  ["season", /\b(season|sprinkle|dust with|garnish)/i],
  ["chill",  /\b(chill|refrigerat|fridge|freez|cool (it|them|completely|slightly|for|down)|allow to cool|let (it )?(cool|rest|stand|sit)|leave to (cool|rest|stand)|rest for|to rest\b|set aside|marinat|soak|overnight)/i],
  ["serve",  /\b(serve|plate|enjoy|dish up)/i],
  ["mix",    /\b(mix|stir|combine|fold|toss|cream together)/i]
];
const WEAK_ACTIONS = [
  ["fry",  /\b(pan|skillet|wok|oil|heat)\b/i],
  ["boil", /\b(pot|saucepan|water)\b/i],
  ["bake", /\b(oven|tray|tin)\b/i],
  ["knead", /\bdough\b/i],
  ["mix",  /\b(add|put|place|bowl)\b/i]
];

function detectAction(text) {
  let best = null;
  for (const [id, re] of STRONG_ACTIONS) {
    const m = re.exec(text);
    if (m && (!best || m.index < best.index)) best = { id, index: m.index };
  }
  if (best) return best.id;
  // Weak hints (equipment, "add") are checked in priority order instead.
  for (const [id, re] of WEAK_ACTIONS) if (re.test(text)) return id;
  return "mix";
}

// Finds a duration in a step ("simmer for 10–15 minutes") → seconds (upper bound).
function detectTimer(text) {
  const m = text.match(/(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/i);
  if (!m) return null;
  const n = Number(m[2] || m[1]);
  const unit = m[3].toLowerCase();
  const secs = unit.startsWith("h") ? n * 3600 : unit.startsWith("s") ? n : n * 60;
  return secs >= 10 && secs <= 6 * 3600 ? Math.round(secs) : null;
}

// ---------- 1950s Atomic Age scenes ----------
// Palette: ink outlines, turquoise, teal, mustard, coral, mint and chrome on cream.
// Shapes with class "o" get the bold ink outline (see animations.css).

const INK = "#2B2D42";

// Boomerangs, a spinning atom, a Sputnik starburst and twinkles behind every scene.
// They sit in the four corners, which every scene leaves empty, so they never cross the food or tools.
function atomicBackdrop() {
  const star = (x, y, r, fill, cls) =>
    `<path class="twinkle ${cls}" d="M${x} ${y - r} q${r * 0.18} ${r * 0.82} ${r} ${r} q${-r * 0.82} ${r * 0.18} ${-r} ${r} q${-r * 0.18} ${-r * 0.82} ${-r} ${-r} q${r * 0.82} ${-r * 0.18} ${r} ${-r} Z" fill="${fill}"/>`;
  return `
    <g class="atomic" aria-hidden="true">
      <path class="boom b1" d="M4 40 C 26 6, 80 0, 104 16 C 76 20, 52 34, 42 60 C 34 48, 20 42, 4 40 Z" fill="#A8E6CF" opacity=".45"/>
      <path class="boom b2" d="M236 140 C 222 172, 176 180, 150 170 C 180 164, 202 150, 208 124 C 216 134, 226 140, 236 140 Z" fill="#F4B942" opacity=".3"/>
      <g transform="translate(222 20)">
        <g class="atom-spin">
          <ellipse rx="12" ry="4.2" fill="none" stroke="#1B998B" stroke-width="1.5"/>
          <ellipse rx="12" ry="4.2" fill="none" stroke="#1B998B" stroke-width="1.5" transform="rotate(60)"/>
          <ellipse rx="12" ry="4.2" fill="none" stroke="#1B998B" stroke-width="1.5" transform="rotate(120)"/>
        </g>
        <circle r="2.8" fill="#F26A4B" stroke="${INK}" stroke-width="1.1"/>
      </g>
      <g transform="translate(12 169)">
        <g class="sputnik">
          ${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<g transform="rotate(${a})"><path d="M0 -3 V-7.5" stroke="${INK}" stroke-width="1.2"/><circle cy="-8.8" r="1.4" fill="#F26A4B"/></g>`).join("")}
        </g>
        <circle r="2.6" fill="#F4B942" stroke="${INK}" stroke-width="1.1"/>
      </g>
      ${star(13, 12, 6, "#F4B942", "t1")}
      ${star(226, 160, 5, "#3FC1C9", "t2")}
    </g>`;
}

const FLAME = `
  <g class="an-flame">
    <path class="o" d="M100 176 Q96 162 106 152 Q106 162 112 164 Q116 156 112 146 Q126 158 122 176 Z" fill="#F26A4B"/>
    <path class="o" d="M118 176 Q114 160 126 150 Q126 162 132 164 Q136 154 132 144 Q146 158 140 176 Z" fill="#F28C28"/>
    <path d="M108 176 Q106 168 112 162 Q114 168 118 168 Q120 162 118 158 Q128 166 126 176 Z" fill="#F4B942"/>
  </g>`;

const SCENES = {
  chop: `
    <ellipse class="an-shadow" cx="120" cy="164" rx="96" ry="7"/>
    <rect class="o" x="28" y="120" width="184" height="36" rx="12" fill="#F4B942"/>
    <rect x="30" y="142" width="180" height="12" rx="6" fill="#D9932A"/>
    <circle cx="198" cy="131" r="3" fill="#fff" stroke="${INK}" stroke-width="1.5"/>
    <path d="M44 126 l-14 -12 M44 128 l-18 0 M44 130 l-14 12" stroke="#1B998B" stroke-width="5" stroke-linecap="round"/>
    <path class="o" d="M46 122 h66 q10 6 0 12 h-66 z" fill="#F28C28"/>
    <g class="an-pieces">
      <rect class="an-piece p1 o" x="128" y="122" width="12" height="12" rx="3" fill="#F28C28"/>
      <rect class="an-piece p2 o" x="146" y="122" width="12" height="12" rx="3" fill="#F28C28"/>
      <rect class="an-piece p3 o" x="164" y="122" width="12" height="12" rx="3" fill="#F28C28"/>
    </g>
    <g class="an-knife">
      <path class="o" d="M98 90 Q104 82 122 82 L176 82 L176 106 L126 106 Q106 106 98 90 Z" fill="#E4ECEF"/>
      <path d="M116 88 L170 88" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <rect class="o" x="174" y="84" width="46" height="16" rx="7" fill="#1B998B"/>
      <circle cx="188" cy="92" r="2.2" fill="#FFF3DC"/><circle cx="204" cy="92" r="2.2" fill="#FFF3DC"/>
    </g>
    <g class="an-sparks"><path d="M118 116 l-6 -6 M122 114 v-9 M126 116 l6 -6" stroke="#F26A4B" stroke-width="3" stroke-linecap="round"/></g>`,

  whisk: `
    <ellipse class="an-shadow" cx="120" cy="166" rx="80" ry="7"/>
    <g class="an-drops">
      <circle class="an-drop d1" cx="92" cy="92" r="4" fill="#F4B942"/>
      <circle class="an-drop d2" cx="150" cy="90" r="3.5" fill="#F4B942"/>
      <circle class="an-drop d3" cx="122" cy="88" r="3" fill="#F4B942"/>
    </g>
    <path class="o" d="M36 96 Q120 196 204 96 Z" fill="#3FC1C9"/>
    <path d="M60 120 Q120 168 180 120" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round" opacity=".8"/>
    <ellipse class="o" cx="120" cy="96" rx="84" ry="11" fill="#FFF3DC"/>
    <ellipse class="an-froth" cx="120" cy="99" rx="70" ry="7" fill="#F4B942"/>
    <defs><clipPath id="whiskClip"><rect x="0" y="-40" width="240" height="141"/></clipPath></defs>
    <g clip-path="url(#whiskClip)">
      <g class="an-whisk">
        <rect class="o" x="113" y="4" width="14" height="44" rx="7" fill="#F26A4B"/>
        <path d="M120 46 C92 70 98 112 120 112 C142 112 148 70 120 46" fill="none" stroke="${INK}" stroke-width="2.6"/>
        <path d="M120 46 C104 72 108 108 120 108 C132 108 136 72 120 46" fill="none" stroke="${INK}" stroke-width="2.6"/>
        <path d="M120 46 V110" stroke="${INK}" stroke-width="2.6"/>
      </g>
    </g>`,

  blend: `
    <ellipse class="an-shadow" cx="120" cy="168" rx="62" ry="6"/>
    <g class="an-vibrate">
      <defs><clipPath id="jarClip"><path d="M80 44 L160 44 L150 128 L90 128 Z"/></clipPath></defs>
      <g clip-path="url(#jarClip)">
        <g class="an-liquid">
          <path d="M20 80 Q40 70 60 80 T100 80 T140 80 T180 80 T220 80 T260 80 V140 H20 Z" fill="#F7A1A1"/>
        </g>
        <g class="an-vortex"><ellipse cx="120" cy="104" rx="22" ry="7" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-dasharray="14 10"/></g>
      </g>
      <path class="o" d="M80 44 L160 44 L150 128 L90 128 Z" fill="rgba(200,240,240,.35)"/>
      <path d="M92 54 L88 116" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <rect class="o" x="74" y="32" width="92" height="14" rx="6" fill="#F26A4B"/>
      <g class="an-blade"><path d="M108 122 L132 122 M120 114 L120 130" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></g>
      <path class="o" d="M84 128 H156 L166 162 H74 Z" fill="#1B998B"/>
      <path d="M80 146 H160" stroke="#D7DEE2" stroke-width="3"/>
      <circle class="o" cx="120" cy="154" r="6" fill="#F4B942"/>
    </g>`,

  knead: `
    <ellipse class="an-shadow" cx="120" cy="164" rx="96" ry="7"/>
    <rect class="o" x="28" y="124" width="184" height="32" rx="12" fill="#3FC1C9"/>
    <rect x="30" y="144" width="180" height="10" rx="5" fill="#1B998B"/>
    <g class="an-flour"><circle cx="60" cy="112" r="2" fill="#fff" stroke="${INK}" stroke-width=".8"/><circle cx="178" cy="106" r="2.5" fill="#fff" stroke="${INK}" stroke-width=".8"/><circle cx="150" cy="96" r="1.8" fill="#fff" stroke="${INK}" stroke-width=".8"/></g>
    <ellipse class="an-dough o" cx="120" cy="110" rx="52" ry="14" fill="#FFE2A8"/>
    <g class="an-pin">
      <rect class="o" x="60" y="78" width="120" height="18" rx="9" fill="#F26A4B"/>
      <path d="M68 82 H172" stroke="#FFB4A2" stroke-width="2.5" stroke-linecap="round"/>
      <rect class="o" x="32" y="82" width="30" height="10" rx="5" fill="#F4B942"/>
      <rect class="o" x="178" y="82" width="30" height="10" rx="5" fill="#F4B942"/>
    </g>`,

  bake: `
    <ellipse class="an-shadow" cx="120" cy="168" rx="86" ry="6"/>
    <path class="o" d="M48 162 l-8 8 M192 162 l8 8" stroke="${INK}"/>
    <rect class="o" x="36" y="24" width="168" height="140" rx="22" fill="#A8E6CF"/>
    <rect class="o" x="36" y="24" width="168" height="28" rx="14" fill="#D7DEE2"/>
    <g class="an-dial"><circle class="o" cx="64" cy="38" r="8" fill="#FFF3DC"/><path d="M64 38 V31" stroke="#F26A4B" stroke-width="2.5" stroke-linecap="round"/></g>
    <circle class="o" cx="90" cy="38" r="6" fill="#FFF3DC"/>
    <path d="M150 38 h18 M174 38 h14" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <rect class="o" x="56" y="62" width="128" height="86" rx="16" fill="#3B2A22"/>
    <rect class="an-glow" x="56" y="62" width="128" height="86" rx="16" fill="#F28C28"/>
    <path class="an-coil" d="M66 72 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6" fill="none" stroke="#F26A4B" stroke-width="3" stroke-linecap="round"/>
    <rect x="70" y="132" width="100" height="6" rx="3" fill="#D7DEE2"/>
    <g class="an-rise"><path class="o" d="M84 132 Q84 104 120 102 Q156 104 156 132 Z" fill="#F4B942"/><path d="M100 112 q8 -6 16 0 M124 110 q8 -6 16 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
    <g class="an-heat"><path d="M92 96 q4 -6 0 -12 q-4 -6 0 -12" stroke="#FFE2A8" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M148 96 q4 -6 0 -12 q-4 -6 0 -12" stroke="#FFE2A8" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
    <path d="M64 70 L80 64" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`,

  grill: `
    <ellipse class="an-shadow" cx="120" cy="170" rx="80" ry="6"/>
    <g class="an-smoke"><circle class="s1" cx="98" cy="70" r="10" fill="#D7DEE2"/><circle class="s2" cx="124" cy="62" r="12" fill="#D7DEE2"/><circle class="s3" cx="146" cy="72" r="9" fill="#D7DEE2"/></g>
    <g class="an-flames">
      <path class="f1 o" d="M62 130 Q58 120 66 112 Q68 120 72 121 Q75 114 72 108 Q84 118 80 130 Z" fill="#F26A4B"/>
      <path class="f2 o" d="M108 130 Q104 118 114 108 Q116 118 121 119 Q124 111 121 104 Q136 116 132 130 Z" fill="#F4B942"/>
      <path class="f3 o" d="M160 130 Q156 120 164 112 Q166 120 170 121 Q173 114 170 108 Q182 118 178 130 Z" fill="#F26A4B"/>
    </g>
    <path class="o" d="M40 126 Q120 196 200 126 Z" fill="#F26A4B"/>
    <path d="M70 140 Q120 170 170 140" fill="none" stroke="#FFB4A2" stroke-width="3" stroke-linecap="round"/>
    <path d="M44 120 H196" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <g class="an-steak"><path class="o" d="M78 108 Q82 92 112 94 Q140 88 158 98 Q172 106 160 114 Q140 120 104 119 Q80 119 78 108 Z" fill="#A0522D"/>
      <path d="M98 99 l-5 14 M115 97 l-5 18 M132 95 l-5 19 M149 99 l-5 14" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></g>
    <path d="M84 168 l-10 0 M156 168 l10 0 M80 152 L70 172 M160 152 L170 172" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,

  fry: `
    <ellipse class="an-shadow" cx="110" cy="152" rx="80" ry="6"/>
    ${FLAME}
    <g class="an-pan">
      <rect class="o" x="170" y="108" width="62" height="12" rx="6" fill="#F26A4B" transform="rotate(-6 170 114)"/>
      <ellipse class="o" cx="110" cy="122" rx="74" ry="22" fill="#1B998B"/>
      <ellipse class="o" cx="110" cy="114" rx="66" ry="15" fill="#2B2D42"/>
      <ellipse class="an-oil" cx="110" cy="115" rx="52" ry="10" fill="#F4B942" opacity=".35"/>
      <g class="an-food">
        <circle class="fd1 o" cx="84" cy="110" r="7" fill="#F4B942"/>
        <rect class="fd2 o" x="102" y="102" width="14" height="10" rx="3" fill="#F26A4B"/>
        <circle class="fd3 o" cx="132" cy="110" r="6" fill="#A8E6CF"/>
        <rect class="fd4 o" x="118" y="110" width="10" height="7" rx="2" fill="#F28C28"/>
      </g>
      <g class="an-sizzle"><path d="M56 98 l-6 -6 M64 92 l-2 -8 M158 96 l6 -6 M150 90 l2 -8" stroke="#F26A4B" stroke-width="2.5" stroke-linecap="round"/></g>
    </g>`,

  boil: `
    <ellipse class="an-shadow" cx="120" cy="176" rx="76" ry="5"/>
    <g class="an-steam"><path class="st1" d="M92 52 q8 -10 0 -20 q-8 -10 0 -20" /><path class="st2" d="M120 48 q8 -10 0 -20 q-8 -10 0 -20"/><path class="st3" d="M148 52 q8 -10 0 -20 q-8 -10 0 -20"/></g>
    ${FLAME}
    <rect class="o" x="36" y="76" width="20" height="10" rx="5" fill="#F4B942"/>
    <rect class="o" x="184" y="76" width="20" height="10" rx="5" fill="#F4B942"/>
    <rect class="o" x="52" y="66" width="136" height="84" rx="18" fill="#3FC1C9"/>
    <path d="M60 100 H180" stroke="#fff" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round" opacity=".9"/>
    <path d="M66 78 Q64 120 72 140" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>
    <rect class="o" x="46" y="60" width="148" height="14" rx="7" fill="#1B998B"/>
    <ellipse class="o" cx="120" cy="66" rx="66" ry="7" fill="#C9F2F0"/>
    <g class="an-bubbles"><circle class="b1" cx="94" cy="66" r="5" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle class="b2" cx="120" cy="66" r="6" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle class="b3" cx="144" cy="66" r="4.5" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle class="b4" cx="106" cy="66" r="3.5" fill="#fff" stroke="${INK}" stroke-width="1.2"/></g>`,

  mix: `
    <ellipse class="an-shadow" cx="120" cy="166" rx="80" ry="7"/>
    <path class="o" d="M36 96 Q120 196 204 96 Z" fill="#F4B942"/>
    <path d="M58 118 Q120 172 182 118" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round" opacity=".85"/>
    <ellipse class="o" cx="120" cy="96" rx="84" ry="11" fill="#FFF3DC"/>
    <ellipse cx="120" cy="99" rx="70" ry="7" fill="#F7A1A1"/>
    <g transform="translate(120 99) scale(1 .22)"><g class="an-swirl"><path d="M0 0 C 20 -10 40 10 20 30 C -10 50 -50 20 -40 -10 C -30 -40 20 -50 50 -20" fill="none" stroke="#F26A4B" stroke-width="10" stroke-linecap="round"/></g></g>
    <defs><clipPath id="mixClip"><rect x="0" y="-40" width="240" height="141"/></clipPath></defs>
    <g clip-path="url(#mixClip)">
      <g class="an-spoon"><rect class="o" x="116" y="10" width="10" height="82" rx="5" fill="#F26A4B"/><ellipse class="o" cx="121" cy="96" rx="11" ry="15" fill="#F26A4B"/></g>
    </g>`,

  pour: `
    <ellipse class="an-shadow" cx="140" cy="168" rx="70" ry="6"/>
    <path class="an-stream" d="M127 55 Q139 78 139 128" fill="none" stroke="#3FC1C9" stroke-width="8" stroke-linecap="round" stroke-dasharray="10 8"/>
    <g class="an-jug">
      <path d="M40 40 Q22 44 24 62 Q26 78 42 78" fill="none" stroke="${INK}" stroke-width="5"/>
      <path class="o" d="M40 30 L92 30 L98 40 L90 44 L86 96 Q86 104 78 104 L48 104 Q40 104 40 96 Z" fill="rgba(220,245,245,.75)"/>
      <path d="M44 58 L84 58 L82 98 Q82 100 78 100 L48 100 Q44 100 44 96 Z" fill="#3FC1C9"/>
      <path d="M50 40 V90" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    </g>
    <path class="o" d="M72 120 Q140 206 208 120 Z" fill="#F26A4B"/>
    <path d="M92 138 Q140 178 188 138" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round" opacity=".85"/>
    <ellipse class="o" cx="140" cy="120" rx="68" ry="9" fill="#FFF3DC"/>
    <ellipse class="an-fill" cx="140" cy="128" rx="54" ry="6" fill="#3FC1C9"/>`,

  season: `
    <ellipse class="an-shadow" cx="120" cy="168" rx="88" ry="6"/>
    <g class="an-grains">
      <circle class="g1" cx="112" cy="66" r="2.2" fill="${INK}"/><circle class="g2" cx="120" cy="66" r="2.2" fill="#fff" stroke="${INK}" stroke-width=".8"/>
      <circle class="g3" cx="128" cy="66" r="2.2" fill="${INK}"/><circle class="g4" cx="116" cy="66" r="2" fill="#fff" stroke="${INK}" stroke-width=".8"/>
      <circle class="g5" cx="124" cy="66" r="2" fill="${INK}"/><circle class="g6" cx="120" cy="66" r="2.2" fill="#fff" stroke="${INK}" stroke-width=".8"/>
    </g>
    <g class="an-shaker">
      <path class="o" d="M98 14 h44 v38 q0 10 -10 10 h-24 q-10 0 -10 -10 z" fill="#FFF3DC"/>
      <path d="M98 30 h44" stroke="#F26A4B" stroke-width="5"/>
      <rect class="o" x="96" y="52" width="48" height="14" rx="5" fill="#D7DEE2"/>
      <circle cx="110" cy="61" r="1.8" fill="${INK}"/><circle cx="120" cy="61" r="1.8" fill="${INK}"/><circle cx="130" cy="61" r="1.8" fill="${INK}"/>
    </g>
    <ellipse class="o" cx="120" cy="146" rx="92" ry="20" fill="#A8E6CF"/>
    <ellipse cx="120" cy="144" rx="66" ry="12" fill="#FFF3DC"/>
    <path class="o" d="M78 140 Q100 118 122 132 Q140 118 162 138 Q130 152 78 140 Z" fill="#1B998B"/>
    <circle class="o" cx="104" cy="134" r="7" fill="#F26A4B"/><circle class="o" cx="138" cy="134" r="6" fill="#F4B942"/>`,

  chill: `
    <ellipse class="an-shadow" cx="120" cy="168" rx="80" ry="6"/>
    <g class="an-snow"><text class="sn1" x="56" y="40">❄</text><text class="sn2" x="112" y="26">❄</text><text class="sn3" x="160" y="44">❄</text><text class="sn4" x="86" y="16">❄</text></g>
    <rect class="o" x="44" y="90" width="152" height="66" rx="16" fill="#A8E6CF"/>
    <rect class="o" x="38" y="80" width="164" height="16" rx="8" fill="#3FC1C9"/>
    <rect class="o" x="104" y="70" width="32" height="12" rx="6" fill="#F4B942"/>
    <path d="M60 112 h50 M60 126 h80" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>
    <g transform="translate(178 56)"><circle r="19" fill="#FFF3DC" stroke="#F26A4B" stroke-width="3"/><g class="an-hand"><path d="M0 0 V-12" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g><path d="M0 0 H8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle r="2.5" fill="#F26A4B"/><path d="M-10 -22 l-5 -5 M10 -22 l5 -5" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`,

  serve: `
    <ellipse class="an-shadow" cx="120" cy="164" rx="96" ry="7"/>
    <g class="an-sparkle"><path class="sp1" d="M40 60 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z" fill="#F4B942"/><path class="sp2" d="M196 48 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" fill="#3FC1C9"/><path class="sp3" d="M188 112 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" fill="#F26A4B"/></g>
    <ellipse class="o" cx="120" cy="144" rx="96" ry="20" fill="#3FC1C9"/>
    <ellipse cx="120" cy="142" rx="70" ry="12" fill="#FFF3DC"/>
    <path class="o" d="M80 140 Q86 112 120 110 Q154 112 160 140 Z" fill="#F4B942"/>
    <circle class="o" cx="104" cy="124" r="7" fill="#1B998B"/><circle class="o" cx="134" cy="122" r="6" fill="#F26A4B"/><circle class="o" cx="120" cy="116" r="5" fill="#A8E6CF"/>
    <g class="an-steam small"><path class="st1" d="M106 104 q6 -8 0 -16 q-6 -8 0 -16"/><path class="st2" d="M134 104 q6 -8 0 -16 q-6 -8 0 -16"/></g>
    <g class="an-cloche"><path class="o" d="M50 140 Q50 70 120 66 Q190 70 190 140 Z" fill="#D7DEE2"/><circle class="o" cx="120" cy="60" r="8" fill="#F26A4B"/><path d="M70 120 Q72 90 100 80" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/><path class="o" d="M46 140 H194" stroke="${INK}"/></g>`
};

function cookScene(action) {
  const body = SCENES[action] || SCENES.mix;
  return `<svg class="scene scene-${action}" viewBox="0 0 240 180" role="img" aria-label="${typeof t === "function" ? t(`action.${action}.label`) : COOK_ACTIONS[action]?.label || "Cook"}">${atomicBackdrop(action)}${body}</svg>`;
}
