import React from 'react';

const select = {
  padding: '9px 12px',
  borderRadius: 8,
  border: '1px solid #d1d5db',
  background: '#fff',
  fontSize: 14,
  color: '#374151',
  outline: 'none',
  cursor: 'pointer',
  minWidth: 160,
};

const input = {
  ...select,
  minWidth: 200,
};

export default function SearchFilters({ filters, keywords, locations, onChange }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
      <select
        style={select}
        value={filters.keyword || ''}
        onChange={(e) => set('keyword', e.target.value)}
      >
        <option value="">All Keywords</option>
        {keywords.map((kw) => (
          <option key={kw} value={kw}>{kw}</option>
        ))}
      </select>

      <select
        style={select}
        value={filters.location || ''}
        onChange={(e) => set('location', e.target.value)}
      >
        <option value="">All Locations</option>
        {locations.map((loc) => (
          <option key={loc} value={loc}>{loc}</option>
        ))}
      </select>

      <select
        style={select}
        value={filters.source || ''}
        onChange={(e) => set('source', e.target.value)}
      >
        <option value="">All Sources</option>
        {['remoteok', 'remotive', 'weworkremotely', 'arbeitnow', 'indeed', 'seed'].map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      <select
        style={select}
        value={filters.enriched ?? ''}
        onChange={(e) => set('enriched', e.target.value)}
      >
        <option value="">All Status</option>
        <option value="true">Enriched</option>
        <option value="false">Pending</option>
      </select>

      {(filters.keyword || filters.location || filters.source || filters.enriched) && (
        <button
          onClick={() => onChange({ keyword: '', location: '', source: '', enriched: '', page: 1 })}
          style={{
            padding: '9px 14px',
            borderRadius: 8,
            border: '1px solid #e5e7eb',
            background: '#fff',
            cursor: 'pointer',
            fontSize: 13,
            color: '#6b7280',
          }}
        >
          Clear
        </button>
      )}
    </div>
  );
}
