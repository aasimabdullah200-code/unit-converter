import React, { useState } from 'react';
import { RefreshCw, Heart, CalendarX2 } from 'lucide-react';
import { DAYS, SLOTS, budgetToUsdPerWeek, formatMoney } from '../utils/nutrition.js';
import { getDayTotals, getPlanWeeklyTotals, resolveMealEntry } from '../utils/planner.js';
import { MealCard } from './MealCard.jsx';
import { EmptyState } from './EmptyState.jsx';
import { LoadingState } from './LoadingState.jsx';
import { SafetyBanner } from './SafetyBanner.jsx';

export function MealPlanView({
  profile,
  targets,
  plan,
  selectedDay,
  todayKey,
  onSelectDay,
  favorites,
  isGenerating,
  onRegenerate,
  onToggleFavorite,
  onToggleEaten,
  onChangePortion,
  onOpenRecipe,
  onOpenSwap,
  onNavigate,
}) {
  const [favOnly, setFavOnly] = useState(false);

  const dayTotals = getDayTotals(plan, selectedDay);
  const weekTotals = getPlanWeeklyTotals(plan);
  const dailyBudgetUsd = budgetToUsdPerWeek(profile) / 7;
  const overDayBudget = dayTotals.costUsd > dailyBudgetUsd * 1.1;

  const entries = SLOTS.map((slot) => ({
    slot,
    meal: resolveMealEntry(plan?.[selectedDay]?.[slot]),
  })).filter((item) => (!favOnly ? true : item.meal && favorites.includes(item.meal.id)));

  const hasAnyMealsThisDay = SLOTS.some((s) => plan?.[selectedDay]?.[s]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Your 7-Day Meal Plan</h1>
          <p className="page-subtitle">
            Tailored to {profile.diet}, {profile.cookingAccess.replace('-', ' ')} setup, and{' '}
            <strong className="tabular">{formatMoney(budgetToUsdPerWeek(profile), profile.currency)}/week</strong>{' '}
            budget.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className={`btn btn-sm ${favOnly ? 'btn-soft' : 'btn-secondary'}`}
            aria-pressed={favOnly}
            onClick={() => setFavOnly((v) => !v)}
          >
            <Heart size={14} fill={favOnly ? 'currentColor' : 'none'} aria-hidden="true" />
            Favorites ({favorites.length})
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={isGenerating}
            onClick={onRegenerate}
          >
            <RefreshCw size={14} aria-hidden="true" />
            {isGenerating ? 'Refreshing...' : 'Shuffle Plan'}
          </button>
        </div>
      </div>

      {/* 7-day selector */}
      <div className="day-strip" role="tablist" aria-label="Days of the week">
        {DAYS.map((d) => {
          const t = getDayTotals(plan, d);
          const isActive = d === selectedDay;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`day-pill ${isActive ? 'active' : ''}`}
              onClick={() => onSelectDay(d)}
            >
              <div>{d === todayKey ? `${d} •` : d}</div>
              <span className="tabular">{formatMoney(t.costUsd, profile.currency)}</span>
            </button>
          );
        })}
      </div>

      {/* Day & Week summary bar */}
      <div className="day-summary-bar">
        <div className="summary-metrics tabular">
          <div className="summary-metric">
            <span>{selectedDay} Calories*</span>
            <strong>
              ~{dayTotals.calories} kcal
              {targets && (
                <span className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 500 }}>
                  {' '}/ ~{targets.calories}
                </span>
              )}
            </strong>
          </div>
          <div className="summary-metric">
            <span>{selectedDay} Protein*</span>
            <strong>
              ~{dayTotals.protein}g
              {targets && (
                <span className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 500 }}>
                  {' '}/ ~{targets.protein}g
                </span>
              )}
            </strong>
          </div>
          <div className="summary-metric">
            <span>{selectedDay} Est. Cost*</span>
            <strong className={overDayBudget ? 'text-amber' : 'text-success'}>
              {formatMoney(dayTotals.costUsd, profile.currency)}
            </strong>
          </div>
          <div className="summary-metric">
            <span>Prep Time</span>
            <strong>~{dayTotals.prepMinutes} min</strong>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }} className="tabular">
          Week total: <strong>{formatMoney(weekTotals.costUsd, profile.currency)}</strong> /{' '}
          {formatMoney(budgetToUsdPerWeek(profile), profile.currency)}
        </div>
      </div>

      {isGenerating ? (
        <LoadingState message="Building a fresh budget-friendly week for your preferences..." />
      ) : !hasAnyMealsThisDay ? (
        <EmptyState
          icon={CalendarX2}
          title="No meals match all current filters"
          description="Your combination of dietary restrictions, allergies, and cooking access left no recipes for this day. You can broaden your cooking access or review restrictions in Profile & Settings."
          action={
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('profile')}>
              Update Preferences
            </button>
          }
        />
      ) : favOnly && entries.length === 0 ? (
        <EmptyState
          icon={Heart}
          title={`No favorite meals scheduled on ${selectedDay}`}
          description="Tap the heart icon on any meal you enjoy, and we’ll prioritize favorites when shuffling your plan."
          action={
            <button type="button" className="btn btn-secondary" onClick={() => setFavOnly(false)}>
              Show all {selectedDay} meals
            </button>
          }
        />
      ) : (
        <div className="meals-grid">
          {entries.map(({ slot, meal }) =>
            meal ? (
              <MealCard
                key={`${selectedDay}-${slot}`}
                meal={meal}
                currency={profile.currency}
                isFavorite={favorites.includes(meal.id)}
                onToggleFavorite={() => onToggleFavorite(meal.id)}
                onToggleEaten={() => onToggleEaten(selectedDay, slot)}
                onChangePortion={(p) => onChangePortion(selectedDay, slot, p)}
                onOpenRecipe={() => onOpenRecipe(selectedDay, slot)}
                onOpenSwap={() => onOpenSwap(selectedDay, slot)}
              />
            ) : (
              <div key={`${selectedDay}-${slot}`} className="meal-card" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', minHeight: 160 }}>
                <div className="meal-slot">{slot}</div>
                <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                  No {slot} matches all active filters.
                </p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onOpenSwap(selectedDay, slot)}>
                  View alternatives
                </button>
              </div>
            )
          )}
        </div>
      )}

      <SafetyBanner>
        * Tap <strong>Recipe</strong> on any meal to view simple steps, portion guidance, and swap individual
        ingredients — your shopping list and estimated costs update automatically.
      </SafetyBanner>
    </div>
  );
}
