
const axios = require('axios');
const cheerio = require('cheerio');
const logger = require('../../utils/logger');
const { sleep } = require('../../utils/sleep');

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
};

const SIZE_PATTERNS = [
  /(\d[\d,]*\+?\s*(?:to|-)\s*\d[\d,]*\+?\s*employees)/i,
  /(\d[\d,]*\+?\s*employees)/i,
  /team of (\d[\d,]*\+?)/i,
  /(\d[\d,]*\+?)\s+people/i,
  /(\d[\d,]*\+?)\s+staff/i,
];

const INDUSTRY_KEYWORDS = {
  Technology: ['software', 'saas', 'cloud computing', 'artificial intelligence', 'machine learning', 'data analytics', 'cybersecurity', 'devops'],
  Finance: ['fintech', 'banking', 'financial services', 'investment', 'payments', 'insurance', 'wealth management'],
  Healthcare: ['healthtech', 'medical', 'pharmaceutical', 'biotech', 'clinical', 'healthcare', 'telemedicine'],
  'E-commerce': ['ecommerce', 'e-commerce', 'online retail', 'marketplace', 'shopping'],
  Media: ['media', 'publishing', 'content', 'advertising', 'digital marketing', 'news'],
  Education: ['edtech', 'e-learning', 'online learning', 'training', 'education', 'university'],
  Logistics: ['logistics', 'supply chain', 'shipping', 'freight', 'transportation'],
  Manufacturing: ['manufacturing', 'industrial', 'production', 'engineering'],
};


const fetchHtml = async (domain, path = '') => {
  for (const scheme of ['https', 'http']) {
    try {
      const { data } = await axios.get(`${scheme}://${domain}${path}`, {
        headers: HEADERS,
        timeout: 15000,
        maxRedirects: 5,
      });
      return data;
    } catch {
      // try next scheme
    }
  }
  return null;
};

/** Extract structured company info from raw HTML */
const extractCompanyInfo = (html) => {
  if (!html) return {};
  const $ = cheerio.load(html);

  // Remove noise
  $('script, style, nav, header, footer, .nav, .header, .footer, .menu, .cookie-banner').remove();

  const info = {};

  // Meta description → good short description
  info.description =
    $('meta[name="description"]').attr('content') ||
    $('meta[property="og:description"]').attr('content') ||
    null;

  info.siteName =
    $('meta[property="og:site_name"]').attr('content') || null;

  // About text — try dedicated containers first
  const aboutSelectors = [
    '[class*="about-us"]', '[id*="about-us"]',
    '[class*="about"]', '[id*="about"]',
    '.company-description', '.overview', '.mission',
    '[class*="hero-description"]', '[class*="tagline"]',
  ];

  for (const sel of aboutSelectors) {
    const text = $(sel).first().text().replace(/\s+/g, ' ').trim();
    if (text.length > 60 && text.length < 800) {
      info.about = text;
      break;
    }
  }

  if (!info.about) {
    $('p').each((_, el) => {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length > 80 && text.length < 600) {
        info.about = text;
        return false;
      }
    });
  }

  // Employee count
  const bodyText = $.root().text();
  for (const pattern of SIZE_PATTERNS) {
    const match = bodyText.match(pattern);
    if (match) {
      info.size = match[0].trim();
      break;
    }
  }

  // Industry detection
  const textLower = bodyText.toLowerCase();
  for (const [industry, keywords] of Object.entries(INDUSTRY_KEYWORDS)) {
    if (keywords.some((kw) => textLower.includes(kw))) {
      info.industry = industry;
      break;
    }
  }

  return info;
};

