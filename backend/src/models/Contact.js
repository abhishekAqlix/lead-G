const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    name: { type: String, trim: true },
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    role: {
      type: String,
      enum: ['CEO', 'CTO', 'CFO', 'COO', 'VP Engineering', 'Other'],
    },
    email: { type: String, trim: true, lowercase: true },
    emailFormat: { type: String },
    confidenceScore: { type: Number, min: 0, max: 100, default: 0 },
    source: { type: String },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

contactSchema.index({ companyId: 1, role: 1 });
contactSchema.index({ email: 1 });

module.exports = mongoose.model('Contact', contactSchema);
