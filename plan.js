// Weekly meal planner: breakfast, lunch and dinner for 7 days, auto-planning, swaps,
// and a shopping list for the week.
//
// Auto-planning reuses the suggestion engine (recommend.js), so every planned meal fits the
// person's diet, allergies, avoided foods and filters, and leans toward their taste. On top
// of each recipe's score it adds week-level rules:
//   - no recipe twice in a week
//   - spread cuisines: the same cuisine twice in a day, or in the same slot on consecutive
//     days, costs points, and so does a cuisine used often this week
//   - variety of ingredients: overlap with the same and the previous day's meals costs points
//   - optional daily calorie target: breakfast ≈ 25%, lunch ≈ 35%, dinner ≈ 40% of it
//   - quicker lunches and dinners on weekdays
// Meals you picked yourself are never replaced by "Plan my week"; it only fills empty slots.
//
// Depends on app.js (state, saveState, t, go, toast, …) and recommend.js.

const PLAN_SLOTS = [
  { id: "breakfast", emoji: "🍳", types: ["Breakfast"], fallback: ["Bread", "Drink", "Snack", "Salad"], share: 0.25 },
  { id: "lunch", emoji: "🥗", types: ["Main", "Salad", "Soup"], fallback: ["Side", "Snack"], share: 0.35 },
  { id: "dinner", emoji: "🍲", types: ["Main", "Soup"], fallback: ["Side", "Salad"], share: 0.40 },
];
const PLAN_TARGETS = ["off", "1500", "1800", "2000", "2500"];

let planWeekStart = startOfWeek(new Date());
const swappedAway = new Map(); // "day|slot" → ids already swapped out this session, so swaps keep moving

// ---------- Dates ----------

function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
  return d;
}
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const weekDays = (start = planWeekStart) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

function weekRangeText(start = planWeekStart) {
  const fmtD = new Intl.DateTimeFormat(intlLocale(), { day: "numeric", month: "short" });
  const end = addDays(start, 6);
  try { return fmtD.formatRange(start, end); } catch { return `${fmtD.format(start)} – ${fmtD.format(end)}`; }
}
const dayLabel = d => new Intl.DateTimeFormat(intlLocale(), { weekday: "long", day: "numeric", month: "short" }).format(d);
const slotLabel = id => t(`plan.${id}`);

// ---------- Plan data ----------

function planFor(key) {
  if (!state.plan || typeof state.plan !== "object") state.plan = {};
  return state.plan[key] || {};
}
function setPlanMeal(key, slot, recipeId) {
  if (!state.plan || typeof state.plan !== "object") state.plan = {};
  const day = { ...(state.plan[key] || {}) };
  if (recipeId) day[slot] = recipeId; else delete day[slot];
  if (Object.keys(day).length) state.plan[key] = day; else delete state.plan[key];
  // Drop plans older than 8 weeks so storage stays small.
  const cutoff = dayKey(addDays(startOfWeek(new Date()), -56));
  for (const k of Object.keys(state.plan)) if (k < cutoff) delete state.plan[k];
  saveState();
}
const plannedRecipes = (start = planWeekStart) =>
  weekDays(start).flatMap(d => PLAN_SLOTS.map(s => planFor(dayKey(d))[s.id]).filter(Boolean).map(byId).filter(Boolean));

// ---------- Auto-planning ----------

function slotCandidates(slot, now, profile) {
  const scored = scoredMeals({ id: slot.id, types: slot.types }, now, profile);
  const main = scored.filter(s => slot.types.includes(s.a.recipe.type));
  if (main.length >= 21) return main.slice(0, 250);
  // Too few (e.g. breakfast on a strict diet): add the fallback types, ranked a little lower.
  const extra = scored.filter(s => slot.fallback.includes(s.a.recipe.type)).map(s => ({ ...s, score: s.score - 0.15 }));
  return [...main, ...extra].slice(0, 250);
}

