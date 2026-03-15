// routes/user.routes.js
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const User    = require('../models/User');
const { Activity } = require('../models/index');

router.get('/profile', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ success: true, user: user.toPublicJSON() });
  } catch (e) { next(e); }
});

router.put('/profile', protect, async (req, res, next) => {
  try {
    const allowed = ['firstName','lastName','avatar','primaryGoal','interests','location','notifications'];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
    res.json({ success: true, user: user.toPublicJSON() });
  } catch (e) { next(e); }
});

router.put('/change-password', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+password');
    if (!(await user.matchPassword(req.body.currentPassword)))
      return res.status(401).json({ success: false, message: 'Current password incorrect.' });
    user.password = req.body.newPassword;
    await user.save();
    res.json({ success: true, message: 'Password updated.' });
  } catch (e) { next(e); }
});

router.delete('/account', protect, async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { isActive: false, deletedAt: new Date() });
    res.json({ success: true, message: 'Account deactivated.' });
  } catch (e) { next(e); }
});

module.exports = router;

// ─────────────────────────────────────────────────────────
