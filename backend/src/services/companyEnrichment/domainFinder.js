/**
 * Domain Finder
 * Strategy 1: DuckDuckGo HTML search (best accuracy, but can time out due to rate limits)
 * Strategy 2: Construct slug-based candidates and verify with a HEAD request (fast fallback)
 */
const axios = require('axios');
const cheerio = require('cheerio');
const logger = require('../../utils/logger');
const { sleep } = require('../../utils/sleep');

const BLOCKED_DOMAINS = [
  'linkedin.com', 'facebook.com', 'twitter.com', 'instagram.com', 'tiktok.com',
  'youtube.com', 'wikipedia.org', 'glassdoor.com', 'indeed.com', 'monster.com',
  'ziprecruiter.com', 'crunchbase.com', 'bloomberg.com', 'forbes.com',
  'techcrunch.com', 'github.com', 'stackoverflow.com', 'weworkremotely.com',
  'remoteok.com', 'remotive.com', 'arbeitnow.com', 'yelp.com', 'bing.com',
  'google.com', 'yahoo.com', 'duckduckgo.com', 'trustpilot.com', 'zoominfo.com',
  'wellfound.com', 'angel.co', 'pitchbook.com', 'owler.com',
];

const isBlockedDomain = (hostname) =>
  BLOCKED_DOMAINS.some((b) => hostname === b || hostname.endsWith(`.${b}`));

const extractHostname = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
};

// ---------------------------------------------------------------------------
// Strategy 1: DuckDuckGo HTML search
// ---------------------------------------------------------------------------
const searchDDG = async (query) => {
  try {
    const { data } = await axios.get('https://html.duckduckgo.com/html/', {
      params: { q: query },
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
        Referer: 'https://duckduckgo.com/',
      },
      // Short timeout — DDG rate-limits bots; we'd rather fall through to the
      // slug-based fallback quickly than hang for 15 s per query.
      timeout: 7000,
    });

    const $ = cheerio.load(data);
    const urls = [];

    // DDG HTML wraps result links in redirects → extract the uddg param
    $('a.result__a').each((_, el) => {
      const href = $(el).attr('href') || '';
      const match = href.match(/uddg=([^&]+)/);
      if (match) {
        try { urls.push(decodeURIComponent(match[1])); } catch { /* skip */ }
      }
    });

    // Fallback: plain hrefs
    if (urls.length === 0) {
      $('a[href]').each((_, el) => {
        const href = $(el).attr('href') || '';
        if (href.startsWith('http') && !href.includes('duckduckgo')) urls.push(href);
      });
    }

    return urls;
  } catch (err) {
    logger.warn(`DDG search failed (falling back to slug strategy): ${err.message}`);
    return [];
  }
};

const findViaDDG = async (companyName) => {
  const queries = [
    `"${companyName}" official website`,
    `${companyName} company site`,
  ];

  for (const query of queries) {
    await sleep(1000);
    const urls = await searchDDG(query);

    for (const url of urls) {
      const hostname = extractHostname(url);
      if (hostname && !isBlockedDomain(hostname)) {
        logger.debug(`DDG domain found for "${companyName}": ${hostname}`);
        return hostname;
      }
    }
  }

  return null;
};

// ---------------------------------------------------------------------------
// Strategy 2: Slug-based construction + HEAD verification
// ---------------------------------------------------------------------------

/** Strip common legal suffixes and punctuation, return a URL-safe slug */
const toSlug = (name) =>
  name
    .toLowerCase()
    .replace(/\b(inc|llc|ltd|corp|corporation|co|group|holdings|technologies|technology|solutions|services|global|international|gmbh|ag|sa|bv|pty)\b\.?/gi, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();

/** Returns true if the domain resolves (2xx or 3xx response) */
const domainResolves = async (domain) => {
  for (const scheme of ['https', 'http']) {
    try {
      const res = await axios.head(`${scheme}://${domain}`, {
        timeout: 6000,
        maxRedirects: 5,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        validateStatus: (s) => s < 500, // accept 2xx, 3xx, and even 4xx (domain exists)
      });
      if (res.status < 500) return true;
    } catch { /* try next */ }
  }
  return false;
};

const findViaSlug = async (companyName) => {
  const slug = toSlug(companyName);
  if (!slug || slug.length < 2) return null;

  const candidates = [
    `${slug}.com`,
    `${slug}.io`,
    `${slug}.co`,
    `${slug}.net`,
    `${slug}.org`,
  ];

  for (const domain of candidates) {
    if (await domainResolves(domain)) {
      logger.debug(`Slug domain verified for "${companyName}": ${domain}`);
      return domain;
    }
  }

  return null;
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
const findCompanyDomain = async (companyName) => {
  if (!companyName || companyName.toLowerCase() === 'unknown') return null;

  // Try DDG first (most accurate when it works)
  const ddgDomain = await findViaDDG(companyName);
  if (ddgDomain) return ddgDomain;

  // Fall back to slug construction + HEAD verification
  logger.debug(`DDG found nothing for "${companyName}" — trying slug fallback`);
  const slugDomain = await findViaSlug(companyName);
  if (slugDomain) return slugDomain;

  logger.debug(`No domain found for "${companyName}"`);
  return null;
};

module.exports = { findCompanyDomain };
