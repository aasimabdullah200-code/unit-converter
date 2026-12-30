import React from 'react';

export function ProgressBar({ value = 0, max = 100, label, valueText, tone = 'primary' }) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.max(0, Math.min(100, (value / safeMax) * 100));
  const fillClass = tone === 'primary' ? '' : tone;

  return (
    <div className="progress-wrap">
      {(label || valueText) && (
        <div className="progress-label-row">
          <span>{label}</span>
          <span className="tabular">{valueText}</span>
        </div>
      )}
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
      >
        <div className={`progress-fill ${fillClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
