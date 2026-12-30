import React, { useEffect } from 'react';
import { X, Clock, RotateCcw } from 'lucide-react';
import { formatMoney, SLOT_LABELS } from '../utils/nutrition.js';
import { Badge } from './Badge.jsx';

export function RecipeModal({ meal, currency, userAllergies = [], onClose, onSwapIngredient, onChangePortion }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!meal) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-head">
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div className="meal-emoji" aria-hidden="true">{meal.emoji}</div>
            <div>
              <div className="meal-slot">{SLOT_LABELS[meal.slot]} · {meal.cookingAccess.replace('-', ' ')}</div>
              <h2 id="recipe-modal-title" style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                {meal.name}
              </h2>
              <div className="badge-row" style={{ marginTop: 6 }}>
                <Badge variant="neutral"><Clock size={11} /> {meal.prepMinutes} min</Badge>
                <Badge variant="primary" >~{meal.calories} kcal</Badge>
                <Badge variant="primary">~{meal.protein}g protein</Badge>
                <Badge variant="amber">~{formatMoney(meal.costUsd, currency)}</Badge>
              </div>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close recipe dialog">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <strong style={{ fontSize: '0.84rem' }}>Portion Guidance</strong>
              <p className="text-muted" style={{ fontSize: '0.84rem' }}>{meal.portionGuide}</p>
            </div>
            <div className="portion-stepper">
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
          </div>

          <div>
            <h3 style={{ fontSize: '0.94rem', fontWeight: 750, marginBottom: 8 }}>
              Ingredients & Quick Swaps (for {meal.portion}× portion)
            </h3>
            <div className="ing-list">
              {meal.ingredients.map((ing) => {
                const currentSwapIdx = meal.swaps?.[ing.baseId];
                const hasSwaps = ing.swapOptions && ing.swapOptions.length > 0;
                return (
                  <div key={ing.baseId} className="ing-row">
                    <div className="ing-row-top">
                      <div>
                        <strong>{ing.name}</strong>{' '}
                        <span className="text-muted tabular">
                          ({ing.scaledQty} {ing.unit})
                        </span>
                        {ing.isSwapped && (
                          <span className="badge badge-amber" style={{ marginLeft: 6 }}>Swapped</span>
                        )}
                      </div>
                      <span className="tabular" style={{ fontWeight: 700, fontSize: '0.83rem' }}>
                        {formatMoney(ing.scaledPrice, currency)}
                      </span>
                    </div>

                    {hasSwaps && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        <span style={{ fontSize: '0.73rem', color: 'var(--text-soft)', fontWeight: 600 }}>
                          Swap with:
                        </span>
                        {ing.isSwapped && (
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={() => onSwapIngredient(ing.baseId, null)}
                          >
                            <RotateCcw size={12} /> Original
                          </button>
                        )}
                        {ing.swapOptions.map((opt, idx) => {
                          const isAllergen = opt.allergens?.some((a) => userAllergies.includes(a));
                          const active = currentSwapIdx === idx;
                          return (
                            <button
                              key={opt.name}
                              type="button"
                              disabled={active}
                              className={`chip-btn ${active ? 'selected' : ''}`}
                              style={{ fontSize: '0.74rem', padding: '4px 9px' }}
                              title={isAllergen ? 'Contains one of your listed allergens' : undefined}
                              onClick={() => onSwapIngredient(ing.baseId, idx)}
                            >
                              {opt.name} ({formatMoney(opt.priceUsd * meal.portion, currency)})
                              {isAllergen ? ' ⚠' : ''}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 style={{ fontSize: '0.94rem', fontWeight: 750, marginBottom: 8 }}>Simple Steps</h3>
            <ol className="recipe-steps">
              {meal.recipeSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <p className="text-muted" style={{ fontSize: '0.76rem' }}>
            * Nutrition and cost values are approximate estimates using sample store pricing.
          </p>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
