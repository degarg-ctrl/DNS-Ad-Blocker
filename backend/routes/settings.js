// backend/routes/settings.js
const express = require('express');
const router = express.Router();
const { loadBlocklist, getSize } = require('../utils/blocklist');

// Simple in-memory toggle (persists until server restart)
// For production, persist this in MongoDB settings collection
let blockingEnabled = true;

function isBlockingEnabled() { return blockingEnabled; }

// GET /api/settings — current settings
router.get('/', (req, res) => {
  res.json({
    data: {
      blockingEnabled,
      blocklistSize: getSize(),
    },
    error: null,
  });
});

// POST /api/settings/toggle — flip blocking on/off
router.post('/toggle', (req, res) => {
  blockingEnabled = !blockingEnabled;
  console.log(`[Settings] Blocking ${blockingEnabled ? 'ENABLED' : 'DISABLED'}`);
  res.json({ data: { blockingEnabled }, error: null });
});

// POST /api/settings/reload — re-fetch StevenBlack + re-merge custom list
router.post('/reload', async (req, res) => {
  try {
    await loadBlocklist();
    res.json({ data: { blocklistSize: getSize(), message: 'Blocklist reloaded' }, error: null });
  } catch (err) {
    res.status(500).json({ data: null, error: 'Reload failed' });
  }
});

module.exports = { router, isBlockingEnabled };
