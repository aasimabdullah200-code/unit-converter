import React from 'react';
import {
  Flame,
  Dumbbell,
  Wallet,
  CheckCircle2,
  MapPin,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import {
  SLOTS,
  budgetToUsdPerWeek,
  formatMoney,
} from '../utils/nutrition.js';
import { getDayTotals, getPlanWeeklyTotals, resolveMealEntry } from '../utils/planner.js';
import { getSnacksForLocation, LOCATIONS } from '../data/snacks.js';
import { MealCard } from './MealCard.jsx';
import { ProgressBar } from './ProgressBar.jsx';
import { Badge } from './Badge.jsx';
import { SafetyBanner } from './SafetyBanner.jsx';

const DAILY_TIPS = [
  'Boil extra dal, rajma, or chana once — pair with rice, roti, or chaat across 2 days to save time & gas.',
  'Soya chunks, roasted chana, eggs, and sattu give the highest protein per rupee for hostel budgets.',
  'Add 1 katori kachumber salad or dahi to simple dal-chawal to instantly balance your plate.',
  'Keep roasted chana, makhana, and seasonal fruit in your bag so skipping meals doesn’t lead to oily canteen snacks.',
];

export function DashboardView({
  profile,
  targets,
  plan,
  todayKey,
  favorites,
  onToggleFavorite,
  onToggleEaten,
  onChangePortion,
  onOpenRecipe,
  onOpenSwap,
  onNavigate,
  onAddSnackToList,
}) {
  const dayTotals = getDayTotals(plan, todayKey);
  const weekTotals = getPlanWeeklyTotals(plan);
  const weeklyBudgetUsd = budgetToUsdPerWeek(profile);
  const remainingUsd = weeklyBudgetUsd - weekTotals.costUsd;
  const overBudget = remainingUsd < 0;

  const loc = LOCATIONS.find((l) => l.id === profile.locationId) || LOCATIONS[0];
  const tip = DAILY_TIPS[new Date().getDate() % DAILY_TIPS.length];

  // Top 3 healthy in-stock budget snacks for the student's location & restrictions
  const quickSnacks = getSnacksForLocation(profile.locationId)
    .filter((sn) => {
      if (sn.availability === 'out_of_stock') return false;
      if (profile.diet && !sn.dietTags.includes(profile.diet)) return false;
      if ((profile.allergies || []).some((a) => sn.allergens.includes(a))) return false;
      if ((profile.restrictions || []).some((r) => !sn.restrictions.includes(r))) return false;
      return true;
    })
    .sort((a, b) => a.priceUsd - b.priceUsd)
    .slice(0, 3);

  const calPct = targets ? dayTotals.eatenCalories : dayTotals.calories;
  const todayMeals = SLOTS.map((slot) => ({
    slot,
    resolved: resolveMealEntry(plan?.[todayKey]?.[slot]),
  }));

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Hey {profile.name} — ready to fuel your day?</h1>
          <p className="page-subtitle">
            Today ({todayKey}) · Goal:{' '}
            <strong>
              {profile.goal === 'lose' ? 'Gentle fat loss' : profile.goal === 'gain' ? 'Gain muscle' : 'Maintain weight'}
            </strong>{' '}
            · {profile.customAreaLabel || loc.name}
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('shopping')}>
            View Shopping List
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('meals')}>
            Full 7-Day Plan <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="kpi-grid" aria-label="Daily progress summary">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Calories Today*</span>
            <Flame size={16} color="var(--primary)" aria-hidden="true" />
          </div>
          <div className="kpi-value tabular">
            {dayTotals.eatenCalories} <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-soft)' }}>/ ~{targets?.calories || dayTotals.calories}</span>
          </div>
          <ProgressBar
            value={calPct}
            max={targets?.calories || Math.max(1, dayTotals.calories)}
            tone={targets && dayTotals.eatenCalories > targets.calories * 1.15 ? 'amber' : 'primary'}
          />
          <span className="kpi-sub tabular">Planned today: ~{dayTotals.calories} kcal</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Protein Today*</span>
            <Dumbbell size={16} color="var(--primary)" aria-hidden="true" />
          </div>
          <div className="kpi-value tabular">
            {dayTotals.eatenProtein}g <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-soft)' }}>/ ~{targets?.protein || dayTotals.protein}g</span>
          </div>
          <ProgressBar
            value={dayTotals.eatenProtein}
            max={targets?.protein || Math.max(1, dayTotals.protein)}
            tone="success"
          />
          <span className="kpi-sub tabular">Planned today: ~{dayTotals.protein}g</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Weekly Budget Left*</span>
            <Wallet size={16} color={overBudget ? '#dc2626' : 'var(--primary)'} aria-hidden="true" />
          </div>
          <div className={`kpi-value tabular ${overBudget ? 'text-danger' : ''}`}>
            {overBudget ? `−${formatMoney(Math.abs(remainingUsd), profile.currency)}` : formatMoney(remainingUsd, profile.currency)}
          </div>
          <ProgressBar
            value={weekTotals.costUsd}
            max={weeklyBudgetUsd}
            tone={overBudget ? 'danger' : weekTotals.costUsd > weeklyBudgetUsd * 0.85 ? 'amber' : 'primary'}
          />
          <span className="kpi-sub tabular">
            Plan est. {formatMoney(weekTotals.costUsd, profile.currency)} of {formatMoney(weeklyBudgetUsd, profile.currency)}
          </span>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Meals Logged</span>
            <CheckCircle2 size={16} color="#16a34a" aria-hidden="true" />
          </div>
          <div className="kpi-value tabular">
            {dayTotals.eatenCount} <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-soft)' }}>/ {dayTotals.totalCount}</span>
          </div>
          <ProgressBar value={dayTotals.eatenCount} max={Math.max(1, dayTotals.totalCount)} tone="success" />
          <span className="kpi-sub">Prep time today: ~{dayTotals.prepMinutes} min total</span>
        </div>
      </section>

      {/* Daily gentle tip */}
      <div className="safety-banner info">
        <Sparkles size={17} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <div>
          <strong>Today’s steady habit:</strong> {tip}
        </div>
      </div>

      {/* Today's Meals */}
      <section aria-label="Today's meals">
        <div className="card-header" style={{ marginBottom: 10 }}>
          <h2 className="card-title">Today’s Meals ({todayKey})</h2>
          <span className="text-muted tabular" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
            Day est. {formatMoney(dayTotals.costUsd, profile.currency)} · ~{dayTotals.calories} kcal · ~{dayTotals.protein}g protein
          </span>
        </div>

        <div className="meals-grid">
          {todayMeals.map(({ slot, resolved }) =>
            resolved ? (
              <MealCard
                key={slot}
                meal={resolved}
                currency={profile.currency}
                isFavorite={favorites.includes(resolved.id)}
                onToggleFavorite={() => onToggleFavorite(resolved.id)}
                onToggleEaten={() => onToggleEaten(todayKey, slot)}
                onChangePortion={(p) => onChangePortion(todayKey, slot, p)}
                onOpenRecipe={() => onOpenRecipe(todayKey, slot)}
                onOpenSwap={() => onOpenSwap(todayKey, slot)}
                compact
              />
            ) : (
              <div key={slot} className="meal-card" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', minHeight: 140 }}>
                <div className="meal-slot">{slot}</div>
                <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                  No matching meal for your strict filters.
                </p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onOpenSwap(todayKey, slot)}>
                  Browse options
                </button>
              </div>
            )
          )}
        </div>
      </section>

      {/* Quick Budget Snacks Nearby */}
      <section className="card" aria-label="Quick budget snacks nearby">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2 className="card-title">
              <MapPin size={18} color="var(--primary)" aria-hidden="true" /> Quick Budget Snacks Nearby
            </h2>
            <Badge variant="amber">SAMPLE DATA</Badge>
          </div>
          <button type="button" className="btn btn-soft btn-sm" onClick={() => onNavigate('snacks')}>
            Explore all snacks <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>

        {quickSnacks.length === 0 ? (
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
            No in-stock snacks match all current filters. Visit Snacks Nearby to adjust your radius or filter settings.
          </p>
        ) : (
          <div className="quick-snacks-grid">
            {quickSnacks.map((sn) => (
              <div key={sn.id} className="quick-snack-tile">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: '1.35rem' }} aria-hidden="true">{sn.emoji}</span>
                    <strong style={{ fontSize: '0.88rem', lineHeight: 1.2 }}>{sn.name}</strong>
                  </div>
                  <strong className="tabular" style={{ color: 'var(--primary)', fontSize: '0.92rem' }}>
                    {formatMoney(sn.priceUsd, profile.currency)}
                  </strong>
                </div>
                <div className="snack-meta">
                  <span>{sn.storeName}</span>
                  <span className="tabular">• {sn.distanceKm} km</span>
                  <span className="tabular">• ~{sn.protein}g P</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 4 }}>
                  <Badge variant={sn.availability === 'low_stock' ? 'amber' : 'success'}>
                    {sn.availability === 'low_stock' ? 'Low stock' : 'In stock'}
                  </Badge>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onAddSnackToList(sn)}
                  >
                    + Add to list
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <SafetyBanner>
        * Nutrition targets, meal calories, protein, and store prices are approximate estimates and do not constitute
        medical advice. Consult a qualified healthcare provider or registered dietitian for personalized medical nutrition
        guidance.
      </SafetyBanner>
    </div>
  );
}
