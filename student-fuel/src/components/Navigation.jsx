import React from 'react';
import {
  Leaf,
  LayoutDashboard,
  CalendarDays,
  ShoppingBasket,
  MapPin,
  UserCog,
} from 'lucide-react';
import { formatBudgetNative, weeklyBudgetNative } from '../utils/nutrition.js';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'meals', label: 'Meal Plan', shortLabel: 'Meals', icon: CalendarDays },
  { id: 'shopping', label: 'Shopping List', shortLabel: 'List', icon: ShoppingBasket },
  { id: 'snacks', label: 'Snacks Nearby', shortLabel: 'Snacks', icon: MapPin },
  { id: 'profile', label: 'Profile & Settings', shortLabel: 'Profile', icon: UserCog },
];

export function Navigation({ activePage, onNavigate, profile, weeklyPlanCostFormatted, shoppingRemainingCount }) {
  const wkBudget = profile ? formatBudgetNative(weeklyBudgetNative(profile), profile.currency) : '—';

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="mobile-topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Leaf size={19} />
          </div>
          <div>
            Student Fuel
            <span className="brand-sub">Healthy meals on a budget</span>
          </div>
        </div>
        {profile && (
          <button
            type="button"
            className="badge badge-primary tabular"
            style={{ border: '1px solid var(--primary-border)', cursor: 'pointer', padding: '5px 10px' }}
            onClick={() => onNavigate('profile')}
            aria-label="Open profile and budget settings"
          >
            {wkBudget}/wk
          </button>
        )}
      </header>

      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand" style={{ padding: '4px 6px 8px' }}>
          <div className="brand-mark" aria-hidden="true">
            <Leaf size={20} />
          </div>
          <div>
            Student Fuel
            <span className="brand-sub">Budget Meal Planner</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-link ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={19} aria-hidden="true" />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.id === 'shopping' && shoppingRemainingCount > 0 && (
                  <span className="badge badge-amber tabular">{shoppingRemainingCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        {profile && (
          <div className="sidebar-summary">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="text-muted">Weekly budget</span>
              <strong className="tabular">{wkBudget}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="text-muted">Plan estimate</span>
              <strong className="tabular">{weeklyPlanCostFormatted}</strong>
            </div>
            <div className="divider" />
            <p className="text-muted" style={{ fontSize: '0.71rem', lineHeight: 1.35 }}>
              Estimates are approximate & stored locally. Not medical advice.
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`bottom-nav-btn ${active ? 'active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
