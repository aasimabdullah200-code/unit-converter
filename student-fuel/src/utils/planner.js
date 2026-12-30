import { MEALS } from '../data/meals.js';
import { DAYS, SLOTS, cookingRank, budgetToUsdPerWeek } from './nutrition.js';

/**
 * Checks whether a meal or snack satisfies the student's diet, restrictions, allergies, and cooking access.
 */
export function isMealCompatible(meal, profile, { ignoreCooking = false } = {}) {
  if (!profile) return true;
  if (profile.diet && !meal.dietTags.includes(profile.diet)) return false;

  const reqRestrictions = profile.restrictions || [];
  if (reqRestrictions.length > 0) {
    const mealRes = meal.restrictions || [];
    if (!reqRestrictions.every((r) => mealRes.includes(r))) return false;
  }

  const userAllergies = profile.allergies || [];
  if (userAllergies.length > 0) {
    const mealAllergens = meal.allergens || [];
    if (mealAllergens.some((a) => userAllergies.includes(a))) return false;
  }

  if (!ignoreCooking && profile.cookingAccess) {
    if (cookingRank(meal.cookingAccess) > cookingRank(profile.cookingAccess)) return false;
  }

  return true;
}

export function getMealById(id) {
  return MEALS.find((m) => m.id === id) || null;
}

/**
 * Resolves a meal entry with active ingredient swaps and portion multiplier applied.
 */
export function resolveMealEntry(entry) {
  const meal = getMealById(entry?.mealId);
  if (!meal) return null;

  const portion = Number(entry.portion) || 1;
  const swaps = entry.swaps || {};

  const ingredients = meal.ingredients.map((ing) => {
    const swapIdx = swaps[ing.id];
    const active = typeof swapIdx === 'number' && ing.swapOptions?.[swapIdx]
      ? ing.swapOptions[swapIdx]
      : ing;
    return {
      ...active,
      baseId: ing.id,
      isSwapped: active !== ing,
      swapOptions: ing.swapOptions || [],
      scaledQty: Number((active.qty * portion).toFixed(active.qty < 5 ? 1 : 0)),
      scaledPrice: active.priceUsd * portion,
      scaledCalories: active.calories * portion,
      scaledProtein: active.protein * portion,
    };
  });

  const calories = Math.round(ingredients.reduce((s, i) => s + i.scaledCalories, 0));
  const protein = Math.round(ingredients.reduce((s, i) => s + i.scaledProtein, 0));
  const costUsd = ingredients.reduce((s, i) => s + i.scaledPrice, 0);

  return {
    ...meal,
    portion,
    swaps,
    eaten: Boolean(entry.eaten),
    ingredients,
    calories,
    protein,
    costUsd,
    perServingCostUsd: ingredients.reduce((s, i) => s + i.priceUsd, 0),
    perServingCalories: Math.round(ingredients.reduce((s, i) => s + i.calories, 0)),
    perServingProtein: Math.round(ingredients.reduce((s, i) => s + i.protein, 0)),
  };
}

/**
 * Generates a personalized 7-day meal plan respecting diet, restrictions, allergies, cooking access, and budget.
 */
