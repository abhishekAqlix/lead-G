/**
 * Arbeitnow — free public JSON API, no auth required.
 * Strong coverage for Germany & Europe.
 * Docs: https://www.arbeitnow.com/api
 */
const axios = require('axios');
const logger = require('../../utils/logger');
const { sleep } = require('../../utils/sleep');

const BASE = 'https://www.arbeitnow.com/api/job-board-api';
const MAX_PAGES = 3;

const normalizeJob = (job) => ({
  title: (job.title || '').trim(),
  companyName: (job.company_name || '').trim(),
  location: job.location || 'Germany/Europe',
  jobUrl: job.url || '',
  postedDate: job.created_at ? new Date(job.created_at * 1000) : new Date(),
  source: 'arbeitnow',
  description: (job.description || '').replace(/<[^>]+>/g, '').substring(0, 300),
  salary: null,
});

const matchesKeyword = (job, keyword) => {
  const hay = `${job.title || ''} ${job.description || ''}`.toLowerCase();
  return hay.includes(keyword.toLowerCase());
};

const fetchJobsByKeyword = async (keyword) => {
  const all = [];
  const seen = new Set();

  for (let page = 1; page <= MAX_PAGES; page++) {
    try {
      await sleep(1200);
      logger.info(`Arbeitnow: page ${page} for keyword="${keyword}"`);

      const { data } = await axios.get(BASE, {
        params: { page },
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JobAggregator/1.0)' },
        timeout: 15000,
      });

      const items = data.data || [];
      if (items.length === 0) break;

      const matched = items
        .filter((j) => matchesKeyword(j, keyword))
        .map(normalizeJob)
        .filter((j) => {
          if (!j.jobUrl || !j.companyName || seen.has(j.jobUrl)) return false;
          seen.add(j.jobUrl);
          return true;
        });

      all.push(...matched);
    } catch (err) {
      logger.error(`Arbeitnow error page ${page}: ${err.message}`);
      break;
    }
  }

  logger.info(`Arbeitnow: ${all.length} jobs for keyword="${keyword}"`);
  return all;
};

module.exports = { fetchJobsByKeyword };
