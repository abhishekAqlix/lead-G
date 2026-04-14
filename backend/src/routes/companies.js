const express = require('express');
const router = express.Router();
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const { enrichCompany } = require('../services/companyEnrichment');
const logger = require('../utils/logger');

// GET /api/companies
router.get('/', async (req, res, next) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const query = q ? { name: { $regex: q.trim(), $options: 'i' } } : {};

    const pageNum = parseInt(page) || 1;
    const limitNum = Math.min(100, parseInt(limit) || 20);

    const [companies, total] = await Promise.all([
      Company.find(query).sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum),
      Company.countDocuments(query),
    ]);

    const companiesWithContacts = await Promise.all(
      companies.map(async (c) => ({
        ...c.toObject(),
        contacts: await Contact.find({ companyId: c._id }).sort({ confidenceScore: -1 }),
      }))
    );

    res.json({
      companies: companiesWithContacts,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/companies/:id
router.get('/:id', async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found' });

    const contacts = await Contact.find({ companyId: company._id }).sort({ confidenceScore: -1 });
    res.json({ ...company.toObject(), contacts });
  } catch (err) {
    next(err);
  }
});

// POST /api/companies/:id/enrich  — trigger re-enrichment
router.post('/:id/enrich', async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found' });

    // Force re-enrichment by clearing timestamp
    await Company.findByIdAndUpdate(company._id, { enrichedAt: null });

    enrichCompany(company.name).catch((err) =>
      logger.error(`Manual enrich error for ${company.name}: ${err.message}`)
    );

    res.json({ message: `Enrichment started for "${company.name}"`, companyId: company._id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
