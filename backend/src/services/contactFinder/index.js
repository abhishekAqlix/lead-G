/**
 * Contact Finder Service
 * 1. Scrapes company website team/leadership pages
 * 2. Generates probable emails from found names
 * 3. For unfound roles, stores a speculative placeholder with low confidence
 */
const Contact = require('../../models/Contact');
const logger = require('../../utils/logger');
const { generateEmails, splitName } = require('./emailGenerator');
const { scrapeTeamPage } = require('../companyEnrichment/websiteScraper');
const { sleep } = require('../../utils/sleep');

const TARGET_ROLES = ['CEO', 'CTO', 'CFO', 'COO'];

const upsertContact = async (data) => {
  return Contact.findOneAndUpdate(
    { companyId: data.companyId, role: data.role },
    data,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

const findContacts = async (company) => {
  if (!company?._id || !company?.domain) return [];

  logger.info(`Contact finder: ${company.name} (${company.domain})`);

  // Skip if all roles already found with decent confidence
  const existing = await Contact.find({ companyId: company._id });
  const highConf = existing.filter((c) => c.confidenceScore >= 50);
  if (highConf.length >= TARGET_ROLES.length) {
    logger.debug(`All contacts already found for ${company.name}`);
    return existing;
  }

  const saved = [];
  const foundRoles = new Set(existing.map((c) => c.role));

  try {
    // Step 1: Scrape team/leadership pages
    await sleep(2000);
    const scraped = await scrapeTeamPage(company.domain);

    for (const sc of scraped) {
      if (!TARGET_ROLES.includes(sc.role)) continue;

      const { firstName, lastName } = splitName(sc.name || '');
      let email = sc.email;
      let emailFormat = 'scraped';
      let confidence = sc.confidenceScore || 55;

      // Generate email if not scraped
      if (!email && sc.name) {
        const generated = generateEmails(sc.name, company.domain);
        if (generated.length > 0) {
          email = generated[0].email;
          emailFormat = generated[0].format;
          confidence = generated[0].confidence;
        }
      }

      const contact = await upsertContact({
        companyId: company._id,
        name: sc.name,
        firstName,
        lastName,
        role: sc.role,
        email,
        emailFormat,
        confidenceScore: confidence,
        source: sc.source,
      });

      saved.push(contact);
      foundRoles.add(sc.role);
    }

    // Step 2: Placeholder for roles still not found
    for (const role of TARGET_ROLES) {
      if (foundRoles.has(role)) continue;

      // Use role alias as a generic email (e.g. cto@domain) — low confidence
      const roleEmail = `${role.toLowerCase()}@${company.domain}`;

      const contact = await upsertContact({
        companyId: company._id,
        name: null,
        firstName: null,
        lastName: null,
        role,
        email: roleEmail,
        emailFormat: 'role@domain',
        confidenceScore: 15, // Very speculative
        source: 'generated-placeholder',
      });

      saved.push(contact);
    }

    logger.info(`Contacts saved for ${company.name}: ${saved.length}`);
    return saved;
  } catch (err) {
    logger.error(`Contact finder error for ${company.name}: ${err.message}`);
    return [];
  }
};

const findContactsForCompany = async (companyId) => {
  return Contact.find({ companyId }).sort({ confidenceScore: -1 });
};

module.exports = { findContacts, findContactsForCompany };
