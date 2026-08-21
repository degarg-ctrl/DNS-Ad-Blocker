// backend/models/CustomBlacklist.js
const mongoose = require('mongoose');

const customBlacklistSchema = new mongoose.Schema({
  domain:  { type: String, required: true, unique: true, lowercase: true, trim: true },
  note:    { type: String, default: '', maxlength: 200 },
  addedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('CustomBlacklist', customBlacklistSchema);
