import React from 'react';
import { Info, ShieldAlert, HeartHandshake } from 'lucide-react';

export function SafetyBanner({ variant = 'neutral', children }) {
  const Icon = variant === 'danger' ? ShieldAlert : Info;
  return (
    <div className={`safety-banner ${variant === 'neutral' ? '' : variant}`} role="note">
      <Icon size={17} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function Under18Notice({ onGoBack }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: '#dbeafe',
            color: '#1e40af',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <HeartHandshake size={26} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
            Student Fuel is designed for adults 18+
          </h2>
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
            We do not generate personalized calorie or weight-change targets for users under 18.
          </p>
        </div>
      </div>

      <p style={{ fontSize: '0.92rem', lineHeight: 1.55 }}>
        During your teen years your body is still growing, and generic calorie calculators can miss what you actually need.
        For safe, personalized advice on eating well on a student budget, please talk with a{' '}
        <strong>qualified health professional</strong> such as your family doctor, a registered dietitian, or your
        school/university health center.
      </p>

      <div className="safety-banner info">
        <div>
          <strong>General, everyday tips you can focus on instead:</strong>
          <ul style={{ paddingLeft: 18, marginTop: 4 }}>
            <li>Eat regular, balanced meals with fruits, vegetables, whole grains, and protein.</li>
            <li>Drink plenty of water throughout the day.</li>
            <li>Avoid restrictive diets or skipping meals to meet a number.</li>
          </ul>
        </div>
      </div>

      {onGoBack && (
        <div>
          <button type="button" className="btn btn-secondary" onClick={onGoBack}>
            Update age / Go back
          </button>
        </div>
      )}
    </div>
  );
}
