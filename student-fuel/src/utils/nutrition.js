// Nutrition targets, safety guardrails, currency formatting, and profile validation.
// All estimates are approximate and NOT medical advice.

export const CURRENCIES = {
  INR: { symbol: '₹', rate: 84, label: 'INR (₹)', defaultWeekly: 1500 },
  USD: { symbol: '$', rate: 1, label: 'USD ($)', defaultWeekly: 45 },
  GBP: { symbol: '£', rate: 0.79, label: 'GBP (£)', defaultWeekly: 38 },
  EUR: { symbol: '€', rate: 0.92, label: 'EUR (€)', defaultWeekly: 42 },
};

export const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Mostly seated', desc: 'Lectures, desk study, little exercise', factor: 1.2 },
  { id: 'light', label: 'Lightly active', desc: 'Walking campus daily, 1–2 workouts/week', factor: 1.375 },
  { id: 'moderate', label: 'Moderately active', desc: '3–4 workouts or sports/week', factor: 1.55 },
  { id: 'active', label: 'Very active', desc: '5+ workouts/week or physical job', factor: 1.725 },
];

export const COOKING_ACCESS = [
  { id: 'no-cook', label: 'No cooking', desc: 'Ready, sprouts, dahi & tiffin assembly', rank: 0 },
  { id: 'kettle', label: 'Electric kettle', desc: 'Hostel kettle oats, soya & instant prep', rank: 1 },
  { id: 'microwave', label: 'Microwave / Induction base', desc: 'PG heating, idli & quick khichdi', rank: 2 },
  { id: 'stovetop', label: '1–2 Burner stove / Induction', desc: 'Dal, roti, sabzi, poha & egg bhurji', rank: 3 },
  { id: 'full-kitchen', label: 'Full kitchen', desc: 'Shared flat with full cookware & stove', rank: 4 },
];

export const DIET_TYPES = [
  { id: 'omnivore', label: 'Non-Veg (All Indian meals)' },
  { id: 'eggetarian', label: 'Eggetarian (Veg + Eggs)' },
  { id: 'vegetarian', label: 'Vegetarian (Pure Veg)' },
  { id: 'vegan', label: 'Vegan (Plant-based / No dairy)' },
  { id: 'pescatarian', label: 'Pescatarian (Veg + Fish)' },
];

export const DIETARY_RESTRICTIONS = [
  { id: 'gluten-free', label: 'Gluten-free' },
  { id: 'dairy-free', label: 'Dairy-free' },
  { id: 'halal', label: 'Halal' },
  { id: 'low-spice', label: 'Mild / low-spice' },
];

export const ALLERGENS = [
  { id: 'peanuts', label: 'Peanuts' },
  { id: 'nuts', label: 'Tree nuts' },
  { id: 'dairy', label: 'Dairy' },
  { id: 'eggs', label: 'Eggs' },
  { id: 'gluten', label: 'Gluten / Wheat' },
  { id: 'soy', label: 'Soy' },
  { id: 'fish', label: 'Fish' },
  { id: 'sesame', label: 'Sesame' },
];

export const GOALS = [
  {
    id: 'maintain',
    label: 'Maintain weight',
    desc: 'Steady energy, balanced plates, and consistent budget.',
  },
  {
    id: 'lose',
    label: 'Lose fat gently',
    desc: 'Small, sustainable deficit with filling protein & fiber.',
  },
  {
    id: 'gain',
    label: 'Gain muscle',
    desc: 'Modest calorie surplus with budget-friendly protein.',
  },
];

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'];
export const SLOT_LABELS = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

export function getCurrencyMeta(code = 'USD') {
  return CURRENCIES[code] || CURRENCIES.USD;
}

// Converts a base USD price into the user's selected currency (applying gentle PPP feel for INR)
export function convertPrice(usdAmount, currencyCode = 'USD') {
  const c = getCurrencyMeta(currencyCode);
  // Real student grocery prices in India are roughly ~0.4x USD nominal conversion
  const effectiveRate = currencyCode === 'INR' ? 35 : c.rate;
  return Number(usdAmount) * effectiveRate;
}

export function formatMoney(usdAmount, currencyCode = 'USD') {
  const c = getCurrencyMeta(currencyCode);
  const val = convertPrice(usdAmount, currencyCode);
  const decimals = currencyCode === 'INR' ? 0 : 2;
  return `${c.symbol}${val.toFixed(decimals)}`;
}

