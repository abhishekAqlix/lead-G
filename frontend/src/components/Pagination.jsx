import React from 'react';

const btn = (active) => ({
  padding: '6px 12px',
  borderRadius: 6,
  border: `1px solid ${active ? '#2563eb' : '#e5e7eb'}`,
  background: active ? '#2563eb' : '#fff',
  color: active ? '#fff' : '#374151',
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: active ? 600 : 400,
  minWidth: 36,
});

export default function Pagination({ current, total, onChange }) {
  if (total <= 1) return null;

  // Build page numbers: show max 7 slots with ellipses
  const pages = [];
  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i);
  } else {
    pages.push(1);
    if (current > 3) pages.push('…');
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
      pages.push(i);
    }
    if (current < total - 2) pages.push('…');
    pages.push(total);
  }

  return (
    <div style={{
      display: 'flex',
      gap: 6,
      justifyContent: 'center',
      padding: '16px',
      borderTop: '1px solid #e5e7eb',
    }}>
      <button
        style={btn(false)}
        disabled={current === 1}
        onClick={() => onChange(current - 1)}
      >
        ‹
      </button>

      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`ellipsis-${i}`} style={{ padding: '6px 4px', color: '#9ca3af' }}>…</span>
        ) : (
          <button
            key={p}
            style={btn(p === current)}
            onClick={() => p !== current && onChange(p)}
          >
            {p}
          </button>
        )
      )}

      <button
        style={btn(false)}
        disabled={current === total}
        onClick={() => onChange(current + 1)}
      >
        ›
      </button>
    </div>
  );
}
