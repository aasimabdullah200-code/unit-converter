import React, { useEffect } from 'react';
import { X, Clock } from 'lucide-react';
import { SLOT_LABELS, formatMoney } from '../utils/nutrition.js';
import { resolveMealEntry } from '../utils/planner.js';
import { Badge } from './Badge.jsx';

export function SwapMealModal({
  slot,
  currentMealId,
  compatible = [],
  needsMoreEquipment = [],
  currency,
  favorites = [],
  onSelect,
  onClose,
}) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const current = currentMealId ? resolveMealEntry({ mealId: currentMealId, portion: 1 }) : null;

  const renderOption = (m, extraBadge) => {
    const r = resolveMealEntry({ mealId: m.id, portion: 1 });
    const diff = current ? r.costUsd - current.costUsd : 0;
    const isFav = favorites.includes(m.id);
    return (
      <button key={m.id} type="button" className="swap-option" onClick={() => onSelect(m.id)}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
          <div className="meal-emoji" style={{ width: 40, height: 40, fontSize: '1.25rem' }} aria-hidden="true">
            {m.emoji}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 750, fontSize: '0.92rem' }}>
              {m.name} {isFav ? '♥' : ''}
            </div>
            <div className="badge-row" style={{ marginTop: 4 }}>
              <Badge variant="neutral">~{r.calories} kcal</Badge>
              <Badge variant="neutral">~{r.protein}g P</Badge>
              <Badge variant="neutral"><Clock size={10} /> {m.prepMinutes}m</Badge>
              {extraBadge}
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div className="tabular" style={{ fontWeight: 800, color: 'var(--primary)' }}>
            {formatMoney(r.costUsd, currency)}
          </div>
          {current && Math.abs(diff) >= 0.05 && (
            <div
              className={`tabular ${diff < 0 ? 'text-success' : 'text-amber'}`}
              style={{ fontSize: '0.73rem', fontWeight: 700 }}
            >
              {diff < 0 ? `Save ${formatMoney(Math.abs(diff), currency)}` : `+${formatMoney(diff, currency)}`}
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="swap-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-head">
          <div>
            <div className="meal-slot">Swap {SLOT_LABELS[slot]}</div>
            <h2 id="swap-modal-title" style={{ fontSize: '1.15rem', fontWeight: 800 }}>
              Choose a replacement meal
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close swap dialog">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {compatible.length === 0 && needsMoreEquipment.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.9rem' }}>
              No other meals match your current dietary restrictions and allergies for this slot.
              You can still swap individual ingredients inside the recipe view!
            </p>
          ) : (
            <>
              {compatible.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <strong style={{ fontSize: '0.84rem' }}>Matches your profile & kitchen</strong>
                  {compatible.map((m) => renderOption(m))}
                </div>
              )}

              {needsMoreEquipment.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <strong style={{ fontSize: '0.84rem' }} className="text-muted">
                    Needs extra cooking equipment
                  </strong>
                  {needsMoreEquipment.map((m) =>
                    renderOption(m, <Badge variant="amber">{m.cookingAccess.replace('-', ' ')}</Badge>)
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
