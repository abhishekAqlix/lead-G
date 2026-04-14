const express = require('express');
const router = express.Router();
const { fetchAllJobs } = require('../services/jobFetcher');
const { enrichPendingJobs } = require('../services/companyEnrichment');
const { enrichmentQueue } = require('../queue');
const logger = require('../utils/logger');

let isJobFetchRunning = false;
let isEnrichRunning = false;
let lastJobFetch = null;
let lastEnrich = null;

const runEnrichment = (batchSize = 50) => {
  if (isEnrichRunning) return;
  isEnrichRunning = true;
  enrichPendingJobs(batchSize)
    .then((count) => {
      lastEnrich = { companiesProcessed: count, completedAt: new Date() };
      logger.info(`Enrichment done: ${count} companies`);
    })
    .catch((err) => {
      lastEnrich = { error: err.message, completedAt: new Date() };
      logger.error(`Enrichment failed: ${err.message}`);
    })
    .finally(() => {
      isEnrichRunning = false;
    });
};

// GET /api/refresh  — status
router.get('/', (_req, res) => {
  res.json({
    isJobFetchRunning,
    isEnrichRunning,
    lastJobFetch,
    lastEnrich,
    queue: enrichmentQueue.getStats(),
  });
});

// POST /api/refresh/jobs  — trigger job fetch; enrichment starts automatically on completion
router.post('/jobs', (_req, res) => {
  if (isJobFetchRunning) {
    return res.status(409).json({ error: 'Job fetch already running' });
  }

  logger.info('Job fetch triggered via API');
  isJobFetchRunning = true;

  fetchAllJobs()
    .then((result) => {
      lastJobFetch = { ...result, completedAt: new Date() };
      logger.info('Job fetch complete', result);
      // Auto-enrich new jobs so companyId is populated without a manual trigger
      logger.info('Auto-triggering enrichment after job fetch');
      runEnrichment(50);
    })
    .catch((err) => {
      lastJobFetch = { error: err.message, completedAt: new Date() };
      logger.error(`Job fetch failed: ${err.message}`);
    })
    .finally(() => {
      isJobFetchRunning = false;
    });

  res.json({ message: 'Job fetch started', startedAt: new Date() });
});

// POST /api/refresh/enrich  — manually trigger enrichment batch
router.post('/enrich', (_req, res) => {
  if (isEnrichRunning) {
    return res.status(409).json({ error: 'Enrichment already running' });
  }

  logger.info('Enrichment triggered via API');
  runEnrichment(50);

  res.json({ message: 'Enrichment started', startedAt: new Date() });
});

module.exports = router;
