// routes/dashboard.routes.js
const express  = require('express');
const router   = express.Router();
const { protect } = require('../middleware/auth');
const Problem  = require('../models/Problem');
const User     = require('../models/User');
const mongoose = require('mongoose');

const Activity = mongoose.models.Activity || mongoose.model('Activity',
  new mongoose.Schema({
    user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type:    { type: String, required: true },
    title:   String,
    context: String,
    meta:    mongoose.Schema.Types.Mixed,
  }, { timestamps: true })
);

// GET /api/v1/dashboard/stats
router.get('/stats', protect, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [problemsSolved, recentActivity, user] = await Promise.all([
      Problem.countDocuments({ user: userId, status: 'solved' }),
      Activity.find({ user: userId }).sort({ createdAt: -1 }).limit(8),
      User.findById(userId),
    ]);

    // Build 7-day streak map
    const now  = new Date();
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (6 - i));
      return d.toDateString();
    });
    const activityDays = new Set(recentActivity.map(a => new Date(a.createdAt).toDateString()));
    const weeklyStreak = days.map(d => activityDays.has(d));

    res.json({
      success: true,
      data: {
        problemsSolved,
        streak:        user.streak || 0,
        totalSessions: user.totalSessions || 0,
        recentActivity,
        weeklyStreak,
        plan: user.plan,
        joinedDaysAgo: Math.floor((Date.now() - user.createdAt) / 86400000),
      },
    });
  } catch (e) { next(e); }
});

// POST /api/v1/dashboard/activity
router.post('/activity', protect, async (req, res, next) => {
  try {
    const activity = await Activity.create({ ...req.body, user: req.user.id });
    res.status(201).json({ success: true, data: activity });
  } catch (e) { next(e); }
});

module.exports = router;
