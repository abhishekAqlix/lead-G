import React from 'react';

const Stat = ({ label, value, accent }) => (
  <div style={{
    background: '#fff',
    borderRadius: 10,
    padding: '14px 20px',
    minWidth: 120,
    boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
    borderTop: `3px solid ${accent || '#2563eb'}`,
  }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: '#111827' }}>{value ?? '—'}</div>
    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{label}</div>
  </div>
);

export default function StatsBar({ stats }) {
  if (!stats) return null;
  return (
    <div style={{
      display: 'flex',
      gap: 12,
      flexWrap: 'wrap',
      marginBottom: 20,
    }}>
      <Stat label="Total Jobs" value={stats.total} accent="#2563eb" />
      <Stat label="Enriched" value={stats.enriched} accent="#16a34a" />
      <Stat label="Pending" value={stats.pending} accent="#f59e0b" />
      {Object.entries(stats.byKeyword || {}).map(([kw, count]) => (
        <Stat key={kw} label={kw} value={count} accent="#7c3aed" />
      ))}
      {Object.entries(stats.bySource || {}).map(([src, count]) => (
        <Stat key={src} label={src} value={count} accent="#0891b2" />
      ))}
    </div>
  );
}
