// backend/models/Stats.js
const mongoose = require('mongoose');

const statsSchema = new mongoose.Schema({
  date:           { type: String, required: true, unique: true }, // 'YYYY-MM-DD'
  totalBlocked:   { type: Number, default: 0 },
  totalAllowed:   { type: Number, default: 0 },
  dangerousCount: { type: Number, default: 0 },
  topDomains:     { type: [{ domain: String, count: Number }], default: [] },
});

module.exports = mongoose.model('Stats', statsSchema);
