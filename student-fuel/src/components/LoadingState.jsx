import React from 'react';

export function LoadingState({ message = 'Personalizing your plan...', count = 4 }) {
  return (
    <div aria-busy="true" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p className="text-muted" style={{ fontSize: '0.88rem', fontWeight: 600 }}>
        {message}
      </p>
      <div className="skeleton-grid">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="skeleton-card" />
        ))}
      </div>
    </div>
  );
}
