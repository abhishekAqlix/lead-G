/**
 * Remotive — free public JSON API.
 * Docs: https://remotive.com/api/remote-jobs
 */
const axios = require('axios');
const logger = require('../../utils/logger');
const { sleep } = require('../../utils/sleep');

const BASE = 'https://remotive.com/api/remote-jobs';

const normalizeJob = (job) => ({
  title: (job.title || '').trim(),
  companyName: (job.company_name || '').trim(),
  location: job.candidate_required_location || 'Worldwide',
  jobUrl: job.url || '',
  postedDate: job.publication_date ? new Date(job.publication_date) : new Date(),
  source: 'remotive',
  description: job.description
    ? job.description.replace(/<[^>]+>/g, '').substring(0, 300)
    : '',
  salary: job.salary || null,
});

const fetchJobsByKeyword = async (keyword) => {
  try {
    await sleep(1000);
    logger.info(`Remotive: fetching keyword="${keyword}"`);

    const { data } = await axios.get(BASE, {
      params: { category: 'software-dev', search: keyword, limit: 50 },
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; JobAggregator/1.0)',
        Accept: 'application/json',
      },
      timeout: 15000,
    });

    const jobs = (data.jobs || [])
      .map(normalizeJob)
      .filter((j) => j.jobUrl && j.companyName);

    logger.info(`Remotive: ${jobs.length} jobs for keyword="${keyword}"`);
    return jobs;
  } catch (err) {
    logger.error(`Remotive error: ${err.message}`);
    return [];
  }
};

module.exports = { fetchJobsByKeyword };
