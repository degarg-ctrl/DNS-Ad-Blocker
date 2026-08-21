// backend/models/BlockLog.js
const mongoose = require('mongoose');

const blockLogSchema = new mongoose.Schema({
  domain:      { type: String, required: true, index: true },
  category:    { type: String, default: 'ads' },
  isDangerous: { type: Boolean, default: false },
  timestamp:   { type: Date, default: Date.now },
}, { timestamps: false });

// Auto-delete logs older than 30 days via TTL index
blockLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

module.exports = mongoose.model('BlockLog', blockLogSchema);