// Formats a budget number already stored in the user's currency
export function formatBudgetNative(amount, currencyCode = 'USD') {
  const c = getCurrencyMeta(currencyCode);
  const decimals = currencyCode === 'INR' ? 0 : 2;
  return `${c.symbol}${Number(amount || 0).toFixed(decimals)}`;
}

// Converts a user's budget (native currency, weekly or monthly) into base USD per week
export function budgetToUsdPerWeek(profile) {
  const currency = profile?.currency || 'USD';
  const effectiveRate = currency === 'INR' ? 35 : getCurrencyMeta(currency).rate;
  const rawBudget = Number(profile?.budgetAmount) || 0;
  const weeklyNative = profile?.budgetPeriod === 'monthly' ? rawBudget / 4.33 : rawBudget;
  return weeklyNative / effectiveRate;
}

export function weeklyBudgetNative(profile) {
  const raw = Number(profile?.budgetAmount) || 0;
  return profile?.budgetPeriod === 'monthly' ? raw / 4.33 : raw;
}

export function cookingRank(accessId) {
  return COOKING_ACCESS.find((c) => c.id === accessId)?.rank ?? 2;
}

/**
 * Computes approximate daily nutrition targets for adults (18+) ONLY.
 * Returns null if age < 18 or required fields are invalid.
 */
export function calculateTargets(profile) {
  const age = Number(profile?.age);
  const heightCm = Number(profile?.heightCm);
  const weightKg = Number(profile?.weightKg);

  if (!Number.isFinite(age) || age < 18) return null;
  if (!Number.isFinite(heightCm) || heightCm < 120 || heightCm > 240) return null;
  if (!Number.isFinite(weightKg) || weightKg < 35 || weightKg > 250) return null;

  const activity = ACTIVITY_LEVELS.find((a) => a.id === profile?.activityLevel) || ACTIVITY_LEVELS[1];

  // Mifflin-St Jeor equation constant: +5 (male), -161 (female), -78 (midpoint if unspecified)
  const sexConstant =
    profile?.refSex === 'male' ? 5 : profile?.refSex === 'female' ? -161 : -78;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + sexConstant;
  const tdee = bmr * activity.factor;

  let adjustment = 0;
  let floor = profile?.refSex === 'female' ? 1300 : profile?.refSex === 'male' ? 1550 : 1450;
  let proteinPerKg = 1.25;

  if (profile?.goal === 'lose') {
    // Gentle, sustainable deficit (~12-15%, capped at 350 kcal/day)
    adjustment = -Math.min(350, Math.round(tdee * 0.13));
    proteinPerKg = 1.45;
  } else if (profile?.goal === 'gain') {
    // Modest surplus (~+250 kcal/day)
    adjustment = 250;
    proteinPerKg = 1.6;
  }

  const rawCalories = Math.round((tdee + adjustment) / 10) * 10;
  const calories = Math.max(floor, rawCalories);
  const floorApplied = rawCalories < floor;
  const protein = Math.round(Math.min(180, Math.max(45, weightKg * proteinPerKg)));
  const dailyBudgetUsd = budgetToUsdPerWeek(profile) / 7;

  return {
    calories,
    protein,
    tdee: Math.round(tdee / 10) * 10,
    adjustment,
    floorApplied,
    dailyBudgetUsd,
    weeklyBudgetUsd: budgetToUsdPerWeek(profile),
  };
}

export function validateProfileStep(draft, step) {
  const errors = {};

  if (step === 1 || step === 'all') {
    const age = Number(draft.age);
    if (!draft.name?.trim()) errors.name = 'Please enter a first name or nickname.';
    if (!Number.isFinite(age) || age < 10 || age > 100) {
      errors.age = 'Please enter a valid age between 10 and 100.';
    } else if (age < 18) {
      errors.under18 = true;
    }
    const h = Number(draft.heightCm);
    if (!Number.isFinite(h) || h < 120 || h > 240) {
      errors.heightCm = 'Enter a height between 120 and 240 cm.';
    }
    const w = Number(draft.weightKg);
    if (!Number.isFinite(w) || w < 35 || w > 250) {
      errors.weightKg = 'Enter a weight between 35 and 250 kg.';
    }
  }

  if (step === 2 || step === 'all') {
    if (!draft.locationId) errors.locationId = 'Please pick a sample campus area.';
  }

  if (step === 3 || step === 'all') {
    const budget = Number(draft.budgetAmount);
    if (!Number.isFinite(budget) || budget <= 0) {
      errors.budgetAmount = 'Please enter a budget greater than 0.';
    } else {
      const weeklyUsd = budgetToUsdPerWeek(draft);
      if (weeklyUsd < 10) {
        errors.budgetAmount = 'That budget looks very low for a full week — double-check the amount or currency.';
      }
    }
  }

  return errors;
}

