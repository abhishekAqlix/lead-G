/**
 * Seed script — inserts sample data for development and UI testing.
 * Run: cd backend && npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Job = require('../models/Job');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const logger = require('../utils/logger');

const COMPANIES = [
  { name: 'Accenture', domain: 'accenture.com', industry: 'Technology', size: '500,000+ employees', description: 'Global professional services company.' },
  { name: 'Infosys', domain: 'infosys.com', industry: 'Technology', size: '300,000+ employees', description: 'Global leader in next-generation digital services.' },
  { name: 'SAP', domain: 'sap.com', industry: 'Technology', size: '100,000+ employees', description: 'Enterprise software and cloud solutions.' },
  { name: 'Capgemini', domain: 'capgemini.com', industry: 'Technology', size: '350,000+ employees', description: 'Global IT and consulting services.' },
  { name: 'TCS', domain: 'tcs.com', industry: 'Technology', size: '600,000+ employees', description: 'IT services, consulting, and business solutions.' },
];

const JOBS_TEMPLATE = [
  { title: 'Oracle APEX Developer', keyword: 'Oracle Apex', location: 'USA', source: 'seed' },
  { title: 'Senior Oracle APEX Engineer', keyword: 'Oracle Apex', location: 'Germany', source: 'seed' },
  { title: 'Oracle APEX & PL/SQL Developer', keyword: 'Oracle Apex', location: 'India', source: 'seed' },
  { title: 'React Frontend Developer', keyword: 'React', location: 'USA', source: 'seed' },
  { title: 'Senior React Engineer', keyword: 'React', location: 'Germany', source: 'seed' },
  { title: 'React.js Developer', keyword: 'React', location: 'India', source: 'seed' },
  { title: 'Full-Stack React Developer', keyword: 'React', location: 'USA', source: 'seed' },
  { title: 'Oracle APEX Consultant', keyword: 'Oracle Apex', location: 'Germany', source: 'seed' },
];

const LEADERSHIP = ['CEO', 'CTO', 'CFO'];

const seed = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/job-enrichment';
    await mongoose.connect(uri);
    logger.info('Connected to MongoDB');

    await Promise.all([Job.deleteMany({}), Company.deleteMany({}), Contact.deleteMany({})]);
    logger.info('Cleared existing data');

    // Insert companies
    const companies = await Company.insertMany(
      COMPANIES.map((c) => ({
        ...c,
        normalizedName: c.name.toLowerCase(),
        enriched: true,
        enrichedAt: new Date(),
      }))
    );
    logger.info(`Inserted ${companies.length} companies`);

    // Insert jobs — rotate company assignments
    const jobs = JOBS_TEMPLATE.map((j, i) => ({
      ...j,
      companyName: COMPANIES[i % COMPANIES.length].name,
      companyId: companies[i % companies.length]._id,
      jobUrl: `https://example-jobs.com/${j.keyword.replace(/\s+/g, '-').toLowerCase()}-${i + 1}`,
      postedDate: new Date(Date.now() - i * 86400000), // stagger dates
      enriched: true,
    }));
    await Job.insertMany(jobs);
    logger.info(`Inserted ${jobs.length} jobs`);

    // Insert leadership contacts
    const contacts = [];
    for (const [idx, company] of companies.entries()) {
      for (const role of LEADERSHIP) {
        const fakeName = `${role} Lead${idx + 1}`;
        contacts.push({
          companyId: company._id,
          name: fakeName,
          firstName: role.toLowerCase(),
          lastName: `lead${idx + 1}`,
          role,
          email: `${role.toLowerCase()}@${company.domain}`,
          emailFormat: 'role@domain',
          confidenceScore: 35,
          source: 'seed',
        });
      }
    }
    await Contact.insertMany(contacts);
    logger.info(`Inserted ${contacts.length} contacts`);

    logger.info('✅  Seed complete — you can now start the app.');
    process.exit(0);
  } catch (err) {
    logger.error('Seed failed:', err);
    process.exit(1);
  }
};

seed();