export function generateMealPlan(profile, favorites = [], seedOffset = 0) {
  const weeklyBudget = budgetToUsdPerWeek(profile);
  const dailyBudget = weeklyBudget / 7;
  const favSet = new Set(favorites);
  const plan = {};

  const candidatesBySlot = {};
  for (const slot of SLOTS) {
    const slotMeals = MEALS.filter((m) => m.slot === slot);
    let eligible = slotMeals.filter((m) => isMealCompatible(m, profile));

    // Score meals: favor favorites, budget fit, and goal-appropriate protein
    eligible.sort((a, b) => {
      const ra = resolveMealEntry({ mealId: a.id, portion: 1 });
      const rb = resolveMealEntry({ mealId: b.id, portion: 1 });
      let sa = 0;
      let sb = 0;
      if (favSet.has(a.id)) sa += 2;
      if (favSet.has(b.id)) sb += 2;
      if (dailyBudget > 0 && ra.costUsd <= dailyBudget * 0.35) sa += 1.5;
      if (dailyBudget > 0 && rb.costUsd <= dailyBudget * 0.35) sb += 1.5;
      if (profile.goal === 'gain') {
        sa += ra.protein * 0.08;
        sb += rb.protein * 0.08;
      } else if (profile.goal === 'lose') {
        sa += (ra.protein / Math.max(100, ra.calories)) * 20;
        sb += (rb.protein / Math.max(100, rb.calories)) * 20;
      }
      return sb - sa;
    });

    candidatesBySlot[slot] = eligible;
  }

  // Slight portion nudge for gain goal while keeping costs gentle
  const defaultPortion = profile.goal === 'gain' ? 1.25 : 1;

  DAYS.forEach((day, dIdx) => {
    plan[day] = {};
    SLOTS.forEach((slot, sIdx) => {
      const list = candidatesBySlot[slot];
      if (!list || list.length === 0) {
        plan[day][slot] = null;
        return;
      }
      const chosen = list[(dIdx + sIdx + seedOffset) % list.length];
      plan[day][slot] = {
        mealId: chosen.id,
        portion: slot === 'snack' ? 1 : defaultPortion,
        swaps: {},
        eaten: false,
      };
    });
  });

  return plan;
}

export function getAlternativesForSlot(slot, profile, currentMealId) {
  const all = MEALS.filter((m) => m.slot === slot && m.id !== currentMealId);
  const strict = all.filter((m) => isMealCompatible(m, profile));
  const relaxed = all.filter((m) => !strict.includes(m) && isMealCompatible(m, profile, { ignoreCooking: true }));
  return {
    compatible: strict,
    needsMoreEquipment: relaxed,
  };
}

/**
 * Aggregates every ingredient across the active 7-day meal plan into a grouped shopping list.
 */
export function buildShoppingList(plan) {
  const map = new Map();

  for (const day of DAYS) {
    const dayObj = plan?.[day];
    if (!dayObj) continue;
    for (const slot of SLOTS) {
      const resolved = resolveMealEntry(dayObj[slot]);
      if (!resolved) continue;
      for (const ing of resolved.ingredients) {
        // Skip free water entries
        if (ing.priceUsd === 0 && ing.name.toLowerCase().includes('water')) continue;
        const key = `${ing.name.toLowerCase()}|${ing.unit.toLowerCase()}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            name: ing.name,
            qty: 0,
            unit: ing.unit,
            category: ing.category,
            priceUsd: 0,
            count: 0,
          });
        }
        const row = map.get(key);
        row.qty += ing.scaledQty;
        row.priceUsd += ing.scaledPrice;
        row.count += 1;
      }
    }
  }

  return Array.from(map.values())
    .map((item) => ({
      ...item,
      qty: Number(item.qty.toFixed(item.qty < 10 ? 1 : 0)),
      priceUsd: Number(item.priceUsd.toFixed(2)),
    }))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

export function getPlanWeeklyTotals(plan) {
  let calories = 0;
  let protein = 0;
  let costUsd = 0;
  let mealsCount = 0;

  for (const day of DAYS) {
    for (const slot of SLOTS) {
      const r = resolveMealEntry(plan?.[day]?.[slot]);
      if (!r) continue;
      calories += r.calories;
      protein += r.protein;
      costUsd += r.costUsd;
      mealsCount += 1;
    }
  }
  return { calories, protein, costUsd, mealsCount };
}

export function getDayTotals(plan, day) {
  let calories = 0;
  let protein = 0;
  let costUsd = 0;
  let prepMinutes = 0;
  let eatenCalories = 0;
  let eatenProtein = 0;
  let eatenCount = 0;
  let totalCount = 0;

  for (const slot of SLOTS) {
    const r = resolveMealEntry(plan?.[day]?.[slot]);
    if (!r) continue;
    calories += r.calories;
    protein += r.protein;
    costUsd += r.costUsd;
    prepMinutes += r.prepMinutes;
    totalCount += 1;
    if (r.eaten) {
      eatenCalories += r.calories;
      eatenProtein += r.protein;
      eatenCount += 1;
    }
  }

  return {
    calories,
    protein,
    costUsd,
    prepMinutes,
    eatenCalories,
    eatenProtein,
    eatenCount,
    totalCount,
  };
}
