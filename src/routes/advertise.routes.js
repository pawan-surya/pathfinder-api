// routes/advertise.routes.js
const express  = require('express');
const router   = express.Router();
const { protect } = require('../middleware/auth');
const mongoose = require('mongoose');

const Campaign = mongoose.models.Campaign || mongoose.model('Campaign',
  new mongoose.Schema({
    user:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    brandName:     { type: String, required: true },
    description:   String,
    plan:          { type: String, enum: ['starter','growth','scale'], default: 'starter' },
    budget:        Number,
    targetAudience:String,
    platforms:     [String],
    status:        { type: String, enum: ['draft','active','paused','completed'], default: 'draft' },
    aiStrategy:    String,
    metrics: {
      reach:       { type: Number, default: 0 },
      impressions: { type: Number, default: 0 },
      clicks:      { type: Number, default: 0 },
      conversions: { type: Number, default: 0 },
    },
    startDate: Date,
    endDate:   Date,
  }, { timestamps: true })
);

router.get('/', protect, async (req, res, next) => {
  try {
    const campaigns = await Campaign.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: campaigns });
  } catch (e) { next(e); }
});

router.post('/', protect, async (req, res, next) => {
  try {
    const campaign = await Campaign.create({ ...req.body, user: req.user.id });
    res.status(201).json({ success: true, data: campaign });
  } catch (e) { next(e); }
});

router.put('/:id', protect, async (req, res, next) => {
  try {
    const campaign = await Campaign.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id }, req.body, { new: true }
    );
    if (!campaign) return res.status(404).json({ success: false, message: 'Campaign not found.' });
    res.json({ success: true, data: campaign });
  } catch (e) { next(e); }
});

router.delete('/:id', protect, async (req, res, next) => {
  try {
    await Campaign.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.json({ success: true, message: 'Campaign deleted.' });
  } catch (e) { next(e); }
});

module.exports = router;
