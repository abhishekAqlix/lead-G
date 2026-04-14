const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    companyName: { type: String, required: true, trim: true },
    location: { type: String, trim: true, default: 'Remote' },
    jobUrl: { type: String, required: true },
    postedDate: { type: Date },
    source: { type: String, trim: true },
    keyword: { type: String, trim: true },
    description: { type: String },
    salary: { type: String },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null },
    enriched: { type: Boolean, default: false },
    enrichmentError: { type: String, default: null },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

jobSchema.index({ jobUrl: 1 }, { unique: true });
jobSchema.index({ companyName: 1 });
jobSchema.index({ keyword: 1, location: 1 });
jobSchema.index({ createdAt: -1 });
jobSchema.index({ enriched: 1 });

module.exports = mongoose.model('Job', jobSchema);
