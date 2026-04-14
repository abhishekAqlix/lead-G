import React from 'react';

const ROLE_COLORS = {
  CEO: { bg: '#fef3c7', text: '#92400e', border: '#fbbf24' },
  CTO: { bg: '#dbeafe', text: '#1e40af', border: '#60a5fa' },
  CFO: { bg: '#d1fae5', text: '#065f46', border: '#34d399' },
  COO: { bg: '#fce7f3', text: '#9d174d', border: '#f9a8d4' },
};

const RoleBadge = ({ role }) => {
  const c = ROLE_COLORS[role] || { bg: '#f3f4f6', text: '#374151', border: '#d1d5db' };
  return (
    <span style={{
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: 11,
      fontWeight: 700,
      background: c.bg,
      color: c.text,
      border: `1px solid ${c.border}`,
    }}>
      {role}
    </span>
  );
};

const ConfidenceDot = ({ score }) => {
  const color = score >= 70 ? '#16a34a' : score >= 40 ? '#f59e0b' : '#ef4444';
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
      {score}% confidence
    </span>
  );
};

export default function ContactModal({ job, onClose }) {
  const company = job.companyId || {};
  const contacts = job.contacts || [];

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000, padding: 20,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{
        background: '#fff', borderRadius: 14, width: '100%', maxWidth: 620,
        maxHeight: '85vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid #e5e7eb',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          background: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)',
          color: '#fff',
        }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{job.title}</h2>
            <div style={{ fontSize: 14, opacity: 0.85 }}>
              {company.name || job.companyName}
              {company.domain && (
                <a
                  href={`https://${company.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#93c5fd', marginLeft: 8, fontSize: 12 }}
                >
                  {company.domain} ↗
                </a>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff',
              borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 18,
            }}
          >
            ×
          </button>
        </div>

        {/* Company info */}
        {(company.industry || company.size || company.about) && (
          <div style={{ padding: '14px 24px', background: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: company.about ? 8 : 0 }}>
              {company.industry && (
                <span style={{ fontSize: 13, color: '#374151' }}>
                  <strong>Industry:</strong> {company.industry}
                </span>
              )}
              {company.size && (
                <span style={{ fontSize: 13, color: '#374151' }}>
                  <strong>Size:</strong> {company.size}
                </span>
              )}
              <span style={{ fontSize: 13, color: '#374151' }}>
                <strong>Location:</strong> {job.location}
              </span>
            </div>
            {company.about && (
              <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.5 }}>
                {company.about.substring(0, 200)}{company.about.length > 200 ? '…' : ''}
              </p>
            )}
          </div>
        )}

        {/* Contacts */}
        <div style={{ overflowY: 'auto', padding: '16px 24px', flex: 1 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: '#374151', marginBottom: 12 }}>
            Leadership Contacts ({contacts.length})
          </h3>

          {contacts.length === 0 ? (
            <div style={{
              padding: '24px', textAlign: 'center', background: '#f9fafb',
              borderRadius: 8, color: '#9ca3af', fontSize: 14,
            }}>
              No contacts found yet. Click "Enrich Data" to search for leadership contacts.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {contacts.map((c) => (
                <div key={c._id} style={{
                  padding: '12px 16px', borderRadius: 8,
                  border: '1px solid #e5e7eb', background: '#fafafa',
                  display: 'grid', gridTemplateColumns: '1fr auto',
                  gap: 8, alignItems: 'center',
                }}>
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                      <RoleBadge role={c.role} />
                      {c.name ? (
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</span>
                      ) : (
                        <span style={{ fontSize: 13, color: '#9ca3af', fontStyle: 'italic' }}>Name not found</span>
                      )}
                    </div>
                    {c.email && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <a
                          href={`mailto:${c.email}`}
                          style={{ fontSize: 13, color: '#2563eb', textDecoration: 'none' }}
                        >
                          {c.email}
                        </a>
                        <button
                          onClick={() => navigator.clipboard.writeText(c.email)}
                          title="Copy email"
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            fontSize: 12, color: '#9ca3af', padding: '0 4px',
                          }}
                        >
                          ⎘
                        </button>
                      </div>
                    )}
                    {c.emailFormat && (
                      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                        Pattern: {c.emailFormat}
                        {c.source && c.source !== 'generated-placeholder' && (
                          <span> · Source: {c.source.replace(/^https?:\/\//, '').substring(0, 40)}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <ConfidenceDot score={c.confidenceScore} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '12px 24px', borderTop: '1px solid #e5e7eb',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: '#f9fafb',
        }}>
          <a
            href={job.jobUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: '8px 16px', borderRadius: 8, background: '#2563eb',
              color: '#fff', textDecoration: 'none', fontSize: 13, fontWeight: 600,
            }}
          >
            View Job Posting ↗
          </a>
          <span style={{ fontSize: 12, color: '#9ca3af' }}>
            Source: {job.source} · {job.postedDate ? new Date(job.postedDate).toLocaleDateString() : 'N/A'}
          </span>
        </div>
      </div>
    </div>
  );
}
