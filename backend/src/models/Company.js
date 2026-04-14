const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    normalizedName: { type: String, trim: true, lowercase: true },
    domain: { type: String, trim: true },
    industry: { type: String },
    size: { type: String },
    description: { type: String },
    about: { type: String },
    logoUrl: { type: String },
    enriched: { type: Boolean, default: false },
    enrichedAt: { type: Date },
    enrichmentError: { type: String },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

companySchema.pre('save', function (next) {
  if (this.name) {
    this.normalizedName = this.name.toLowerCase().trim();
  }
  next();
});

companySchema.index({ normalizedName: 1 }, { unique: true });
companySchema.index({ domain: 1 });

module.exports = mongoose.model('Company', companySchema);
