/**
 * RemoteOK — free public JSON API, no auth required.
 * Docs: https://remoteok.com/api
 */
const axios = require('axios');
const logger = require('../../utils/logger');
const { sleep } = require('../../utils/sleep');

const BASE = 'https://remoteok.com/api';

// Map human-readable keywords to RemoteOK tags
const TAG_MAP = {
  'Oracle Apex': ['oracle', 'apex'],
  React: ['react', 'reactjs'],
};

const normalizeJob = (job) => ({
  title: (job.position || job.title || '').trim(),
  companyName: (job.company || '').trim(),
  location: job.location || 'Remote/Worldwide',
  jobUrl: job.url || `https://remoteok.com/jobs/${job.id}`,
  postedDate: job.date ? new Date(job.date) : new Date(),
  source: 'remoteok',
  description: job.description ? job.description.replace(/<[^>]+>/g, '').substring(0, 300) : '',
  salary: job.salary || null,
});

const fetchJobsByKeyword = async (keyword) => {
  const tags = TAG_MAP[keyword] || [keyword.toLowerCase().replace(/\s+/g, '-')];
  const jobs = [];
  const seen = new Set();

  for (const tag of tags) {
    try {
      await sleep(1500);
      logger.info(`RemoteOK: fetching tag="${tag}"`);

      const { data } = await axios.get(`${BASE}?tag=${encodeURIComponent(tag)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; JobAggregator/1.0)',
          Accept: 'application/json',
        },
        timeout: 15000,
      });

      if (!Array.isArray(data)) continue;

      // First element is API metadata — skip it
      const items = data.slice(1).filter((j) => j.id && j.company);
      const normalized = items.map(normalizeJob).filter((j) => {
        if (seen.has(j.jobUrl) || !j.companyName) return false;
        seen.add(j.jobUrl);
        return true;
      });

      jobs.push(...normalized);
      logger.info(`RemoteOK: ${normalized.length} jobs for tag="${tag}"`);
    } catch (err) {
      logger.error(`RemoteOK error for tag="${tag}": ${err.message}`);
    }
  }

  return jobs;
};

module.exports = { fetchJobsByKeyword };
