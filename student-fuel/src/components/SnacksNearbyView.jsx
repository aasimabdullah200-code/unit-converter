import React, { useMemo, useState } from 'react';
import { MapPin, Clock, Search, Plus, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { getSnacksForLocation, LOCATIONS } from '../data/snacks.js';
import { convertPrice, formatMoney, getCurrencyMeta } from '../utils/nutrition.js';
import { Badge } from './Badge.jsx';
import { EmptyState } from './EmptyState.jsx';
import { SafetyBanner } from './SafetyBanner.jsx';

export function SnacksNearbyView({
  profile,
  onUpdateLocation,
  onAddSnackToList,
}) {
  const [radiusKm, setRadiusKm] = useState(2.5);
  const [maxPriceUsd, setMaxPriceUsd] = useState(2.0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [applySafetyFilter, setApplySafetyFilter] = useState(true);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('value');
  const [customArea, setCustomArea] = useState(profile.customAreaLabel || '');

  const currencyMeta = getCurrencyMeta(profile.currency);
  const allAreaSnacks = useMemo(() => getSnacksForLocation(profile.locationId), [profile.locationId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allAreaSnacks.filter((sn) => {
      if (sn.distanceKm > radiusKm) return false;
      if (sn.priceUsd > maxPriceUsd) return false;
      if (inStockOnly && sn.availability === 'out_of_stock') return false;

      if (applySafetyFilter) {
        if (profile.diet && !sn.dietTags.includes(profile.diet)) return false;
        if ((profile.allergies || []).some((a) => sn.allergens.includes(a))) return false;
        if ((profile.restrictions || []).some((r) => !sn.restrictions.includes(r))) return false;
      }

      if (q && !`${sn.name} ${sn.storeName} ${sn.whyHealthy}`.toLowerCase().includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'price') return a.priceUsd - b.priceUsd;
      if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
      if (sortBy === 'protein') return b.protein - a.protein;
      // best value = protein per dollar with slight boost for being in stock & closer
      const va = (a.protein / a.priceUsd) + (a.availability === 'in_stock' ? 2 : 0) - a.distanceKm * 0.4;
      const vb = (b.protein / b.priceUsd) + (b.availability === 'in_stock' ? 2 : 0) - b.distanceKm * 0.4;
      return vb - va;
    });

    return list;
  }, [allAreaSnacks, radiusKm, maxPriceUsd, inStockOnly, applySafetyFilter, query, sortBy, profile]);

  const availBadge = (status) => {
    if (status === 'in_stock') {
      return (
        <Badge variant="success">
          <CheckCircle2 size={11} aria-hidden="true" /> In Stock
        </Badge>
      );
    }
    if (status === 'low_stock') {
      return (
        <Badge variant="amber">
          <AlertTriangle size={11} aria-hidden="true" /> Low Stock
        </Badge>
      );
    }
    return (
      <Badge variant="danger">
        <XCircle size={11} aria-hidden="true" /> Out of Stock
      </Badge>
    );
  };

  const resetFilters = () => {
    setRadiusKm(5);
    setMaxPriceUsd(2.0);
    setInStockOnly(false);
    setQuery('');
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            Budget Snacks Nearby <Badge variant="amber">SAMPLE DATA</Badge>
          </h1>
          <p className="page-subtitle">
            Healthier, affordable grab-and-go snacks filtered for your budget, diet, and allergies.
          </p>
        </div>
      </div>

      <SafetyBanner variant="amber">
        <strong>Sample store data only:</strong> Live GPS and store inventory APIs are not connected in this MVP.
        Store names, stock levels, distances, and prices below are illustrative sample data. Always check ingredient
        labels in-store for allergies.
      </SafetyBanner>

      {/* Location & Search Area Controls */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="filter-bar">
          <div className="field">
            <label htmlFor="sn-loc">Campus / area</label>
            <select
              id="sn-loc"
              className="select"
              value={profile.locationId}
              onChange={(e) => onUpdateLocation(e.target.value, customArea)}
            >
              {LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="sn-area">Search area label</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                id="sn-area"
                type="text"
                className="input"
                placeholder="e.g., Main Library"
                value={customArea}
                onChange={(e) => setCustomArea(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onUpdateLocation(profile.locationId, customArea.trim())}
              >
                Save
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="sn-search">Search snack or store</label>
            <input
              id="sn-search"
              type="search"
              className="input"
              placeholder="e.g., yogurt, eggs, chickpeas"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="sn-sort">Sort by</label>
            <select id="sn-sort" className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="value">Best value (protein / price)</option>
              <option value="price">Lowest price</option>
              <option value="distance">Closest distance</option>
              <option value="protein">Highest protein</option>
            </select>
          </div>
        </div>

        <div className="form-grid cols-2">
          <div className="field">
            <label htmlFor="sn-radius">
              Max distance: <strong className="tabular">{radiusKm.toFixed(1)} km</strong>
            </label>
            <input
              id="sn-radius"
              type="range"
              min="0.5"
              max="5"
              step="0.5"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
            />
          </div>

          <div className="field">
            <label htmlFor="sn-price">
              Max snack price:{' '}
              <strong className="tabular">
                {currencyMeta.symbol}
                {convertPrice(maxPriceUsd, profile.currency).toFixed(profile.currency === 'INR' ? 0 : 2)}
              </strong>
            </label>
            <input
              id="sn-price"
              type="range"
              min="0.4"
              max="2.0"
              step="0.1"
              value={maxPriceUsd}
              onChange={(e) => setMaxPriceUsd(Number(e.target.value))}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
              />
              In-stock / low-stock only
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={applySafetyFilter}
                onChange={(e) => setApplySafetyFilter(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
              />
              Match my diet & exclude allergies
            </label>
          </div>

          <span className="text-muted tabular" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            Showing {filtered.length} of {allAreaSnacks.length} sample items
          </span>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No snacks match your current filters"
          description="Try increasing your distance radius, raising the max price, or unchecking the strict filter."
          action={
            <button type="button" className="btn btn-primary" onClick={resetFilters}>
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="snacks-grid">
          {filtered.map((sn) => {
            const hasAllergenWarn = (profile.allergies || []).some((a) => sn.allergens.includes(a));
            return (
              <article key={sn.id} className={`snack-card ${sn.availability === 'out_of_stock' ? 'oos' : ''}`}>
                <div className="snack-top">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minWidth: 0 }}>
                    <div className="meal-emoji" style={{ width: 42, height: 42, fontSize: '1.35rem' }} aria-hidden="true">
                      {sn.emoji}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ fontSize: '0.96rem', fontWeight: 750, lineHeight: 1.25 }}>{sn.name}</h3>
                      <p className="text-muted" style={{ fontSize: '0.78rem', marginTop: 2 }}>{sn.storeName}</p>
                    </div>
                  </div>
                  <div className="snack-price tabular">{formatMoney(sn.priceUsd, profile.currency)}</div>
                </div>

                <p className="text-muted" style={{ fontSize: '0.83rem' }}>{sn.whyHealthy}</p>

                <div className="snack-meta tabular">
                  <span><MapPin size={13} aria-hidden="true" /> {sn.distanceKm} km away</span>
                  <span><Clock size={13} aria-hidden="true" /> {sn.openUntil}</span>
                  <span>~{sn.calories} kcal</span>
                  <span>~{sn.protein}g protein</span>
                </div>

                <div className="badge-row">
                  {availBadge(sn.availability)}
                  <Badge variant="neutral">{sn.storeType}</Badge>
                  {hasAllergenWarn && <Badge variant="danger">Contains listed allergen</Badge>}
                </div>

                <div style={{ marginTop: 'auto', paddingTop: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.71rem', color: 'var(--text-soft)', fontWeight: 600 }}>Sample listing</span>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    disabled={sn.availability === 'out_of_stock'}
                    onClick={() => onAddSnackToList(sn)}
                  >
                    <Plus size={14} aria-hidden="true" /> Add to List
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
