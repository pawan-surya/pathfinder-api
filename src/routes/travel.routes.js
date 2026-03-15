// routes/travel.routes.js
const express  = require('express');
const router   = express.Router();
const { protect } = require('../middleware/auth');
const mongoose = require('mongoose');

const TravelNote = mongoose.models.TravelNote || mongoose.model('TravelNote',
  new mongoose.Schema({
    user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    city:    { type: String, required: true },
    country: { type: String, required: true },
    query:   String,
    notes:   String,
    aiGuide: String,
    tags:    [String],
    rating:  { type: Number, min: 1, max: 5 },
  }, { timestamps: true })
);

router.get('/', protect, async (req, res, next) => {
  try {
    const notes = await TravelNote.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: notes });
  } catch (e) { next(e); }
});

router.post('/', protect, async (req, res, next) => {
  try {
    const note = await TravelNote.create({ ...req.body, user: req.user.id });
    res.status(201).json({ success: true, data: note });
  } catch (e) { next(e); }
});

router.delete('/:id', protect, async (req, res, next) => {
  try {
    await TravelNote.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.json({ success: true, message: 'Travel note deleted.' });
  } catch (e) { next(e); }
});

module.exports = router;
