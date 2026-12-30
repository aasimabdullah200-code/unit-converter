import React, { useMemo, useState } from 'react';
import { Copy, Plus, Trash2, ShoppingBasket, CheckCheck } from 'lucide-react';
import { budgetToUsdPerWeek, formatMoney, getCurrencyMeta } from '../utils/nutrition.js';
import { buildShoppingList } from '../utils/planner.js';
import { ProgressBar } from './ProgressBar.jsx';
import { EmptyState } from './EmptyState.jsx';
import { SafetyBanner } from './SafetyBanner.jsx';

const CATEGORIES = ['Produce', 'Proteins', 'Dairy & Alternatives', 'Grains & Pantry', 'Frozen', 'Spices & Extras', 'Snacks & Custom'];

export function ShoppingListView({
  profile,
  plan,
  checkedItems,
  customItems,
  onToggleChecked,
  onClearChecked,
  onAddCustomItem,
  onRemoveCustomItem,
  onCopyList,
  onNavigate,
}) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Snacks & Custom');
  const [error, setError] = useState('');

  const generatedItems = useMemo(() => buildShoppingList(plan), [plan]);

  const allItems = useMemo(() => {
    const customs = (customItems || []).map((c) => ({ ...c, isCustom: true }));
    return [...generatedItems, ...customs];
  }, [generatedItems, customItems]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const item of allItems) {
      const cat = item.category || 'Snacks & Custom';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allItems]);

  const totalCostUsd = allItems.reduce((s, i) => s + i.priceUsd, 0);
  const checkedCostUsd = allItems
    .filter((i) => checkedItems.includes(i.id))
    .reduce((s, i) => s + i.priceUsd, 0);
  const remainingCostUsd = Math.max(0, totalCostUsd - checkedCostUsd);
  const weeklyBudgetUsd = budgetToUsdPerWeek(profile);
  const overBudget = totalCostUsd > weeklyBudgetUsd;

  const currencyMeta = getCurrencyMeta(profile.currency);
  const effectiveRate = profile.currency === 'INR' ? 35 : currencyMeta.rate;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter an item name.');
      return;
    }
    const parsedPrice = price.trim() === '' ? 0 : Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('Enter a valid price (0 or higher).');
      return;
    }
    onAddCustomItem({
      id: `custom-${Date.now()}`,
      name: name.trim(),
      qty: qty.trim() || '1',
      unit: '',
      category,
      priceUsd: parsedPrice / effectiveRate,
    });
    setName('');
    setQty('1');
    setPrice('');
    setError('');
  };

  const handleCopy = () => {
    const lines = grouped.map(([cat, items]) => {
      const rows = items.map((i) => {
        const mark = checkedItems.includes(i.id) ? '[x]' : '[ ]';
        const qText = i.unit ? `${i.qty} ${i.unit}` : i.qty;
        return `${mark} ${i.name} (${qText}) — ${formatMoney(i.priceUsd, profile.currency)}`;
      });
      return `${cat}\n${rows.join('\n')}`;
    });
    const text = `Student Fuel Shopping List\nEstimated Total: ${formatMoney(totalCostUsd, profile.currency)}\n\n${lines.join('\n\n')}`;
    onCopyList(text);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Weekly Shopping List</h1>
          <p className="page-subtitle">
            Auto-built from your 7-day plan, including portion changes, swapped ingredients, and custom items.
          </p>
        </div>
        <div className="header-actions">
          {checkedItems.length > 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClearChecked}>
              <CheckCheck size={14} aria-hidden="true" /> Uncheck all ({checkedItems.length})
            </button>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCopy} disabled={allItems.length === 0}>
            <Copy size={14} aria-hidden="true" /> Copy List
          </button>
        </div>
      </div>

      {/* Totals strip */}
      <div className="card">
        <div className="summary-metrics tabular" style={{ marginBottom: 12 }}>
          <div className="summary-metric">
            <span>Est. Total Cost*</span>
            <strong className={overBudget ? 'text-danger' : 'text-success'}>
              {formatMoney(totalCostUsd, profile.currency)}
            </strong>
          </div>
          <div className="summary-metric">
            <span>Left to Buy</span>
            <strong>{formatMoney(remainingCostUsd, profile.currency)}</strong>
          </div>
          <div className="summary-metric">
            <span>Weekly Budget</span>
            <strong>{formatMoney(weeklyBudgetUsd, profile.currency)}</strong>
          </div>
          <div className="summary-metric">
            <span>Items Checked</span>
            <strong>
              {checkedItems.filter((id) => allItems.some((i) => i.id === id)).length} / {allItems.length}
            </strong>
          </div>
        </div>
        <ProgressBar
          value={totalCostUsd}
          max={weeklyBudgetUsd}
          label={overBudget ? 'Plan estimate is slightly above your weekly budget' : 'Estimated cost fits within your weekly budget'}
          valueText={`${Math.round((totalCostUsd / Math.max(1, weeklyBudgetUsd)) * 100)}%`}
          tone={overBudget ? 'danger' : totalCostUsd > weeklyBudgetUsd * 0.85 ? 'amber' : 'success'}
        />
      </div>

      {/* Add custom item */}
      <form className="card" onSubmit={handleAdd} noValidate>
        <div className="card-header" style={{ marginBottom: 10 }}>
          <h2 className="card-title">Add Custom Item</h2>
        </div>
        <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          <div className="field">
            <label htmlFor="shop-name">Item name *</label>
            <input
              id="shop-name"
              type="text"
              className={`input ${error ? 'invalid' : ''}`}
              placeholder="e.g., Ginger, Chai patti, Coriander"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="shop-qty">Quantity</label>
            <input
              id="shop-qty"
              type="text"
              className="input"
              placeholder="e.g., 2 packs"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="shop-price">Est. price ({currencyMeta.symbol})</label>
            <input
              id="shop-price"
              type="number"
              min="0"
              step="any"
              className="input tabular"
              placeholder="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="shop-cat">Category</label>
            <select id="shop-cat" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" style={{ height: 42 }}>
              <Plus size={16} aria-hidden="true" /> Add
            </button>
          </div>
        </div>
        {error && <p className="text-danger" style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: 6 }}>{error}</p>}
      </form>

      {/* Grouped list */}
      {allItems.length === 0 ? (
        <EmptyState
          icon={ShoppingBasket}
          title="Your shopping list is empty"
          description="Generate a meal plan or add custom items above to build your grocery list."
          action={
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('meals')}>
              Go to Meal Plan
            </button>
          }
        />
      ) : (
        <div className="shopping-grid">
          {grouped.map(([cat, items]) => {
            const catSum = items.reduce((s, i) => s + i.priceUsd, 0);
            return (
              <section key={cat} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="card-header" style={{ marginBottom: 4 }}>
                  <h3 className="card-title">{cat}</h3>
                  <span className="text-muted tabular" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                    {formatMoney(catSum, profile.currency)}
                  </span>
                </div>
                {items.map((item) => {
                  const isChecked = checkedItems.includes(item.id);
                  return (
                    <div key={item.id} className={`shop-row ${isChecked ? 'checked' : ''}`}>
                      <label className="shop-left">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => onToggleChecked(item.id)}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div className="shop-name">{item.name}</div>
                          <div className="shop-qty tabular">
                            {item.unit ? `${item.qty} ${item.unit}` : item.qty}
                            {item.count > 1 ? ` · used in ${item.count} meals` : ''}
                          </div>
                        </div>
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="shop-price tabular">{formatMoney(item.priceUsd, profile.currency)}</span>
                        {item.isCustom && (
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            aria-label={`Remove ${item.name}`}
                            onClick={() => onRemoveCustomItem(item.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}

      <SafetyBanner>
        * Prices are approximate sample estimates. Check off pantry staples you already have to lower your actual spend.
      </SafetyBanner>
    </div>
  );
}
