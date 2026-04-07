const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, required: true },
  expiryDate: { type: Date, required: true },
  ownerEmail: { type: String, required: true },
  status: { type: String, enum: ['active', 'expired', 'expiring_soon'], default: 'active' },
  reminderSent: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Document', documentSchema);