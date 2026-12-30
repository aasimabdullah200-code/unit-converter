import React from 'react';

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state" role="status">
      {Icon && (
        <div className="empty-icon" aria-hidden="true">
          <Icon size={24} />
        </div>
      )}
      <h3 style={{ fontSize: '1.05rem', fontWeight: 750 }}>{title}</h3>
      <p className="text-muted" style={{ fontSize: '0.88rem', maxWidth: 420 }}>
        {description}
      </p>
      {action && <div style={{ marginTop: 4 }}>{action}</div>}
    </div>
  );
}
