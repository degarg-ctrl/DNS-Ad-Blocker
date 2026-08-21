// backend/routes/blacklist.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const CustomBlacklist = require('../models/CustomBlacklist');
const { addToBlocklist, removeFromBlocklist } = require('../utils/blocklist');

// In-memory fallback if MongoDB is not connected
const memoryBlacklist = new Map();

// GET /api/blacklist — list all custom blocked domains
router.get('/', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const list = await CustomBlacklist.find().sort({ addedAt: -1 });
      return res.json({ data: list, error: null });
    }
    const list = Array.from(memoryBlacklist.values());
    res.json({ data: list, error: null });
  } catch {
    res.status(500).json({ data: null, error: 'Failed to fetch blacklist' });
  }
});

// POST /api/blacklist — add a domain
router.post('/', async (req, res) => {
  const { domain, note } = req.body;
  if (!domain || typeof domain !== 'string') {
    return res.status(400).json({ data: null, error: 'Domain is required' });
  }

  const cleaned = domain.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!cleaned.includes('.')) {
    return res.status(400).json({ data: null, error: 'Invalid domain format' });
  }

  try {
    addToBlocklist(cleaned); // update in-memory set immediately
    if (mongoose.connection.readyState === 1) {
      const entry = await CustomBlacklist.create({ domain: cleaned, note: note || '' });
      return res.status(201).json({ data: entry, error: null });
    }
    const entry = { _id: Date.now().toString(), domain: cleaned, note: note || '', addedAt: new Date() };
    memoryBlacklist.set(entry._id, entry);
    res.status(201).json({ data: entry, error: null });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ data: null, error: 'Domain already in blacklist' });
    }
    res.status(500).json({ data: null, error: 'Failed to add domain' });
  }
});

// DELETE /api/blacklist/:id — remove a domain
router.delete('/:id', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const deleted = await CustomBlacklist.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ data: null, error: 'Entry not found' });
      removeFromBlocklist(deleted.domain); // update in-memory set immediately
      return res.json({ data: { id: req.params.id }, error: null });
    }
    const existing = memoryBlacklist.get(req.params.id);
    if (!existing) return res.status(404).json({ data: null, error: 'Entry not found' });
    removeFromBlocklist(existing.domain);
    memoryBlacklist.delete(req.params.id);
    res.json({ data: { id: req.params.id }, error: null });
  } catch {
    res.status(400).json({ data: null, error: 'Invalid ID' });
  }
});

module.exports = router;