/** Scrape leadership/team pages and return an array of contacts */
const scrapeTeamPage = async (domain) => {
  const TEAM_PATHS = [
    '/team', '/about/team', '/about-us/team', '/leadership',
    '/about/leadership', '/about-us/leadership', '/management',
    '/about', '/about-us', '/company',
  ];

  const ROLE_PATTERNS = [
    { role: 'CEO', patterns: ['chief executive officer', 'ceo', 'co-founder & ceo', 'founder & ceo'] },
    { role: 'CTO', patterns: ['chief technology officer', 'cto', 'chief technical officer'] },
    { role: 'CFO', patterns: ['chief financial officer', 'cfo'] },
    { role: 'COO', patterns: ['chief operating officer', 'coo'] },
  ];

  const contacts = [];
  const foundRoles = new Set();

  for (const path of TEAM_PATHS) {
    if (foundRoles.size >= 4) break; // All C-suite found

    try {
      await sleep(2000);
      const html = await fetchHtml(domain, path);
      if (!html) continue;

      const $ = cheerio.load(html);
      $('script, style').remove();

      const CARD_SELECTORS = [
        '.team-member', '.team-card', '[class*="team-member"]',
        '.person-card', '.leadership-card', '.executive-card',
        '.bio-card', '.bio', '[class*="bio"]',
        '.card', '[class*="person"]', '[class*="employee"]',
        '[class*="executive"]', '[class*="leadership"]',
      ];

      let found = false;

      for (const cardSel of CARD_SELECTORS) {
        const cards = $(cardSel);
        if (cards.length === 0) continue;

        cards.each((_, cardEl) => {
          const cardText = $(cardEl).text().toLowerCase();

          for (const { role, patterns } of ROLE_PATTERNS) {
            if (foundRoles.has(role)) continue;
            if (!patterns.some((p) => cardText.includes(p))) continue;

            // Extract name — try heading tags and common class names
            const nameEl = $(cardEl)
              .find('h1,h2,h3,h4,h5,[class*="name"],[class*="title"] strong, strong')
              .first();
            const name = nameEl.text().replace(/\s+/g, ' ').trim();

            // Extract role title text
            const roleEl = $(cardEl)
              .find('[class*="role"],[class*="title"],[class*="position"],p,em,span')
              .filter((_, el) => {
                const t = $(el).text().toLowerCase();
                return patterns.some((p) => t.includes(p));
              })
              .first();
            const roleTitle = roleEl.text().replace(/\s+/g, ' ').trim();

            // Look for email on the card
            const emailMatch = $(cardEl)
              .text()
              .match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
            const email = emailMatch ? emailMatch[0].toLowerCase() : null;

            if (name && name.length > 2 && name.length < 80) {
              contacts.push({
                name,
                role,
                roleTitle,
                email,
                source: `https://${domain}${path}`,
                confidenceScore: email ? 80 : 55,
              });
              foundRoles.add(role);
              found = true;
            }
          }
        });

        if (found) break;
      }

      // Fallback: scan raw text for patterns like "John Doe, CEO"
      if (!found) {
        const pageText = $.root().text().replace(/\s+/g, ' ');
        for (const { role, patterns } of ROLE_PATTERNS) {
          if (foundRoles.has(role)) continue;
          for (const p of patterns) {
            // "Name, CTO" or "Name - CTO" or "CTO Name"
            const regex = new RegExp(
              `([A-Z][a-z]+ [A-Z][a-z]+(?:\\s[A-Z][a-z]+)?)\\s*[,\\-–]\\s*${p}`,
              'i'
            );
            const m = pageText.match(regex);
            if (m) {
              contacts.push({
                name: m[1].trim(),
                role,
                roleTitle: p,
                email: null,
                source: `https://${domain}${path}`,
                confidenceScore: 45,
              });
              foundRoles.add(role);
            }
          }
        }
      }

      if (foundRoles.size >= 2) break; // Found enough — stop paginating paths
    } catch (err) {
      logger.debug(`Team scrape failed ${domain}${path}: ${err.message}`);
    }
  }

  return contacts;
};

const enrichCompanyFromWebsite = async (domain) => {
  if (!domain) return {};
  try {
    const homeHtml = await fetchHtml(domain);
    const info = extractCompanyInfo(homeHtml);

    // If homepage lacked detail, try /about
    if (!info.about || !info.industry) {
      for (const path of ['/about', '/about-us', '/company']) {
        await sleep(1500);
        const aboutHtml = await fetchHtml(domain, path);
        if (!aboutHtml) continue;
        const extra = extractCompanyInfo(aboutHtml);
        if (!info.about && extra.about) info.about = extra.about;
        if (!info.size && extra.size) info.size = extra.size;
        if (!info.industry && extra.industry) info.industry = extra.industry;
        break;
      }
    }

    return info;
  } catch (err) {
    logger.error(`Website enrich error for ${domain}: ${err.message}`);
    return {};
  }
};

module.exports = { enrichCompanyFromWebsite, scrapeTeamPage };
