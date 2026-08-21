// backend/routes/stats.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Stats = require('../models/Stats');
const BlockLog = require('../models/BlockLog');

// GET /api/stats — today's stats + all-time totals
router.get('/', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        data: {
          today: { totalBlocked: 0, totalAllowed: 0, dangerousCount: 0 },
          allTime: { totalBlocked: 0, totalAllowed: 0, dangerousCount: 0 },
        },
        error: null,
      });
    }

    const today = new Date().toISOString().split('T')[0];
    const todayStats = await Stats.findOne({ date: today });

    const allTime = await Stats.aggregate([
      { $group: {
        _id: null,
        totalBlocked:   { $sum: '$totalBlocked' },
        totalAllowed:   { $sum: '$totalAllowed' },
        dangerousCount: { $sum: '$dangerousCount' },
      }},
    ]);

    res.json({
      data: {
        today: todayStats || { totalBlocked: 0, totalAllowed: 0, dangerousCount: 0 },
        allTime: allTime[0] || { totalBlocked: 0, totalAllowed: 0, dangerousCount: 0 },
      },
      error: null,
    });
  } catch {
    res.status(500).json({ data: null, error: 'Failed to fetch stats' });
  }
});

// GET /api/stats/history — last 7 days for chart
router.get('/history', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ data: [], error: null });
    }
    const history = await Stats.find().sort({ date: -1 }).limit(7);
    res.json({ data: history.reverse(), error: null });
  } catch {
    res.status(500).json({ data: null, error: 'Failed to fetch history' });
  }
});

// GET /api/stats/logs — last 50 blocked domain logs
router.get('/logs', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ data: [], error: null });
    }
    const logs = await BlockLog.find()
      .sort({ timestamp: -1 })
      .limit(50)
      .select('domain category isDangerous timestamp');
    res.json({ data: logs, error: null });
  } catch {
    res.status(500).json({ data: null, error: 'Failed to fetch logs' });
  }
});

module.exports = router;
