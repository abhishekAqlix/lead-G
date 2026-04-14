import React, { useState, useEffect, useCallback } from 'react';
import { jobsApi, refreshApi } from './services/api';
import SearchFilters from './components/SearchFilters';
import JobTable from './components/JobTable';
import Pagination from './components/Pagination';
import StatsBar from './components/StatsBar';
import ContactModal from './components/ContactModal';

const KEYWORDS = ['Oracle Apex', 'React'];
const LOCATIONS = ['USA', 'Germany', 'India'];

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, pages: 0 });
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({ keyword: '', location: '', source: '', enriched: '', page: 1 });
  const [loading, setLoading] = useState(false);
  const [fetchingJobs, setFetchingJobs] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await jobsApi.getJobs({
        keyword: filters.keyword || undefined,
        location: filters.location || undefined,
        source: filters.source || undefined,
        enriched: filters.enriched || undefined,
        page: filters.page,
        limit: 20,
      });
      setJobs(res.jobs || []);
      setPagination(res.pagination || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchStats = useCallback(async () => {
    try {
      setStats(await jobsApi.getStats());
    } catch {}
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    fetchStats();
    const id = setInterval(fetchStats, 30000);
    return () => clearInterval(id);
  }, [fetchStats]);

  const handleFetchJobs = async () => {
    if (fetchingJobs) return;
    setFetchingJobs(true);
    try {
      await refreshApi.fetchJobs();
      showToast('Job fetching started — results will appear in 1-3 minutes.', 'info');
      setTimeout(() => { fetchJobs(); fetchStats(); }, 8000);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setFetchingJobs(false);
    }
  };

  const handleEnrich = async () => {
    if (enriching) return;
    setEnriching(true);
    try {
      await refreshApi.enrichPending();
      showToast('Enrichment started — company & contact data updating…', 'info');
      setTimeout(() => { fetchJobs(); fetchStats(); }, 12000);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setEnriching(false);
    }
  };

  const handleFilterChange = (f) => setFilters({ ...f, page: 1 });
  const handlePageChange = (page) => setFilters((prev) => ({ ...prev, page }));

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9' }}>

      {/* Header */}
      <header style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e40af 100%)',
        color: '#fff', padding: '0',
        boxShadow: '0 2px 12px rgba(0,0,0,0.2)',
      }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.5px' }}>
              🔍 Job Enrichment Dashboard
            </h1>
            <p style={{ fontSize: 13, opacity: 0.7, marginTop: 2 }}>
              Fetch jobs · Enrich company data · Find leadership contacts
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={handleFetchJobs}
              disabled={fetchingJobs}
              style={{
                padding: '9px 18px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.25)',
                background: 'rgba(255,255,255,0.12)', color: '#fff', cursor: fetchingJobs ? 'not-allowed' : 'pointer',
                fontSize: 13, fontWeight: 600, opacity: fetchingJobs ? 0.7 : 1,
              }}
            >
              {fetchingJobs ? '⏳ Fetching…' : '🔄 Fetch Jobs'}
            </button>
            <button
              onClick={handleEnrich}
              disabled={enriching}
              style={{
                padding: '9px 18px', borderRadius: 8, border: 'none',
                background: enriching ? '#60a5fa' : '#2563eb', color: '#fff',
                cursor: enriching ? 'not-allowed' : 'pointer',
                fontSize: 13, fontWeight: 600,
              }}
            >
              {enriching ? '⏳ Enriching…' : '✨ Enrich Data'}
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 16, right: 16, zIndex: 2000,
          padding: '12px 20px', borderRadius: 10, maxWidth: 380,
          background: toast.type === 'error' ? '#fee2e2' : '#e0f2fe',
          color: toast.type === 'error' ? '#991b1b' : '#0369a1',
          border: `1px solid ${toast.type === 'error' ? '#fca5a5' : '#7dd3fc'}`,
          boxShadow: '0 4px 20px rgba(0,0,0,0.12)', fontSize: 13,
          display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center',
        }}>
          <span>{toast.msg}</span>
          <button onClick={() => setToast(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, opacity: 0.6 }}>×</button>
        </div>
      )}

      <main style={{ maxWidth: 1400, margin: '0 auto', padding: '24px' }}>
        <StatsBar stats={stats} />

        {error && (
          <div style={{
            background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8,
            padding: '12px 16px', marginBottom: 16, color: '#991b1b', fontSize: 13,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <span>⚠ {error}</span>
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 }}>×</button>
          </div>
        )}

        {/* Filters */}
        <div style={{
          background: '#fff', borderRadius: 10, padding: '14px 18px',
          marginBottom: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12,
        }}>
          <SearchFilters
            filters={filters}
            keywords={KEYWORDS}
            locations={LOCATIONS}
            onChange={handleFilterChange}
          />
          <div style={{ fontSize: 12, color: '#9ca3af' }}>
            {loading ? 'Loading…' : `${pagination.total || 0} results`}
          </div>
        </div>

        {/* Table */}
        <div style={{
          background: '#fff', borderRadius: 12,
          boxShadow: '0 1px 4px rgba(0,0,0,0.08)', overflow: 'hidden',
        }}>
          <div style={{
            padding: '14px 20px', borderBottom: '1px solid #e5e7eb',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>
              Job Listings
              {pagination.total > 0 && (
                <span style={{ fontSize: 12, fontWeight: 400, color: '#6b7280', marginLeft: 8 }}>
                  Page {pagination.page} of {pagination.pages}
                </span>
              )}
            </h2>
          </div>

          <JobTable
            jobs={jobs}
            loading={loading}
            onViewContacts={setSelectedJob}
          />

          <Pagination
            current={pagination.page || 1}
            total={pagination.pages || 0}
            onChange={handlePageChange}
          />
        </div>
      </main>

      {selectedJob && (
        <ContactModal job={selectedJob} onClose={() => setSelectedJob(null)} />
      )}
    </div>
  );
}