// Value of putting candidate `s` into (dayIndex, slot) given everything already planned this week.
function planValue(s, dayIndex, slot, week) {
  const r = s.a.recipe;
  let v = s.score;
  const dayMeals = week[dayIndex].filter(Boolean);
  const prevDay = dayIndex > 0 ? week[dayIndex - 1].filter(Boolean) : [];
  const all = week.flat().filter(Boolean);
  const sameCuisineWeek = all.filter(x => x.cuisine === r.cuisine).length;
  v -= 0.1 * Math.max(0, sameCuisineWeek - 1);
  if (dayMeals.some(x => x.cuisine === r.cuisine)) v -= 0.18;
  const slotIndex = PLAN_SLOTS.indexOf(slot);
  if (dayIndex > 0 && week[dayIndex - 1][slotIndex]?.cuisine === r.cuisine) v -= 0.22;
  const near = [...dayMeals, ...prevDay];
  if (near.length) v -= 0.3 * Math.max(...near.map(x => jaccard(s.ings, keyIngredients(x))));
  const target = Number(state.planTarget);
  if (target) v -= 0.5 * Math.min(1, Math.abs(r.kcal - target * slot.share) / (target * slot.share));
  if (dayIndex < 5 && slot.id !== "breakfast" && r.time <= 45) v += 0.05;
  v += 0.04 * dailyJitter(r.id + dayIndex + slot.id, Date.now()); // different weeks look different
  return v;
}

function weekGrid(start = planWeekStart) {
  return weekDays(start).map(d => PLAN_SLOTS.map(s => byId(planFor(dayKey(d))[s.id]) || null));
}

// Best recipe for one slot, avoiding everything in `exclude`.
function pickForSlot(dayIndex, slot, week, candidates, exclude) {
  let best = null, bestValue = -Infinity;
  for (const s of candidates) {
    if (exclude.has(s.a.recipe.id)) continue;
    const v = planValue(s, dayIndex, slot, week);
    if (v > bestValue) { bestValue = v; best = s; }
  }
  return best;
}

// Fill every empty slot of the shown week. Returns how many meals it added.
function autoPlanWeek() {
  const now = Date.now();
  const profile = tasteProfile(now);
  const week = weekGrid();
  const used = new Set(week.flat().filter(Boolean).map(r => r.id));
  const days = weekDays();
  let added = 0, missing = 0;
  PLAN_SLOTS.forEach((slot, si) => {
    const candidates = slotCandidates(slot, now, profile);
    days.forEach((d, di) => {
      if (week[di][si]) return;
      const pick = pickForSlot(di, slot, week, candidates, used);
      if (!pick) { missing++; return; }
      week[di][si] = pick.a.recipe;
      used.add(pick.a.recipe.id);
      setPlanMeal(dayKey(d), slot.id, pick.a.recipe.id);
      added++;
    });
  });
  return { added, missing };
}

// Swap one meal (or fill one empty slot) with the next best choice.
function swapMeal(dayIndex, slotId) {
  const slot = PLAN_SLOTS.find(s => s.id === slotId);
  const d = weekDays()[dayIndex];
  const key = `${dayKey(d)}|${slotId}`;
  const week = weekGrid();
  const current = week[dayIndex][PLAN_SLOTS.indexOf(slot)];
  const away = swappedAway.get(key) || new Set();
  if (current) away.add(current.id);
  swappedAway.set(key, away);
  week[dayIndex][PLAN_SLOTS.indexOf(slot)] = null;
  const exclude = new Set([...week.flat().filter(Boolean).map(r => r.id), ...away]);
  const pick = pickForSlot(dayIndex, slot, week, slotCandidates(slot, Date.now(), tasteProfile()), exclude);
  if (!pick) { toast(t("plan.autoNone")); return; }
  setPlanMeal(dayKey(d), slotId, pick.a.recipe.id);
}

// ---------- Shopping list ----------

function shoppingList(start = planWeekStart) {
  const items = new Map();
  const have = new Set();
  for (const r of plannedRecipes(start)) {
    for (const i of r.ingredients) {
      if ((state.useStaples && isStaple(i.n)) || userHas(i.n)) { have.add(i.n); continue; }
      // Tidy names left over from recipe parsing ("and roasted chanterelle" → "roasted chanterelle").
      const name = i.n.replace(/^(and|or|of|with|plus)\s+/i, "").trim() || i.n;
      if (!items.has(name)) items.set(name, { n: name, lines: [], meals: new Set() });
      const it = items.get(name);
      if (!it.lines.includes(i.t) && it.lines.length < 4) it.lines.push(i.t);
      it.meals.add(r.id);
    }
  }
  return { items: [...items.values()].sort((a, b) => a.n.localeCompare(b.n)), have: [...have].sort() };
}

const shopKey = () => dayKey(planWeekStart);
const shopChecked = () => new Set((state.shopChecked || {})[shopKey()] || []);
function toggleShopItem(n) {
  const set = shopChecked();
  if (set.has(n)) set.delete(n); else set.add(n);
  state.shopChecked = { ...(state.shopChecked || {}), [shopKey()]: [...set] };
  saveState();
}

// ---------- Screen ----------

