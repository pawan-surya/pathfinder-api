// routes/business.routes.js
const express  = require('express');
const router   = express.Router();
const { protect } = require('../middleware/auth');
const mongoose = require('mongoose');

// Define schema inline (avoids circular import issues)
const BusinessIdeaModel = mongoose.models.BusinessIdea || mongoose.model('BusinessIdea',
  new mongoose.Schema({
    user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title:       { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category:    String,
    stage:       { type: String, enum: ['ideate','validate','plan','build','launch','scale'], default: 'ideate' },
    potential:   { type: String, enum: ['low','medium','high','very_high'], default: 'medium' },
    tags:        [String],
    budget:      { min: Number, max: Number, currency: { type: String, default: 'INR' } },
    targetMarket: String,
    aiAnalysis:  String,
    validation: {
      problemSolved:    { type: Boolean, default: false },
      marketResearched: { type: Boolean, default: false },
      competitorsMapped:{ type: Boolean, default: false },
      mvpDefined:       { type: Boolean, default: false },
      fundingExplored:  { type: Boolean, default: false },
    },
    progress:   { type: Number, default: 0, min: 0, max: 100 },
    isFavorite: { type: Boolean, default: false },
    isPublic:   { type: Boolean, default: false },
  }, { timestamps: true })
);

// GET /api/v1/business
router.get('/', protect, async (req, res, next) => {
  try {
    const { stage, page = 1, limit = 10 } = req.query;
    const filter = { user: req.user.id };
    if (stage) filter.stage = stage;
    const ideas = await BusinessIdeaModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(+limit);
    const total = await BusinessIdeaModel.countDocuments(filter);
    res.json({ success: true, data: ideas, pagination: { total, page: +page, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

// POST /api/v1/business
router.post('/', protect, async (req, res, next) => {
  try {
    const idea = await BusinessIdeaModel.create({ ...req.body, user: req.user.id });
    res.status(201).json({ success: true, data: idea });
  } catch (e) { next(e); }
});

// GET /api/v1/business/:id
router.get('/:id', protect, async (req, res, next) => {
  try {
    const idea = await BusinessIdeaModel.findOne({ _id: req.params.id, user: req.user.id });
    if (!idea) return res.status(404).json({ success: false, message: 'Idea not found.' });
    res.json({ success: true, data: idea });
  } catch (e) { next(e); }
});

// PUT /api/v1/business/:id
router.put('/:id', protect, async (req, res, next) => {
  try {
    const idea = await BusinessIdeaModel.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!idea) return res.status(404).json({ success: false, message: 'Idea not found.' });
    res.json({ success: true, data: idea });
  } catch (e) { next(e); }
});

// DELETE /api/v1/business/:id
router.delete('/:id', protect, async (req, res, next) => {
  try {
    await BusinessIdeaModel.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.json({ success: true, message: 'Idea deleted.' });
  } catch (e) { next(e); }
});

module.exports = router;
