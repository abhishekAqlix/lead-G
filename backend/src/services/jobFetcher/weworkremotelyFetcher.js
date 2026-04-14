/**
 * We Work Remotely — public RSS feeds, no auth required.
 */
const RSSParser = require('rss-parser');
const logger = require('../../utils/logger');
const { sleep } = require('../../utils/sleep');

const parser = new RSSParser({ timeout: 15000 });

const FEEDS = [
  'https://weworkremotely.com/categories/remote-programming-jobs.rss',
  'https://weworkremotely.com/categories/remote-full-stack-programming-jobs.rss',
  'https://weworkremotely.com/categories/remote-front-end-programming-jobs.rss',
];

const parseTitle = (raw = '') => {
  // Format A: "Company: Role Title"
  const colonMatch = raw.match(/^(.+?):\s+(.+)$/);
  if (colonMatch) return { company: colonMatch[1].trim(), title: colonMatch[2].trim() };
  // Format B: "Role at Company"
  const atMatch = raw.match(/^(.+?)\s+at\s+(.+)$/i);
  if (atMatch) return { company: atMatch[2].trim(), title: atMatch[1].trim() };
  return { company: '', title: raw };
};

const normalizeJob = (item) => {
  const { company, title } = parseTitle(item.title);
  return {
    title,
    companyName: company,
    location: item['wwr:region'] || item.region || 'Remote/Worldwide',
    jobUrl: item.link || item.guid || '',
    postedDate: item.pubDate ? new Date(item.pubDate) : new Date(),
    source: 'weworkremotely',
    description: (item.contentSnippet || '').substring(0, 300),
    salary: null,
  };
};

const matchesKeyword = (item, keyword) => {
  const hay = `${item.title || ''} ${item.contentSnippet || ''}`.toLowerCase();
  return hay.includes(keyword.toLowerCase());
};

const fetchJobsByKeyword = async (keyword) => {
  const all = [];
  const seen = new Set();

  for (const feedUrl of FEEDS) {
    try {
      await sleep(1500);
      logger.info(`WeWorkRemotely: fetching ${feedUrl}`);
      const feed = await parser.parseURL(feedUrl);

      const matched = (feed.items || [])
        .filter((item) => matchesKeyword(item, keyword))
        .map(normalizeJob)
        .filter((j) => {
          if (!j.jobUrl || !j.companyName || seen.has(j.jobUrl)) return false;
          seen.add(j.jobUrl);
          return true;
        });

      all.push(...matched);
      logger.info(`WeWorkRemotely: ${matched.length} matched in feed`);
    } catch (err) {
      logger.error(`WeWorkRemotely error for ${feedUrl}: ${err.message}`);
    }
  }

  return all;
};

module.exports = { fetchJobsByKeyword };