export const DEFAULT_DEMO_PROFILE = {
  name: 'Aarav',
  age: 20,
  refSex: 'unspecified',
  heightCm: 172,
  weightKg: 66,
  activityLevel: 'light',
  diet: 'omnivore',
  restrictions: [],
  allergies: [],
  cookingAccess: 'stovetop',
  preferencesText: 'Balanced dal-roti, poha, eggs, paneer, less oily',
  locationId: 'bengaluru-btm',
  customAreaLabel: 'Near Metro Gate 2 PG',
  goal: 'maintain',
  budgetPeriod: 'weekly',
  budgetAmount: 1500,
  currency: 'INR',
  updatedAt: new Date().toISOString(),
};

export const DEMO_PROFILES = [
  {
    id: 'demo-balanced-pg',
    badge: 'Non-Veg · PG',
    emoji: '🍛',
    title: 'Aarav — Balanced PG',
    subtitle: 'Maintain · Stove/Induction · ₹1,500/wk · Bengaluru',
    favorites: ['bf-kanda-poha', 'ln-dal-roti-sabzi', 'dn-moong-khichdi'],
    profile: { ...DEFAULT_DEMO_PROFILE },
  },
  {
    id: 'demo-pure-veg',
    badge: 'Pure Veg · Hostel',
    emoji: '🥗',
    title: 'Priya — Pure Veg Hostel',
    subtitle: 'Maintain · Stove/Induction · ₹1,200/wk · Pune',
    favorites: ['bf-besan-chilla', 'ln-rajma-chawal', 'dn-palak-paneer'],
    profile: {
      name: 'Priya',
      age: 19,
      refSex: 'female',
      heightCm: 160,
      weightKg: 54,
      activityLevel: 'light',
      diet: 'vegetarian',
      restrictions: ['low-spice'],
      allergies: [],
      cookingAccess: 'stovetop',
      preferencesText: 'Home-style dal, rajma, paneer, curd & sprouts',
      locationId: 'pune-kothrud',
      customAreaLabel: 'Near FC Road Hostel',
      goal: 'maintain',
      budgetPeriod: 'weekly',
      budgetAmount: 1200,
      currency: 'INR',
      updatedAt: new Date().toISOString(),
    },
  },
  {
    id: 'demo-egg-gym',
    badge: 'Eggetarian · Muscle',
    emoji: '💪',
    title: 'Rohan — Eggetarian Gym',
    subtitle: 'Gain muscle · Full kitchen · ₹1,900/wk · Delhi',
    favorites: ['bf-egg-bhurji-roti', 'ln-soya-pulao', 'dn-egg-curry-rice'],
    profile: {
      name: 'Rohan',
      age: 21,
      refSex: 'male',
      heightCm: 178,
      weightKg: 70,
      activityLevel: 'moderate',
      diet: 'eggetarian',
      restrictions: [],
      allergies: [],
      cookingAccess: 'full-kitchen',
      preferencesText: 'High-protein eggs, soya chunks, paneer & boiled chana',
      locationId: 'delhi-north',
      customAreaLabel: 'Near North Campus Flat',
      goal: 'gain',
      budgetPeriod: 'weekly',
      budgetAmount: 1900,
      currency: 'INR',
      updatedAt: new Date().toISOString(),
    },
  },
  {
    id: 'demo-kettle-vegan',
    badge: 'Vegan · Kettle Only',
    emoji: '☕',
    title: 'Meera — Kettle-Only Dorm',
    subtitle: 'Gentle loss · Electric kettle · ₹1,100/wk · Bengaluru',
    favorites: ['bf-kettle-masala-oats', 'bf-sprouts-fruit', 'dn-kettle-dalia-soya'],
    profile: {
      name: 'Meera',
      age: 20,
      refSex: 'female',
      heightCm: 162,
      weightKg: 58,
      activityLevel: 'light',
      diet: 'vegan',
      restrictions: ['dairy-free'],
      allergies: ['dairy'],
      cookingAccess: 'kettle',
      preferencesText: 'Zero stove — kettle oats, soya granules, sprouts & fruit',
      locationId: 'bengaluru-btm',
      customAreaLabel: 'Near BTM Block A Hostel',
      goal: 'lose',
      budgetPeriod: 'weekly',
      budgetAmount: 1100,
      currency: 'INR',
      updatedAt: new Date().toISOString(),
    },
  },
];
