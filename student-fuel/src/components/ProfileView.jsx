import React, { useState } from 'react';
import { Save, RotateCcw, Trash2, Heart } from 'lucide-react';
import {
  ACTIVITY_LEVELS,
  ALLERGENS,
  COOKING_ACCESS,
  CURRENCIES,
  DEMO_PROFILES,
  DIETARY_RESTRICTIONS,
  DIET_TYPES,
  GOALS,
  calculateTargets,
  validateProfileStep,
} from '../utils/nutrition.js';
import { LOCATIONS } from '../data/snacks.js';
import { getMealById } from '../utils/planner.js';
import { SafetyBanner, Under18Notice } from './SafetyBanner.jsx';

export function ProfileView({
  profile,
  favorites,
  onSaveProfile,
  onToggleFavorite,
  onSelectDemo,
  onClearAll,
}) {
  const [draft, setDraft] = useState({ ...profile });
  const [errors, setErrors] = useState({});
  const [under18Warn, setUnder18Warn] = useState(false);

  const setField = (k, v) => {
    setDraft((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => ({ ...prev, [k]: undefined }));
    setUnder18Warn(false);
  };

  const toggleInList = (key, value) => {
    setDraft((prev) => {
      const list = prev[key] || [];
      return {
        ...prev,
        [key]: list.includes(value) ? list.filter((x) => x !== value) : [...list, value],
      };
    });
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = validateProfileStep(draft, 'all');
    if (errs.under18) {
      setUnder18Warn(true);
      return;
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSaveProfile({
      ...draft,
      name: draft.name.trim(),
      age: Number(draft.age),
      heightCm: Number(draft.heightCm),
      weightKg: Number(draft.weightKg),
      budgetAmount: Number(draft.budgetAmount),
      updatedAt: new Date().toISOString(),
    });
  };

  const preview = calculateTargets(draft);
  const favMeals = favorites.map((id) => getMealById(id)).filter(Boolean);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile & Settings</h1>
          <p className="page-subtitle">
            Update your goals, budget, kitchen setup, or allergies anytime. Saving refreshes your plan.
          </p>
        </div>
      </div>

      {under18Warn && <Under18Notice onGoBack={() => setUnder18Warn(false)} />}

      <form className="card" onSubmit={handleSave} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h2 className="card-title">Personal Profile (18+)</h2>
        <div className="form-grid cols-3">
          <div className="field">
            <label htmlFor="pf-name">Name *</label>
            <input
              id="pf-name"
              type="text"
              className={`input ${errors.name ? 'invalid' : ''}`}
              value={draft.name}
              onChange={(e) => setField('name', e.target.value)}
            />
            {errors.name && <span className="error-text">{errors.name}</span>}
          </div>
          <div className="field">
            <label htmlFor="pf-age">Age (18+) *</label>
            <input
              id="pf-age"
              type="number"
              className={`input tabular ${errors.age ? 'invalid' : ''}`}
              value={draft.age}
              onChange={(e) => setField('age', e.target.value)}
            />
            {errors.age && <span className="error-text">{errors.age}</span>}
          </div>
          <div className="field">
            <label htmlFor="pf-ref">Formula reference</label>
            <select id="pf-ref" className="select" value={draft.refSex || 'unspecified'} onChange={(e) => setField('refSex', e.target.value)}>
              <option value="unspecified">Prefer not to say (midpoint)</option>
              <option value="female">Female reference</option>
              <option value="male">Male reference</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="pf-h">Height (cm) *</label>
            <input
              id="pf-h"
              type="number"
              className={`input tabular ${errors.heightCm ? 'invalid' : ''}`}
              value={draft.heightCm}
              onChange={(e) => setField('heightCm', e.target.value)}
            />
            {errors.heightCm && <span className="error-text">{errors.heightCm}</span>}
          </div>
          <div className="field">
            <label htmlFor="pf-w">Weight (kg) *</label>
            <input
              id="pf-w"
              type="number"
              step="0.1"
              className={`input tabular ${errors.weightKg ? 'invalid' : ''}`}
              value={draft.weightKg}
              onChange={(e) => setField('weightKg', e.target.value)}
            />
            {errors.weightKg && <span className="error-text">{errors.weightKg}</span>}
          </div>
          <div className="field">
            <label htmlFor="pf-act">Activity level</label>
            <select id="pf-act" className="select" value={draft.activityLevel} onChange={(e) => setField('activityLevel', e.target.value)}>
              {ACTIVITY_LEVELS.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="divider" />

        <h2 className="card-title">Goal & Budget</h2>
        <div className="goal-grid">
          {GOALS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`goal-card ${draft.goal === g.id ? 'selected' : ''}`}
              onClick={() => setField('goal', g.id)}
            >
              <strong>{g.label}</strong>
              <span>{g.desc}</span>
            </button>
          ))}
        </div>

        <div className="form-grid cols-3">
          <div className="field">
            <label htmlFor="pf-curr">Currency</label>
            <select id="pf-curr" className="select" value={draft.currency} onChange={(e) => setField('currency', e.target.value)}>
              {Object.entries(CURRENCIES).map(([code, meta]) => (
                <option key={code} value={code}>{meta.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pf-per">Budget period</label>
            <select id="pf-per" className="select" value={draft.budgetPeriod} onChange={(e) => setField('budgetPeriod', e.target.value)}>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="pf-bud">Budget amount ({draft.currency}) *</label>
            <input
              id="pf-bud"
              type="number"
              step="any"
              className={`input tabular ${errors.budgetAmount ? 'invalid' : ''}`}
              value={draft.budgetAmount}
              onChange={(e) => setField('budgetAmount', e.target.value)}
            />
            {errors.budgetAmount && <span className="error-text">{errors.budgetAmount}</span>}
          </div>
        </div>

        {preview && (
          <div className="safety-banner info tabular">
            <div>
              <strong>Updated approx. target:</strong> ~{preview.calories} kcal/day · ~{preview.protein}g protein/day
              {preview.floorApplied && ' (safety floor applied to avoid extreme deficits)'}.
            </div>
          </div>
        )}

        <div className="divider" />

        <h2 className="card-title">Food Preferences, Kitchen & Location</h2>
        <div className="form-grid cols-2">
          <div className="field">
            <label htmlFor="pf-diet">Eating style</label>
            <select id="pf-diet" className="select" value={draft.diet} onChange={(e) => setField('diet', e.target.value)}>
              {DIET_TYPES.map((d) => (
                <option key={d.id} value={d.id}>{d.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pf-cook">Cooking access</label>
            <select id="pf-cook" className="select" value={draft.cookingAccess} onChange={(e) => setField('cookingAccess', e.target.value)}>
              {COOKING_ACCESS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pf-loc">Campus area (sample data)</label>
            <select id="pf-loc" className="select" value={draft.locationId} onChange={(e) => setField('locationId', e.target.value)}>
              {LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pf-area">Neighborhood label</label>
            <input
              id="pf-area"
              type="text"
              className="input"
              value={draft.customAreaLabel || ''}
              onChange={(e) => setField('customAreaLabel', e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label>Dietary restrictions</label>
          <div className="chip-group">
            {DIETARY_RESTRICTIONS.map((r) => {
              const sel = (draft.restrictions || []).includes(r.id);
              return (
                <button key={r.id} type="button" className={`chip-btn ${sel ? 'selected' : ''}`} onClick={() => toggleInList('restrictions', r.id)}>
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="field">
          <label>Allergies to exclude</label>
          <div className="chip-group">
            {ALLERGENS.map((a) => {
              const sel = (draft.allergies || []).includes(a.id);
              return (
                <button key={a.id} type="button" className={`chip-btn warn ${sel ? 'selected' : ''}`} onClick={() => toggleInList('allergies', a.id)}>
                  {a.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary">
            <Save size={16} aria-hidden="true" /> Save & Update Meal Plan
          </button>
        </div>
      </form>

      {/* Favorites */}
      <section className="card">
        <h2 className="card-title" style={{ marginBottom: 10 }}>
          <Heart size={17} color="#dc2626" aria-hidden="true" /> Saved Favorite Meals ({favMeals.length})
        </h2>
        {favMeals.length === 0 ? (
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
            You haven’t favorited any meals yet. Tap the heart icon on any meal card to save it here.
          </p>
        ) : (
          <div className="chip-group">
            {favMeals.map((m) => (
              <button
                key={m.id}
                type="button"
                className="chip-btn selected"
                title="Click to remove from favorites"
                onClick={() => onToggleFavorite(m.id)}
              >
                {m.emoji} {m.name} ×
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Switch Demo Profiles */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="card-title">
          <RotateCcw size={17} color="var(--primary)" aria-hidden="true" /> Switch Demo Profile Preset
        </h2>
        <div className="form-grid cols-2" style={{ gap: 8 }}>
          {DEMO_PROFILES.map((preset) => {
            const isCurrent =
              draft.name === preset.profile.name &&
              draft.diet === preset.profile.diet &&
              draft.cookingAccess === preset.profile.cookingAccess;
            return (
              <button
                key={preset.id}
                type="button"
                className="swap-option"
                style={{
                  padding: '10px 12px',
                  borderColor: isCurrent ? 'var(--primary)' : undefined,
                  background: isCurrent ? 'var(--primary-soft)' : undefined,
                }}
                onClick={() => {
                  setDraft({ ...preset.profile });
                  setErrors({});
                  setUnder18Warn(false);
                  onSelectDemo(preset);
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ fontSize: '1.3rem', flexShrink: 0 }} aria-hidden="true">{preset.emoji}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 750, fontSize: '0.88rem' }}>{preset.title}</div>
                    <div className="text-muted" style={{ fontSize: '0.73rem' }}>{preset.subtitle}</div>
                  </div>
                </div>
                <span className={`badge ${isCurrent ? 'badge-success' : 'badge-primary'}`} style={{ flexShrink: 0 }}>
                  {isCurrent ? 'Active' : preset.badge}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Health & Privacy */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="card-title">Data & Health Disclaimer</h2>
        <SafetyBanner>
          All profile details, favorites, and shopping lists are stored <strong>locally in your browser</strong>{' '}
          (<code>localStorage</code>). Student Fuel is not medical advice, does not diagnose conditions, and only
          provides approximate planning estimates for adults 18+. Focus on gradual, sustainable progress.
        </SafetyBanner>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-danger btn-sm" onClick={onClearAll}>
            <Trash2 size={14} aria-hidden="true" /> Clear All Data & Restart
          </button>
        </div>
      </section>
    </div>
  );
}
