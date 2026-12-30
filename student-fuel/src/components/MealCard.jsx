import React from 'react';
import { Heart, ArrowLeftRight, Check, ChefHat, Clock } from 'lucide-react';
import { SLOT_LABELS, formatMoney } from '../utils/nutrition.js';
import { Badge } from './Badge.jsx';

export function MealCard({
  meal,
  currency,
  isFavorite,
  onToggleFavorite,
  onToggleEaten,
  onOpenRecipe,
  onOpenSwap,
  onChangePortion,
  compact = false,
}) {
  if (!meal) return null;
  const swapCount = Object.keys(meal.swaps || {}).length;

  return (
    <article className={`meal-card ${meal.eaten ? 'eaten' : ''}`}>
      <div className="meal-top">
        <div className="meal-identity">
          <div className="meal-emoji" aria-hidden="true">{meal.emoji}</div>
          <div style={{ minWidth: 0 }}>
            <div className="meal-slot">{SLOT_LABELS[meal.slot]}</div>
            <h3 className="meal-name">{meal.name}</h3>
            {!compact && <p className="meal-desc">{meal.description}</p>}
          </div>
        </div>
        <button
          type="button"
          className={`icon-btn ${isFavorite ? 'fav-active' : ''}`}
          aria-label={isFavorite ? `Remove ${meal.name} from favorites` : `Save ${meal.name} to favorites`}
          aria-pressed={isFavorite}
          onClick={onToggleFavorite}
        >
          <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="meal-stats tabular">
        <div className="meal-stat">
          <span>Calories*</span>
          <strong>{meal.calories} kcal</strong>
        </div>
        <div className="meal-stat">
          <span>Protein*</span>
          <strong>{meal.protein} g</strong>
        </div>
        <div className="meal-stat">
          <span>Prep</span>
          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <Clock size={12} aria-hidden="true" /> {meal.prepMinutes}m
          </strong>
        </div>
        <div className="meal-stat">
          <span>Est. Cost*</span>
          <strong style={{ color: 'var(--primary)' }}>{formatMoney(meal.costUsd, currency)}</strong>
        </div>
      </div>

      <div className="badge-row">
        <Badge variant="neutral">{meal.cookingAccess.replace('-', ' ')}</Badge>
        {meal.portion !== 1 && <Badge variant="info">{meal.portion}× portion</Badge>}
        {swapCount > 0 && <Badge variant="amber">{swapCount} swapped</Badge>}
        {meal.eaten && <Badge variant="success">Logged</Badge>}
      </div>

      <div className="meal-actions">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {onChangePortion && (
            <div className="portion-stepper" aria-label={`Portion multiplier for ${meal.name}`}>
              <button
                type="button"
                aria-label="Decrease portion"
                disabled={meal.portion <= 0.5}
                onClick={() => onChangePortion(Math.max(0.5, Number((meal.portion - 0.25).toFixed(2))))}
              >
                −
              </button>
              <span className="tabular">{meal.portion}×</span>
              <button
                type="button"
                aria-label="Increase portion"
                disabled={meal.portion >= 3}
                onClick={() => onChangePortion(Math.min(3, Number((meal.portion + 0.25).toFixed(2))))}
              >
                +
              </button>
            </div>
          )}

          {onToggleEaten && (
            <button
              type="button"
              className={`btn btn-sm ${meal.eaten ? 'btn-soft' : 'btn-secondary'}`}
              onClick={onToggleEaten}
              aria-pressed={meal.eaten}
            >
              <Check size={14} aria-hidden="true" />
              {meal.eaten ? 'Done' : 'Mark eaten'}
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="btn btn-sm btn-secondary" onClick={onOpenSwap}>
            <ArrowLeftRight size={14} aria-hidden="true" />
            Swap
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={onOpenRecipe}>
            <ChefHat size={14} aria-hidden="true" />
            Recipe
          </button>
        </div>
      </div>
    </article>
  );
}
