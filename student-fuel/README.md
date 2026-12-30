# Student Fuel — Affordable Healthy Meal Planner

A responsive, mobile-first React + Vite MVP that helps students living away from home plan affordable, healthy meals on a dorm or shared-kitchen budget.

## Features
- **Guided Onboarding (18+ Safety Check):** Collects age, height (`cm`/`in`), weight (`kg`/`lb`), activity level, eating style, dietary restrictions, allergies, cooking access (`no-cook` to `full-kitchen`), campus location, goal (`maintain`, `lose fat gently`, `gain muscle`), currency (`USD`, `INR`, `GBP`, `EUR`), and weekly/monthly budget. Includes a **Try Demo Profile** shortcut.
- **Under-18 Guardrail:** Users under 18 do **not** receive personalized calorie or nutrition targets and are directed to a qualified health professional.
- **Dashboard:** Today’s 4 meals, approximate calorie/protein progress, remaining weekly budget, meals logged, gentle daily habit tip, and quick budget snack suggestions nearby.
- **7-Day Meal Plan:** Personalized week across breakfast, lunch, dinner, and snacks with simple recipes, portion guidance, prep times, estimated costs, favorites, meal swapping, **live ingredient swapping**, and **portion multiplier steppers** (`0.5×–3×`).
- **Shopping List:** Auto-aggregated from your active 7-day meal plan (reflecting swaps & portions), grouped by grocery category, with check-off tracking, custom item entry, remaining cost vs budget, and one-click plain-text copy.
- **Budget Snacks Nearby (`SAMPLE DATA`):** Recommends healthier grab-and-go snacks based on budget, dietary needs, allergies, location, and search radius, showing price, distance, and stock status (`In Stock` / `Low Stock` / `Out of Stock`).
- **Profile & Settings:** Update any profile detail, manage saved favorites, reset to demo data, or clear all locally stored data.

## Setup Instructions
Requires **Node.js 18+**.

```powershell
cd C:\Users\Asus\Desktop\student-fuel
npm install
npm run dev
```

Then open the local URL printed by Vite (typically `http://localhost:5173`).

### Production Build & Preview
```powershell
npm run build
npm run preview
```

## Notes & Disclaimers
- **Local Storage Only:** All profile, meal plan, favorite, and shopping list data is saved in your browser's `localStorage` — no backend or account is required.
- **Sample Store Data:** The *Budget Snacks Nearby* feature uses illustrative mock data for 3 sample campus areas because live GPS/store inventory APIs are not configured.
- **Health & Safety:** All calorie, protein, and cost values are approximate estimates and are **not medical advice**. No extreme deficits, crash diets, or guaranteed weight-loss claims are used. Always check real product labels for allergens.

## Project Structure
```text
src/
├── main.jsx
├── App.jsx
├── styles.css
├── data/
│   ├── meals.js        # 28 student-friendly meals with swaps & recipes
│   └── snacks.js       # 3 sample campus areas & 18 budget snacks
├── utils/
│   ├── nutrition.js    # Mifflin-St Jeor (18+), safe targets, currency & validation
│   ├── planner.js      # Meal plan generator, resolver & shopping list builder
│   └── storage.js      # Safe localStorage helpers
└── components/
    ├── Badge.jsx, ProgressBar.jsx, EmptyState.jsx, LoadingState.jsx
    ├── SafetyBanner.jsx, Toast.jsx, Navigation.jsx, MealCard.jsx
    ├── RecipeModal.jsx, SwapMealModal.jsx
    ├── OnboardingView.jsx, DashboardView.jsx, MealPlanView.jsx
    └── ShoppingListView.jsx, SnacksNearbyView.jsx, ProfileView.jsx
```
