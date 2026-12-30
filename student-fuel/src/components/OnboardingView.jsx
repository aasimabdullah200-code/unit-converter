import React, { useState } from 'react';
import { Leaf, ArrowRight, ArrowLeft, Sparkles } from 'lucide-react';
import {
  ACTIVITY_LEVELS,
  ALLERGENS,
  COOKING_ACCESS,
  CURRENCIES,
  DEMO_PROFILES,
  DIETARY_RESTRICTIONS,
  DIET_TYPES,
  GOALS,
  validateProfileStep,
  calculateTargets,
  formatBudgetNative,
} from '../utils/nutrition.js';
import { LOCATIONS } from '../data/snacks.js';
import { SafetyBanner, Under18Notice } from './SafetyBanner.jsx';

export function OnboardingView({ onComplete, onSelectDemo }) {
  const [step, setStep] = useState(1);
  const [under18Blocked, setUnder18Blocked] = useState(false);
  const [errors, setErrors] = useState({});
  const [heightUnit, setHeightUnit] = useState('cm');
  const [weightUnit, setWeightUnit] = useState('kg');

  const [draft, setDraft] = useState({
    name: '',
    age: 20,
    refSex: 'unspecified',
    heightCm: 172,
    weightKg: 66,
    activityLevel: 'light',
    diet: 'omnivore',
    restrictions: [],
    allergies: [],
    cookingAccess: 'stovetop',
    preferencesText: '',
    locationId: 'bengaluru-btm',
    customAreaLabel: '',
    goal: 'maintain',
    budgetPeriod: 'weekly',
    budgetAmount: 1500,
    currency: 'INR',
  });

  const setField = (key, val) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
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

  const handleHeightDisplayChange = (val) => {
    const num = Number(val);
    if (heightUnit === 'in') {
      setField('heightCm', Number.isFinite(num) ? Math.round(num * 2.54) : '');
    } else {
      setField('heightCm', val);
    }
  };

  const handleWeightDisplayChange = (val) => {
    const num = Number(val);
    if (weightUnit === 'lb') {
      setField('weightKg', Number.isFinite(num) ? Number((num * 0.453592).toFixed(1)) : '');
    } else {
      setField('weightKg', val);
    }
  };

  const nextStep = () => {
    const errs = validateProfileStep(draft, step);
    if (errs.under18) {
      setUnder18Blocked(true);
      return;
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validateProfileStep(draft, 'all');
    if (errs.under18) {
      setUnder18Blocked(true);
      return;
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      if (errs.name || errs.age || errs.heightCm || errs.weightKg) setStep(1);
      else if (errs.locationId) setStep(2);
      return;
    }
    onComplete({
      ...draft,
      name: draft.name.trim(),
      age: Number(draft.age),
      heightCm: Number(draft.heightCm),
      weightKg: Number(draft.weightKg),
      budgetAmount: Number(draft.budgetAmount),
      updatedAt: new Date().toISOString(),
    });
  };

  const previewTargets = step === 3 ? calculateTargets(draft) : null;

  return (
    <div className="onboarding-page">
      <div className="onboarding-shell">
        <div className="onboarding-hero">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Leaf size={20} />
            </div>
            <div>
              Student Fuel
              <span className="brand-sub">Affordable, healthy meal planning for campus life</span>
            </div>
          </div>
        </div>

        {/* Multiple Demo Profile Presets */}
        <section className="card card-tight" aria-label="Quick start demo profiles">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.86rem', fontWeight: 750, color: 'var(--primary)' }}>
            <Sparkles size={15} aria-hidden="true" />
            Quick-start with a Demo Student Profile
          </div>
          <div className="form-grid cols-2" style={{ gap: 8 }}>
            {DEMO_PROFILES.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="swap-option"
                style={{ padding: '10px 12px' }}
                onClick={() =>
                  onSelectDemo
                    ? onSelectDemo(preset)
                    : onComplete({ ...preset.profile, updatedAt: new Date().toISOString() })
                }
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ fontSize: '1.35rem', flexShrink: 0 }} aria-hidden="true">{preset.emoji}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 750, fontSize: '0.88rem' }}>{preset.title}</div>
                    <div className="text-muted" style={{ fontSize: '0.73rem' }}>{preset.subtitle}</div>
                  </div>
                </div>
                <span className="badge badge-primary" style={{ flexShrink: 0 }}>{preset.badge}</span>
              </button>
            ))}
          </div>
        </section>

        {under18Blocked ? (
          <Under18Notice onGoBack={() => setUnder18Blocked(false)} />
        ) : (
          <form className="card" onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="stepper" aria-label={`Step ${step} of 3`}>
              {[
                { num: 1, title: '1. About You' },
                { num: 2, title: '2. Food & Kitchen' },
                { num: 3, title: '3. Goal & Budget' },
              ].map((s) => (
                <div key={s.num} className={`step-item ${step === s.num ? 'active' : step > s.num ? 'done' : ''}`}>
                  <span>{s.title}</span>
                  <div className="step-bar" />
                </div>
              ))}
            </div>

            {step === 1 && (
              <>
                <div>
                  <h1 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Let’s build your student profile</h1>
                  <p className="text-muted" style={{ fontSize: '0.88rem' }}>
                    Everything is stored locally in your browser — no account required.
                  </p>
                </div>

                <div className="form-grid cols-2">
                  <div className="field">
                    <label htmlFor="ob-name">First name or nickname *</label>
                    <input
                      id="ob-name"
                      type="text"
                      className={`input ${errors.name ? 'invalid' : ''}`}
                      placeholder="e.g., Aarav, Priya, Rohan"
                      value={draft.name}
                      onChange={(e) => setField('name', e.target.value)}
                    />
                    {errors.name && <span className="error-text">{errors.name}</span>}
                  </div>

                  <div className="field">
                    <label htmlFor="ob-age">Age (18+ only) *</label>
                    <input
                      id="ob-age"
                      type="number"
                      min="10"
                      max="100"
                      className={`input tabular ${errors.age ? 'invalid' : ''}`}
                      value={draft.age}
                      onChange={(e) => setField('age', e.target.value)}
                    />
                    {errors.age ? (
                      <span className="error-text">{errors.age}</span>
                    ) : (
                      <span className="hint">Users under 18 are directed to a health professional.</span>
                    )}
                  </div>
                </div>

                <div className="form-grid cols-3">
                  <div className="field">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label htmlFor="ob-height">Height *</label>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '2px 6px', fontSize: '0.72rem' }}
                        onClick={() => setHeightUnit((u) => (u === 'cm' ? 'in' : 'cm'))}
                      >
                        Use {heightUnit === 'cm' ? 'in' : 'cm'}
                      </button>
                    </div>
                    <input
                      id="ob-height"
                      type="number"
                      className={`input tabular ${errors.heightCm ? 'invalid' : ''}`}
                      value={heightUnit === 'in' && draft.heightCm ? Math.round(draft.heightCm / 2.54) : draft.heightCm}
                      onChange={(e) => handleHeightDisplayChange(e.target.value)}
                    />
                    <span className="hint">{heightUnit === 'cm' ? 'in centimeters' : 'in inches'}</span>
                    {errors.heightCm && <span className="error-text">{errors.heightCm}</span>}
                  </div>

                  <div className="field">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label htmlFor="ob-weight">Current weight *</label>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '2px 6px', fontSize: '0.72rem' }}
                        onClick={() => setWeightUnit((u) => (u === 'kg' ? 'lb' : 'kg'))}
                      >
                        Use {weightUnit === 'kg' ? 'lb' : 'kg'}
                      </button>
                    </div>
                    <input
                      id="ob-weight"
                      type="number"
                      step="0.1"
                      className={`input tabular ${errors.weightKg ? 'invalid' : ''}`}
                      value={weightUnit === 'lb' && draft.weightKg ? Number((draft.weightKg / 0.453592).toFixed(1)) : draft.weightKg}
                      onChange={(e) => handleWeightDisplayChange(e.target.value)}
                    />
                    <span className="hint">{weightUnit === 'kg' ? 'in kilograms' : 'in pounds'}</span>
                    {errors.weightKg && <span className="error-text">{errors.weightKg}</span>}
                  </div>

                  <div className="field">
                    <label htmlFor="ob-ref">Formula reference</label>
                    <select
                      id="ob-ref"
                      className="select"
                      value={draft.refSex}
                      onChange={(e) => setField('refSex', e.target.value)}
                    >
                      <option value="unspecified">Prefer not to say (midpoint)</option>
                      <option value="female">Female reference</option>
                      <option value="male">Male reference</option>
                    </select>
                    <span className="hint">Optional — for approximate BMR only</span>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="ob-activity">Activity level</label>
                  <select
                    id="ob-activity"
                    className="select"
                    value={draft.activityLevel}
                    onChange={(e) => setField('activityLevel', e.target.value)}
                  >
                    {ACTIVITY_LEVELS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label} — {a.desc}
                      </option>
                    ))}
                  </select>
                </div>

                <SafetyBanner>
                  <strong>Not medical advice:</strong> Student Fuel gives approximate meal, cost, and nutrition estimates
                  for general student planning — never diagnoses or crash-diet targets.
                </SafetyBanner>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Food preferences & dorm setup</h2>
                  <p className="text-muted" style={{ fontSize: '0.88rem' }}>
                    We’ll only suggest meals and snacks that fit what you eat and what you can cook.
                  </p>
                </div>

                <div className="form-grid cols-2">
                  <div className="field">
                    <label htmlFor="ob-diet">Eating style</label>
                    <select
                      id="ob-diet"
                      className="select"
                      value={draft.diet}
                      onChange={(e) => setField('diet', e.target.value)}
                    >
                      {DIET_TYPES.map((d) => (
                        <option key={d.id} value={d.id}>{d.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="ob-cooking">Cooking access</label>
                    <select
                      id="ob-cooking"
                      className="select"
                      value={draft.cookingAccess}
                      onChange={(e) => setField('cookingAccess', e.target.value)}
                    >
                      {COOKING_ACCESS.map((c) => (
                        <option key={c.id} value={c.id}>{c.label} ({c.desc})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label>Dietary restrictions (optional)</label>
                  <div className="chip-group">
                    {DIETARY_RESTRICTIONS.map((r) => {
                      const sel = draft.restrictions.includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          className={`chip-btn ${sel ? 'selected' : ''}`}
                          aria-pressed={sel}
                          onClick={() => toggleInList('restrictions', r.id)}
                        >
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <label>Allergies to exclude (optional)</label>
                  <div className="chip-group">
                    {ALLERGENS.map((a) => {
                      const sel = draft.allergies.includes(a.id);
                      return (
                        <button
                          key={a.id}
                          type="button"
                          className={`chip-btn warn ${sel ? 'selected' : ''}`}
                          aria-pressed={sel}
                          onClick={() => toggleInList('allergies', a.id)}
                        >
                          {a.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-grid cols-2">
                  <div className="field">
                    <label htmlFor="ob-location">Campus location (sample data)</label>
                    <select
                      id="ob-location"
                      className={`select ${errors.locationId ? 'invalid' : ''}`}
                      value={draft.locationId}
                      onChange={(e) => setField('locationId', e.target.value)}
                    >
                      {LOCATIONS.map((loc) => (
                        <option key={loc.id} value={loc.id}>{loc.name} — {loc.subtitle}</option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="ob-area">Landmark or neighborhood label</label>
                    <input
                      id="ob-area"
                      type="text"
                      className="input"
                      placeholder="e.g., Block B PG, Near Metro Gate 2"
                      value={draft.customAreaLabel}
                      onChange={(e) => setField('customAreaLabel', e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="ob-prefs">Foods you love or want to avoid (notes)</label>
                  <input
                    id="ob-prefs"
                    type="text"
                    className="input"
                    placeholder="e.g., Love dal-roti, poha, paneer; less oily"
                    value={draft.preferencesText}
                    onChange={(e) => setField('preferencesText', e.target.value)}
                  />
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Your goal & food budget</h2>
                  <p className="text-muted" style={{ fontSize: '0.88rem' }}>
                    We keep changes gradual and realistic — you can adjust everything anytime.
                  </p>
                </div>

                <div className="goal-grid" role="radiogroup" aria-label="Primary goal">
                  {GOALS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      role="radio"
                      aria-checked={draft.goal === g.id}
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
                    <label htmlFor="ob-currency">Currency</label>
                    <select
                      id="ob-currency"
                      className="select"
                      value={draft.currency}
                      onChange={(e) => {
                        const next = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          currency: next,
                          budgetAmount:
                            prev.budgetPeriod === 'monthly'
                              ? Math.round(CURRENCIES[next].defaultWeekly * 4.33)
                              : CURRENCIES[next].defaultWeekly,
                        }));
                      }}
                    >
                      {Object.entries(CURRENCIES).map(([code, meta]) => (
                        <option key={code} value={code}>{meta.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="ob-period">Budget period</label>
                    <select
                      id="ob-period"
                      className="select"
                      value={draft.budgetPeriod}
                      onChange={(e) => setField('budgetPeriod', e.target.value)}
                    >
                      <option value="weekly">Weekly budget</option>
                      <option value="monthly">Monthly budget</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="ob-budget">Food budget ({draft.currency}) *</label>
                    <input
                      id="ob-budget"
                      type="number"
                      min="1"
                      step="any"
                      className={`input tabular ${errors.budgetAmount ? 'invalid' : ''}`}
                      value={draft.budgetAmount}
                      onChange={(e) => setField('budgetAmount', e.target.value)}
                    />
                    {errors.budgetAmount && <span className="error-text">{errors.budgetAmount}</span>}
                  </div>
                </div>

                {previewTargets && (
                  <div className="card card-tight" style={{ background: 'var(--primary-soft)', borderColor: 'var(--primary-border)' }}>
                    <div style={{ fontWeight: 750, fontSize: '0.88rem', color: 'var(--primary)', marginBottom: 6 }}>
                      Approximate starting estimate (you can update anytime)
                    </div>
                    <div className="summary-metrics tabular">
                      <div className="summary-metric">
                        <span>Approx. Calories</span>
                        <strong>~{previewTargets.calories} kcal/day</strong>
                      </div>
                      <div className="summary-metric">
                        <span>Approx. Protein</span>
                        <strong>~{previewTargets.protein} g/day</strong>
                      </div>
                      <div className="summary-metric">
                        <span>Budget Pacing</span>
                        <strong>
                          {formatBudgetNative(
                            draft.budgetPeriod === 'monthly' ? draft.budgetAmount / 30 : draft.budgetAmount / 7,
                            draft.currency
                          )}/day
                        </strong>
                      </div>
                    </div>
                    {previewTargets.floorApplied && (
                      <p style={{ fontSize: '0.76rem', color: '#78350f', marginTop: 6 }}>
                        Safety floor applied so targets never drop into an extreme range.
                      </p>
                    )}
                  </div>
                )}

                <SafetyBanner variant="amber">
                  All calorie, protein, and store price figures are approximate. Focus on steady, sustainable habits — no
                  guaranteed weight-loss claims or crash dieting.
                </SafetyBanner>
              </>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 4 }}>
              {step > 1 ? (
                <button type="button" className="btn btn-secondary" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft size={16} aria-hidden="true" /> Back
                </button>
              ) : (
                <span />
              )}

              {step < 3 ? (
                <button type="button" className="btn btn-primary" onClick={nextStep}>
                  Continue <ArrowRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <button type="submit" className="btn btn-primary">
                  Create My Meal Plan <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
