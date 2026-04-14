/**
 * Indeed scraper — uses Playwright (headless Chromium).
 * NOTE: Indeed may serve CAPTCHAs. This implementation detects them
 * and returns an empty array gracefully. Results vary by IP/region.
 * Run `npx playwright install chromium` once after npm install.
 */
const { chromium } = require('playwright');
const logger = require('../../utils/logger');
const { randomDelay } = require('../../utils/sleep');

const LOCATION_STRINGS = {
  USA: 'United States',
  Germany: 'Deutschland',
  India: 'India',
};

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
];

const pickUA = () => USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

const scrapeIndeed = async (keyword, location) => {
  const locationStr = LOCATION_STRINGS[location] || location;
  const jobs = [];
  let browser;

  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const context = await browser.newContext({
      userAgent: pickUA(),
      viewport: { width: 1366, height: 768 },
      locale: 'en-US',
      extraHTTPHeaders: {
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    const page = await context.newPage();

    // Skip images & fonts for speed
    await page.route('**/*.{png,jpg,jpeg,gif,svg,ico,woff,woff2,ttf,eot}', (r) =>
      r.abort()
    );

    const url = `https://www.indeed.com/jobs?q=${encodeURIComponent(keyword)}&l=${encodeURIComponent(locationStr)}&fromage=30&sort=date`;
    logger.info(`Indeed: scraping ${url}`);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await randomDelay(2000, 4000);

    // Bail if CAPTCHA present
    const captcha = await page.$('[data-testid="captcha"], .g-recaptcha, #captcha-form');
    if (captcha) {
      logger.warn('Indeed: CAPTCHA detected — skipping this session');
      return [];
    }

    // Try multiple card selectors (Indeed changes its DOM frequently)
    const cardSelectors = [
      '[data-testid="slider_container"]',
      '.job_seen_beacon',
      '.tapItem',
      '.result',
    ];

    let cards = [];
    for (const sel of cardSelectors) {
      cards = await page.$$(sel);
      if (cards.length > 0) break;
    }

    if (cards.length === 0) {
      logger.warn('Indeed: no job cards found — DOM structure may have changed');
      return [];
    }

    for (const card of cards.slice(0, 25)) {
      try {
        const title = await card
          .$eval(
            '[data-testid="jobTitle"] span, h2.jobTitle span, .jcs-JobTitle span',
            (el) => el.textContent.trim()
          )
          .catch(() => '');

        const company = await card
          .$eval(
            '[data-testid="company-name"], .companyName, [data-testid="inlineHeader-companyName"] span',
            (el) => el.textContent.trim()
          )
          .catch(() => '');

        const loc = await card
          .$eval(
            '[data-testid="text-location"], .companyLocation',
            (el) => el.textContent.trim()
          )
          .catch(() => locationStr);

        const salary = await card
          .$eval(
            '[data-testid="attribute_snippet_testid"], .salary-snippet-container',
            (el) => el.textContent.trim()
          )
          .catch(() => null);

        const anchor = await card.$(
          'a[data-testid="job-title-link"], h2.jobTitle a, .jcs-JobTitle'
        );
        let jobUrl = '';
        if (anchor) {
          const href = await anchor.getAttribute('href');
          if (href)
            jobUrl = href.startsWith('http')
              ? href
              : `https://www.indeed.com${href}`;
        }

        if (title && company && jobUrl) {
          jobs.push({
            title,
            companyName: company,
            location: loc,
            jobUrl,
            postedDate: new Date(),
            source: 'indeed',
            description: '',
            salary,
          });
        }
      } catch {
        // Skip malformed card
      }
    }

    logger.info(`Indeed: ${jobs.length} jobs for "${keyword}" in ${location}`);
    return jobs;
  } catch (err) {
    logger.error(`Indeed scraper error: ${err.message}`);
    return [];
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
};

const fetchJobsByKeyword = async (keyword, location = 'USA') => {
  const delay = parseInt(process.env.INDEED_DELAY_MS) || 5000;
  await new Promise((r) => setTimeout(r, delay));
  return scrapeIndeed(keyword, location);
};

module.exports = { fetchJobsByKeyword };
