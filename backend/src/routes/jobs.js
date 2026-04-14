const express = require('express');
const router = express.Router();
const Job = require('../models/Job');
const Contact = require('../models/Contact');

// GET /api/jobs
router.get('/', async (req, res, next) => {
  try {
    const { keyword, location, source, enriched, page = 1, limit = 20 } = req.query;

    const query = {};
    if (keyword) query.keyword = { $regex: keyword.trim(), $options: 'i' };
    if (location) query.location = { $regex: location.trim(), $options: 'i' };
    if (source) query.source = source;
    if (enriched !== undefined) query.enriched = enriched === 'true';

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [jobs, total] = await Promise.all([
      Job.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('companyId', 'name domain industry size about description'),
      Job.countDocuments(query),
    ]);

    // Attach contacts for enriched jobs
    const jobsWithContacts = await Promise.all(
      jobs.map(async (job) => {
        const obj = job.toObject();
        if (job.companyId?._id) {
          obj.contacts = await Contact.find({ companyId: job.companyId._id })
            .sort({ confidenceScore: -1 })
            .limit(6);
        } else {
          obj.contacts = [];
        }
        return obj;
      })
    );

    res.json({
      jobs: jobsWithContacts,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/jobs/stats
router.get('/stats', async (req, res, next) => {
  try {
    const [total, enriched, bySource, byKeyword] = await Promise.all([
      Job.countDocuments(),
      Job.countDocuments({ enriched: true }),
      Job.aggregate([{ $group: { _id: '$source', count: { $sum: 1 } } }]),
      Job.aggregate([{ $group: { _id: '$keyword', count: { $sum: 1 } } }]),
    ]);

    res.json({
      total,
      enriched,
      pending: total - enriched,
      bySource: Object.fromEntries(bySource.map((s) => [s._id ?? 'unknown', s.count])),
      byKeyword: Object.fromEntries(byKeyword.map((k) => [k._id ?? 'unknown', k.count])),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
