import React from 'react';

const SOURCE_COLORS = {
  remoteok:       '#059669',
  remotive:       '#7c3aed',
  weworkremotely: '#0891b2',
  arbeitnow:      '#dc2626',
  indeed:         '#2563eb',
  seed:           '#6b7280',
};

const SourceBadge = ({ source }) => (
  <span style={{
    padding: '2px 7px', borderRadius: 4, fontSize: 11, fontWeight: 600,
    color: '#fff',
    background: SOURCE_COLORS[source] || '#6b7280',
  }}>
    {source}
  </span>
);

const EnrichedBadge = ({ enriched }) => (
  <span style={{
    padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600,
    background: enriched ? '#dcfce7' : '#fef3c7',
    color: enriched ? '#166534' : '#92400e',
  }}>
    {enriched ? '✓ Enriched' : '⏳ Pending'}
  </span>
);

const ContactCount = ({ contacts }) => {
  const named = (contacts || []).filter((c) => c.name).length;
  const total = (contacts || []).length;
  if (total === 0) return <span style={{ color: '#9ca3af', fontSize: 12 }}>None</span>;
  return (
    <span style={{ fontSize: 12, color: named > 0 ? '#2563eb' : '#f59e0b' }}>
      {named}/{total} contacts
    </span>
  );
};

const Skeleton = () => (
  <tr>
    {[...Array(7)].map((_, i) => (
      <td key={i} style={{ padding: '14px 16px' }}>
        <div style={{
          height: 14, borderRadius: 4,
          background: 'linear-gradient(90deg, #e5e7eb 25%, #f3f4f6 50%, #e5e7eb 75%)',
          backgroundSize: '200% 100%',
          animation: 'shimmer 1.2s infinite',
          width: `${50 + Math.random() * 40}%`,
        }} />
      </td>
    ))}
  </tr>
);

export default function JobTable({ jobs, loading, onViewContacts }) {
  const thStyle = {
    padding: '12px 16px', textAlign: 'left', fontSize: 12,
    fontWeight: 600, color: '#6b7280', textTransform: 'uppercase',
    letterSpacing: '0.05em', borderBottom: '2px solid #e5e7eb',
    background: '#f9fafb', whiteSpace: 'nowrap',
  };

  const tdStyle = {
    padding: '13px 16px', fontSize: 13, color: '#374151',
    borderBottom: '1px solid #f1f5f9', verticalAlign: 'middle',
  };

  return (
    <>
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .job-row:hover { background: #f8fafc; }
        .job-row:hover .view-btn { opacity: 1; }
        .view-btn { opacity: 0; transition: opacity 0.15s; }
      `}</style>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={thStyle}>Job Title</th>
              <th style={thStyle}>Company</th>
              <th style={thStyle}>Location</th>
              <th style={thStyle}>Source</th>
              <th style={thStyle}>Posted</th>
              <th style={thStyle}>Contacts</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: 'center' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && jobs.length === 0 &&
              [...Array(8)].map((_, i) => <Skeleton key={i} />)
            }

            {!loading && jobs.length === 0 && (
              <tr>
                <td colSpan={8} style={{ padding: '48px 16px', textAlign: 'center', color: '#9ca3af' }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                  <div>No jobs found. Click "Fetch Jobs" to pull the latest postings.</div>
                </td>
              </tr>
            )}

            {jobs.map((job) => (
              <tr key={job._id} className="job-row" style={{ cursor: 'default' }}>
                <td style={{ ...tdStyle, maxWidth: 240 }}>
                  <a
                    href={job.jobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: '#111827', fontWeight: 600, textDecoration: 'none',
                      display: 'block', overflow: 'hidden', textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={job.title}
                  >
                    {job.title}
                  </a>
                  {job.salary && (
                    <div style={{ fontSize: 11, color: '#16a34a', marginTop: 2 }}>
                      {job.salary}
                    </div>
                  )}
                </td>

                <td style={{ ...tdStyle, maxWidth: 160 }}>
                  <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {job.companyId?.name || job.companyName}
                  </div>
                  {job.companyId?.domain && (
                    <a
                      href={`https://${job.companyId.domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: 11, color: '#6b7280', textDecoration: 'none' }}
                    >
                      {job.companyId.domain}
                    </a>
                  )}
                  {job.companyId?.industry && (
                    <div style={{ fontSize: 11, color: '#9ca3af' }}>{job.companyId.industry}</div>
                  )}
                </td>

                <td style={tdStyle}>
                  <span style={{ fontSize: 13 }}>{job.location || '—'}</span>
                </td>

                <td style={tdStyle}>
                  <SourceBadge source={job.source} />
                </td>

                <td style={tdStyle}>
                  {job.postedDate
                    ? new Date(job.postedDate).toLocaleDateString('en-GB', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })
                    : '—'}
                </td>

                <td style={tdStyle}>
                  <ContactCount contacts={job.contacts} />
                </td>

                <td style={tdStyle}>
                  <EnrichedBadge enriched={job.enriched} />
                </td>

                <td style={{ ...tdStyle, textAlign: 'center' }}>
                  <button
                    className="view-btn"
                    onClick={() => onViewContacts(job)}
                    style={{
                      padding: '5px 12px', borderRadius: 6,
                      border: '1px solid #2563eb', background: '#eff6ff',
                      color: '#2563eb', cursor: 'pointer', fontSize: 12,
                      fontWeight: 600, whiteSpace: 'nowrap',
                    }}
                  >
                    View Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
