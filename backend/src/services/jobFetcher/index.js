/**
 * Job Fetcher Service — orchestrates all job sources.
 * Sources:
 *  - RemoteOK (JSON API)
 *  - Remotive (JSON API)
 *  - WeWorkRemotely (RSS)
 *  - Arbeitnow (JSON API, strong EU/Germany coverage)
 *  - Indeed (Playwright scraper, per-location)
 */
const Job = require('../../models/Job');
const logger = require('../../utils/logger');
const { sleep } = require('../../utils/sleep');

const remoteOkFetcher = require('./remoteOkFetcher');
const remotiVeFetcher = require('./remotiVeFetcher');
const weworkremotelyFetcher = require('./weworkremotelyFetcher');
const arbeitnowFetcher = require('./arbeitnowFetcher');
const indeedScraper = require('./indeedScraper');

const KEYWORDS = ['Oracle Apex', 'React'];
const LOCATIONS = ['USA', 'Germany', 'India'];

/** Upsert jobs — skip duplicates by jobUrl */
const saveJobs = async (jobs, keyword) => {
  let saved = 0;
  let dupes = 0;

  for (const job of jobs) {
    if (!job.jobUrl || !job.companyName) continue;
    try {
      const result = await Job.updateOne(
        { jobUrl: job.jobUrl },
        { $setOnInsert: { ...job, keyword } },
        { upsert: true }
      );
      if (result.upsertedCount > 0) saved++;
      else dupes++;
    } catch (err) {
      if (err.code === 11000) dupes++;
      else logger.error(`saveJobs error: ${err.message}`, { jobUrl: job.jobUrl });
    }
  }

  logger.info(`Saved ${saved} new jobs, ${dupes} duplicates skipped`);
  return saved;
};

const runSource = async (label, fn, keyword) => {
  try {
    const jobs = await fn(keyword);
    return saveJobs(jobs.map((j) => ({ ...j, keyword })), keyword);
  } catch (err) {
    logger.error(`${label} failed for keyword="${keyword}": ${err.message}`);
    return 0;
  }
};

const fetchAllJobs = async () => {
  logger.info('=== Job fetching started ===');
  const bySource = {};

  for (const keyword of KEYWORDS) {
    logger.info(`--- Keyword: ${keyword} ---`);

    // Remote-first sources (worldwide, no location filter)
    const remoteokCount = await runSource('RemoteOK', remoteOkFetcher.fetchJobsByKeyword, keyword);
    bySource.remoteok = (bySource.remoteok || 0) + remoteokCount;
    await sleep(2000);

    const remotiveCount = await runSource('Remotive', remotiVeFetcher.fetchJobsByKeyword, keyword);
    bySource.remotive = (bySource.remotive || 0) + remotiveCount;
    await sleep(2000);

    const wwrCount = await runSource('WeWorkRemotely', weworkremotelyFetcher.fetchJobsByKeyword, keyword);
    bySource.weworkremotely = (bySource.weworkremotely || 0) + wwrCount;
    await sleep(2000);

    // Arbeitnow — EU/Germany focused
    const arbeitnowCount = await runSource('Arbeitnow', arbeitnowFetcher.fetchJobsByKeyword, keyword);
    bySource.arbeitnow = (bySource.arbeitnow || 0) + arbeitnowCount;
    await sleep(2000);

    // Indeed — per location (heavier scraping, more delay)
    for (const location of LOCATIONS) {
      try {
        logger.info(`Indeed: keyword="${keyword}" location="${location}"`);
        const jobs = await indeedScraper.fetchJobsByKeyword(keyword, location);
        const withLocation = jobs.map((j) => ({ ...j, keyword, location }));
        const count = await saveJobs(withLocation, keyword);
        bySource.indeed = (bySource.indeed || 0) + count;
      } catch (err) {
        logger.error(`Indeed failed "${keyword}"/"${location}": ${err.message}`);
      }
      await sleep(5000);
    }
  }

  const total = Object.values(bySource).reduce((a, b) => a + b, 0);
  const result = { total, bySource };
  logger.info('=== Job fetching complete ===', result);
  return result;
};

module.exports = { fetchAllJobs, KEYWORDS, LOCATIONS };
