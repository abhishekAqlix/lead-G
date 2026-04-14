/**
 * Company Enrichment Service
 * 1. Find official domain via DuckDuckGo search
 * 2. Scrape company website for about/industry/size
 * 3. Find leadership contacts
 */
const Company = require('../../models/Company');
const Job = require('../../models/Job');
const logger = require('../../utils/logger');
const { findCompanyDomain } = require('./domainFinder');
const { enrichCompanyFromWebsite } = require('./websiteScraper');
const contactFinder = require('../contactFinder');

const enrichCompany = async (companyName) => {
  if (!companyName?.trim()) return null;

  const normalizedName = companyName.toLowerCase().trim();

  const existing = await Company.findOne({ normalizedName });
  if (existing?.enriched && existing?.enrichedAt) {
    const ageH = (Date.now() - existing.enrichedAt.getTime()) / 3600000;
    if (ageH < 24) {
      logger.debug(`${companyName} enriched recently — cache hit`);
      return existing;
    }
  }

  let company = await Company.findOneAndUpdate(
    { normalizedName },
    { $setOnInsert: { name: companyName, normalizedName } },
    { upsert: true, new: true }
  );

  logger.info(`Enriching company: ${companyName}`);

  try {
    if (!company.domain) {
      const domain = await findCompanyDomain(companyName);
      logger.info(`Found domain for ${companyName}: ${domain}`);
      if (domain) {
        company.domain = domain;
        await company.save();
      }
    }

    if (company.domain) {
      const info = await enrichCompanyFromWebsite(company.domain);
      logger.info(`Enriched info from website for ${companyName}:`, info);

      if (info.about) company.about = info.about;
      if (info.description && !company.description) company.description = info.description;
      if (info.size) company.size = info.size;
      if (info.industry) company.industry = info.industry;
    }

    company.enriched = true;
    company.enrichedAt = new Date();
    company.enrichmentError = null;
    await company.save();

    
    if (company.domain) {
      await contactFinder.findContacts(company).catch((err) =>
        logger.error(`Contact finder failed for ${companyName}: ${err.message}`)
      );
    }

    logger.info(`Enrichment done: ${companyName}`);
    return company;
  } catch (err) {
    logger.error(`Enrichment failed for ${companyName}: ${err.message}`);
    company.enrichmentError = err.message;
    
    try {
      await company.save();
    } catch (saveErr) {
      logger.error(`Failed to persist enrichment error for ${companyName}: ${saveErr.message}`);
    }
    return company;
  }
};


const enrichPendingJobs = async (batchSize = 20) => {
  const jobs = await Job.find({ enriched: false, companyName: { $nin: ['', null] } })
    .sort({ createdAt: -1 })
    .limit(batchSize);

  logger.info(`Enriching ${jobs.length} pending jobs`);


  const cache = new Map();
  let enrichedCount = 0;

  for (const job of jobs) {
    try {
      const cacheKey = job.companyName.toLowerCase().trim();
      let company = cache.get(cacheKey);
      if (!company) {
        company = await enrichCompany(job.companyName);
        if (company) cache.set(cacheKey, company);
      }

      if (company) {
        await Job.findByIdAndUpdate(job._id, {
          companyId: company._id,
          enriched: true,
          
          enrichmentError: company.enrichmentError || null,
        });
        enrichedCount++;
      }
    } catch (err) {
      logger.error(`Failed enriching job ${job._id}: ${err.message}`);
      await Job.findByIdAndUpdate(job._id, { enrichmentError: err.message });
    }
  }

  logger.info(`Enrichment batch done: ${enrichedCount} companies processed`);
  return enrichedCount;
};

module.exports = { enrichCompany, enrichPendingJobs };