const planEls = {};
function initPlanner() {
  for (const id of ["plan-range", "plan-prev", "plan-next", "plan-today", "plan-auto", "plan-clear", "plan-target", "plan-days",
    "shop-list", "shop-share", "plan-sheet", "plan-sheet-recipe", "plan-sheet-grid"]) {
    planEls[id.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = document.getElementById(id);
  }
  planEls.planPrev.addEventListener("click", () => { planWeekStart = addDays(planWeekStart, -7); renderPlan(); });
  planEls.planNext.addEventListener("click", () => { planWeekStart = addDays(planWeekStart, 7); renderPlan(); });
  planEls.planToday.addEventListener("click", () => { planWeekStart = startOfWeek(new Date()); renderPlan(); });
  planEls.planAuto.addEventListener("click", () => {
    const { added, missing } = autoPlanWeek();
    renderPlan();
    toast(missing && !added ? t("plan.autoNone") : t("plan.autoDone"));
  });
  planEls.planClear.addEventListener("click", () => {
    for (const d of weekDays()) for (const s of PLAN_SLOTS) setPlanMeal(dayKey(d), s.id, null);
    renderPlan();
    toast(t("plan.cleared"));
  });
  planEls.planTarget.addEventListener("click", e => {
    const b = e.target.closest("button[data-value]");
    if (!b) return;
    state.planTarget = b.dataset.value;
    saveState();
    renderPlan();
  });
  planEls.planDays.addEventListener("click", e => {
    const el = e.target.closest("[data-plan-act]");
    if (!el) return;
    const { planAct, day, slot, id } = el.dataset;
    if (planAct === "open") go(`recipe/${id}`);
    else if (planAct === "swap" || planAct === "suggest") { swapMeal(Number(day), slot); renderPlan(); }
    else if (planAct === "remove") { setPlanMeal(dayKey(weekDays()[Number(day)]), slot, null); renderPlan(); }
  });
  planEls.shopList.addEventListener("change", e => {
    if (e.target.matches("input[data-shop]")) { toggleShopItem(e.target.dataset.shop); renderShopping(); }
  });
  planEls.shopShare.addEventListener("click", shareShoppingList);

  // "Add to plan" sheet, opened from a recipe.
  planEls.planSheet.addEventListener("click", e => {
    if (e.target === planEls.planSheet || e.target.closest("[data-close-plan]")) { planEls.planSheet.close(); return; }
    const b = e.target.closest("[data-pick-day]");
    if (!b || !currentRecipe) return;
    const d = weekDays()[Number(b.dataset.pickDay)];
    setPlanMeal(dayKey(d), b.dataset.pickSlot, currentRecipe.id);
    planEls.planSheet.close();
    toast(t("plan.added", { day: new Intl.DateTimeFormat(intlLocale(), { weekday: "long" }).format(d), slot: slotLabel(b.dataset.pickSlot) }));
  });
}

function mealRow(r, di, slot) {
  if (!r) {
    return `<div class="plan-slot empty">
        <span class="plan-slot-label">${slot.emoji} ${slotLabel(slot.id)}</span>
        <span class="plan-empty">${t("plan.empty")}</span>
        <button type="button" class="plan-suggest" data-plan-act="suggest" data-day="${di}" data-slot="${slot.id}">${t("plan.suggest")}</button>
      </div>`;
  }
  return `<div class="plan-slot">
      <button type="button" class="plan-meal" data-plan-act="open" data-id="${r.id}">
        <span class="plan-thumb">${photoHtml(r)}</span>
        <span class="plan-meal-text">
          <span class="plan-slot-label">${slot.emoji} ${slotLabel(slot.id)}</span>
          <strong>${escapeHtml(recipeName(r))}</strong>
          <small>${t("card.min", { n: r.time })} · ${r.kcal} ${t("detail.kcal")} · <span class="flag-i">${flag(r.cuisine)}</span> ${escapeHtml(cuisineName(r.cuisine))}</small>
        </span>
      </button>
      <span class="plan-tools">
        <button type="button" class="plan-tool" data-plan-act="swap" data-day="${di}" data-slot="${slot.id}" aria-label="${t("plan.swap")}" title="${t("plan.swap")}">🔄</button>
        <button type="button" class="plan-tool" data-plan-act="remove" data-day="${di}" data-slot="${slot.id}" aria-label="${t("plan.remove")}" title="${t("plan.remove")}">✕</button>
      </span>
    </div>`;
}

function renderPlan() {
  if (!planEls.planDays) return;
  planEls.planRange.textContent = t("plan.week", { range: weekRangeText() });
  planEls.planToday.hidden = dayKey(planWeekStart) === dayKey(startOfWeek(new Date()));
  const target = Number(state.planTarget) || 0;
  planEls.planTarget.innerHTML = PLAN_TARGETS.map(v =>
    `<button type="button" role="radio" data-value="${v}" aria-checked="${(state.planTarget || "off") === v}">${v === "off" ? t("plan.targetOff") : fmt(Number(v))}</button>`).join("");

  const todayKey = dayKey(new Date());
  planEls.planDays.innerHTML = weekDays().map((d, di) => {
    const meals = PLAN_SLOTS.map(s => byId(planFor(dayKey(d))[s.id]));
    const kcal = meals.reduce((sum, r) => sum + (r ? r.kcal : 0), 0);
    const over = target && kcal > target * 1.1;
    const total = target ? t("plan.dayTotalTarget", { kcal: fmt(kcal), target: fmt(target) }) : t("plan.dayTotal", { kcal: fmt(kcal) });
    const isToday = dayKey(d) === todayKey;
    return `<article class="plan-day glass${isToday ? " today" : ""}">
        <header class="plan-day-head">
          <h3>${escapeHtml(dayLabel(d))}${isToday ? ` <span class="today-pill">${t("plan.today")}</span>` : ""}</h3>
          ${kcal ? `<span class="plan-kcal${over ? " over" : ""}">🔥 ${total}</span>` : ""}
        </header>
        ${PLAN_SLOTS.map((s, si) => mealRow(meals[si], di, s)).join("")}
      </article>`;
  }).join("");
  renderShopping();
}

function renderShopping() {
  const { items, have } = shoppingList();
  planEls.shopShare.hidden = !items.length;
  if (!items.length) {
    planEls.shopList.innerHTML = placeholder("🛒", t("shop.empty"));
    return;
  }
  const checked = shopChecked();
  const sorted = [...items].sort((a, b) => Number(checked.has(a.n)) - Number(checked.has(b.n)));
  planEls.shopList.innerHTML = `<ul class="shop-items glass">${sorted.map(it => `
      <li class="shop-item${checked.has(it.n) ? " done" : ""}">
        <label>
          <input type="checkbox" data-shop="${escapeHtml(it.n)}" ${checked.has(it.n) ? "checked" : ""}>
          <span class="shop-check" aria-hidden="true"></span>
          <span class="shop-text">
            <strong>${escapeHtml(cap(ingName(it.n)))}</strong>
            <small>${escapeHtml(it.lines.join(" · "))}${it.meals.size > 1 ? ` · ${t("shop.forMeals", { n: it.meals.size })}` : ""}</small>
          </span>
        </label>
      </li>`).join("")}</ul>
    ${have.length ? `<p class="shop-have">✓ ${escapeHtml(t("shop.have", { list: have.slice(0, 12).map(ingName).join(", ") + (have.length > 12 ? "…" : "") }))}</p>` : ""}`;
}

async function shareShoppingList() {
  const { items } = shoppingList();
  const checked = shopChecked();
  const text = `${t("shop.shareTitle")} — ${weekRangeText()}\n\n` +
    items.filter(it => !checked.has(it.n)).map(it => `☐ ${cap(ingName(it.n))} (${it.lines.join("; ")})`).join("\n");
  try {
    if (navigator.share) await navigator.share({ title: t("shop.shareTitle"), text });
    else { await navigator.clipboard.writeText(text); toast(t("shop.copied")); }
  } catch { /* cancelled */ }
}

// Opens the "Add to plan" sheet for the recipe being viewed.
function openPlanSheet(recipe) {
  planEls.planSheetRecipe.textContent = `${recipeName(recipe)} · ${weekRangeText()}`;
  planEls.planSheetGrid.innerHTML = weekDays().map((d, di) => {
    const day = planFor(dayKey(d));
    return `<div class="pick-day">
        <span class="pick-day-name">${escapeHtml(new Intl.DateTimeFormat(intlLocale(), { weekday: "short", day: "numeric" }).format(d))}</span>
        ${PLAN_SLOTS.map(s => {
          const cur = byId(day[s.id]);
          return `<button type="button" class="pick-slot${cur ? " filled" : ""}${cur?.id === recipe.id ? " this" : ""}" data-pick-day="${di}" data-pick-slot="${s.id}" title="${cur ? escapeHtml(recipeName(cur)) : ""}">
              <span>${s.emoji}</span><small>${cur ? escapeHtml(recipeName(cur)) : slotLabel(s.id)}</small>
            </button>`;
        }).join("")}
      </div>`;
  }).join("");
  planEls.planSheet.showModal();
}
