import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DAYS, calculateTargets, formatMoney } from './utils/nutrition.js';
import {
  buildShoppingList,
  generateMealPlan,
  getAlternativesForSlot,
  getPlanWeeklyTotals,
  resolveMealEntry,
} from './utils/planner.js';
import { clearAppState, loadAppState, saveAppState } from './utils/storage.js';
import { Navigation } from './components/Navigation.jsx';
import { OnboardingView } from './components/OnboardingView.jsx';
import { DashboardView } from './components/DashboardView.jsx';
import { MealPlanView } from './components/MealPlanView.jsx';
import { ShoppingListView } from './components/ShoppingListView.jsx';
import { SnacksNearbyView } from './components/SnacksNearbyView.jsx';
import { ProfileView } from './components/ProfileView.jsx';
import { RecipeModal } from './components/RecipeModal.jsx';
import { SwapMealModal } from './components/SwapMealModal.jsx';
import { Toast } from './components/Toast.jsx';

function getTodayKey() {
  // JS getDay(): 0=Sun, 1=Mon ... 6=Sat
  const idx = (new Date().getDay() + 6) % 7;
  return DAYS[idx] || 'Mon';
}

export default function App() {
  const saved = useMemo(() => loadAppState(), []);
  const todayKey = useMemo(() => getTodayKey(), []);

  const [profile, setProfile] = useState(saved?.profile || null);
  const [plan, setPlan] = useState(saved?.plan || null);
  const [favorites, setFavorites] = useState(saved?.favorites || []);
  const [checkedItems, setCheckedItems] = useState(saved?.checkedItems || []);
  const [customItems, setCustomItems] = useState(saved?.customItems || []);
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [planSeed, setPlanSeed] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);

  const [recipeTarget, setRecipeTarget] = useState(null); // { day, slot }
  const [swapTarget, setSwapTarget] = useState(null); // { day, slot }
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  };

  useEffect(() => {
    if (!profile) return;
    saveAppState({ profile, plan, favorites, checkedItems, customItems });
  }, [profile, plan, favorites, checkedItems, customItems]);

  const targets = useMemo(() => (profile ? calculateTargets(profile) : null), [profile]);
  const weeklyTotals = useMemo(() => (plan ? getPlanWeeklyTotals(plan) : { costUsd: 0 }), [plan]);
  const shoppingCount = useMemo(() => {
    if (!plan) return 0;
    const all = [...buildShoppingList(plan), ...customItems];
    return all.filter((i) => !checkedItems.includes(i.id)).length;
  }, [plan, customItems, checkedItems]);

  const handleCompleteOnboarding = (newProfile) => {
    const newPlan = generateMealPlan(newProfile, favorites, 0);
    setProfile(newProfile);
    setPlan(newPlan);
    setSelectedDay(todayKey);
    setActivePage('dashboard');
    showToast(`Welcome, ${newProfile.name}! Your personalized plan is ready.`);
  };

  const handleSaveProfile = (updated) => {
    setProfile(updated);
    setIsGenerating(true);
    setActivePage('meals');
    setTimeout(() => {
      setPlan(generateMealPlan(updated, favorites, planSeed));
      setIsGenerating(false);
      showToast('Profile saved & meal plan updated.');
    }, 320);
  };

  const handleRegenerate = () => {
    if (!profile) return;
    const nextSeed = planSeed + 1;
    setPlanSeed(nextSeed);
    setIsGenerating(true);
    setTimeout(() => {
      setPlan(generateMealPlan(profile, favorites, nextSeed));
      setIsGenerating(false);
      showToast('Refreshed your 7-day meal plan.');
    }, 360);
  };

  const handleToggleFavorite = (mealId) => {
    setFavorites((prev) => {
      const exists = prev.includes(mealId);
      showToast(exists ? 'Removed from favorites.' : 'Saved to favorites!');
      return exists ? prev.filter((x) => x !== mealId) : [...prev, mealId];
    });
  };

  const updateSlotEntry = (day, slot, updater) => {
    setPlan((prev) => {
      if (!prev?.[day]) return prev;
      return {
        ...prev,
        [day]: {
          ...prev[day],
          [slot]: updater(prev[day][slot]),
        },
      };
    });
  };

  const handleToggleEaten = (day, slot) => {
    updateSlotEntry(day, slot, (entry) => (entry ? { ...entry, eaten: !entry.eaten } : entry));
  };

  const handleChangePortion = (day, slot, portion) => {
    updateSlotEntry(day, slot, (entry) => (entry ? { ...entry, portion } : entry));
  };

  const handleSwapMeal = (day, slot, newMealId) => {
    updateSlotEntry(day, slot, (entry) => ({
      mealId: newMealId,
      portion: entry?.portion || 1,
      swaps: {},
      eaten: false,
    }));
    setSwapTarget(null);
    showToast('Meal swapped! Shopping list updated.');
  };

  const handleSwapIngredient = (day, slot, baseId, swapIdx) => {
    updateSlotEntry(day, slot, (entry) => {
      if (!entry) return entry;
      const nextSwaps = { ...(entry.swaps || {}) };
      if (swapIdx === null) delete nextSwaps[baseId];
      else nextSwaps[baseId] = swapIdx;
      return { ...entry, swaps: nextSwaps };
    });
    showToast(swapIdx === null ? 'Restored original ingredient.' : 'Ingredient swapped!');
  };

  const handleToggleChecked = (id) => {
    setCheckedItems((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAddCustomItem = (item) => {
    setCustomItems((prev) => [...prev, item]);
    showToast(`Added "${item.name}" to shopping list.`);
  };

  const handleAddSnackToList = (snack) => {
    const id = `snack-${snack.id}`;
    setCustomItems((prev) => {
      if (prev.some((i) => i.id === id)) {
        showToast(`${snack.name} is already on your list.`);
        return prev;
      }
      showToast(`Added ${snack.name} to shopping list.`);
      return [
        ...prev,
        {
          id,
          name: `${snack.name} (${snack.storeName})`,
          qty: '1',
          unit: 'pack',
          category: 'Snacks & Custom',
          priceUsd: snack.priceUsd,
        },
      ];
    });
  };

  const handleCopyList = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Shopping list copied to clipboard!');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Shopping list copied!');
    }
  };

  const handleUpdateLocation = (locationId, customAreaLabel) => {
    setProfile((prev) => ({
      ...prev,
      locationId,
      customAreaLabel,
      updatedAt: new Date().toISOString(),
    }));
    showToast('Search area updated.');
  };

  const handleSelectDemo = (preset) => {
    const demoProfile = { ...preset.profile, updatedAt: new Date().toISOString() };
    const favs = preset.favorites || [];
    setProfile(demoProfile);
    setPlan(generateMealPlan(demoProfile, favs, 0));
    setCheckedItems([]);
    setCustomItems([]);
    setFavorites(favs);
    setSelectedDay(todayKey);
    setActivePage('dashboard');
    showToast(`Loaded demo profile: ${preset.title}`);
  };

  const handleClearAll = () => {
    if (!window.confirm('Clear all saved profile data, meal plan, and shopping list items?')) return;
    clearAppState();
    setProfile(null);
    setPlan(null);
    setFavorites([]);
    setCheckedItems([]);
    setCustomItems([]);
    setActivePage('dashboard');
  };

  // Show onboarding if no profile yet (or invalid under-18 state)
  if (!profile || !plan || Number(profile.age) < 18) {
    return (
      <>
        <OnboardingView onComplete={handleCompleteOnboarding} onSelectDemo={handleSelectDemo} />
        <Toast message={toast} />
      </>
    );
  }

  const activeRecipeMeal = recipeTarget ? resolveMealEntry(plan?.[recipeTarget.day]?.[recipeTarget.slot]) : null;
  const swapEntry = swapTarget ? plan?.[swapTarget.day]?.[swapTarget.slot] : null;
  const swapOptions = swapTarget
    ? getAlternativesForSlot(swapTarget.slot, profile, swapEntry?.mealId)
    : { compatible: [], needsMoreEquipment: [] };

  return (
    <div className="app-shell">
      <Navigation
        activePage={activePage}
        onNavigate={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        profile={profile}
        weeklyPlanCostFormatted={formatMoney(weeklyTotals.costUsd, profile.currency)}
        shoppingRemainingCount={shoppingCount}
      />

      <main className="app-main">
        {activePage === 'dashboard' && (
          <DashboardView
            profile={profile}
            targets={targets}
            plan={plan}
            todayKey={todayKey}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onToggleEaten={handleToggleEaten}
            onChangePortion={handleChangePortion}
            onOpenRecipe={(day, slot) => setRecipeTarget({ day, slot })}
            onOpenSwap={(day, slot) => setSwapTarget({ day, slot })}
            onNavigate={setActivePage}
            onAddSnackToList={handleAddSnackToList}
          />
        )}

        {activePage === 'meals' && (
          <MealPlanView
            profile={profile}
            targets={targets}
            plan={plan}
            selectedDay={selectedDay}
            todayKey={todayKey}
            onSelectDay={setSelectedDay}
            favorites={favorites}
            isGenerating={isGenerating}
            onRegenerate={handleRegenerate}
            onToggleFavorite={handleToggleFavorite}
            onToggleEaten={handleToggleEaten}
            onChangePortion={handleChangePortion}
            onOpenRecipe={(day, slot) => setRecipeTarget({ day, slot })}
            onOpenSwap={(day, slot) => setSwapTarget({ day, slot })}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'shopping' && (
          <ShoppingListView
            profile={profile}
            plan={plan}
            checkedItems={checkedItems}
            customItems={customItems}
            onToggleChecked={handleToggleChecked}
            onClearChecked={() => setCheckedItems([])}
            onAddCustomItem={handleAddCustomItem}
            onRemoveCustomItem={(id) => setCustomItems((prev) => prev.filter((x) => x.id !== id))}
            onCopyList={handleCopyList}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'snacks' && (
          <SnacksNearbyView
            profile={profile}
            onUpdateLocation={handleUpdateLocation}
            onAddSnackToList={handleAddSnackToList}
          />
        )}

        {activePage === 'profile' && (
          <ProfileView
            profile={profile}
            favorites={favorites}
            onSaveProfile={handleSaveProfile}
            onToggleFavorite={handleToggleFavorite}
            onSelectDemo={handleSelectDemo}
            onClearAll={handleClearAll}
          />
        )}
      </main>

      {activeRecipeMeal && recipeTarget && (
        <RecipeModal
          meal={activeRecipeMeal}
          currency={profile.currency}
          userAllergies={profile.allergies || []}
          onClose={() => setRecipeTarget(null)}
          onSwapIngredient={(baseId, swapIdx) =>
            handleSwapIngredient(recipeTarget.day, recipeTarget.slot, baseId, swapIdx)
          }
          onChangePortion={(p) => handleChangePortion(recipeTarget.day, recipeTarget.slot, p)}
        />
      )}

      {swapTarget && (
        <SwapMealModal
          slot={swapTarget.slot}
          currentMealId={swapEntry?.mealId}
          compatible={swapOptions.compatible}
          needsMoreEquipment={swapOptions.needsMoreEquipment}
          currency={profile.currency}
          favorites={favorites}
          onSelect={(mealId) => handleSwapMeal(swapTarget.day, swapTarget.slot, mealId)}
          onClose={() => setSwapTarget(null)}
        />
      )}

      <Toast message={toast} />
    </div>
  );
}
