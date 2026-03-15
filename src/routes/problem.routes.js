// routes/problem.routes.js
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const Problem = require('../models/Problem');
const { Activity } = require('../models/index');

router.get('/', protect, async (req, res, next) => {
  try {
    const { status, category, page = 1, limit = 10 } = req.query;
    const filter = { user: req.user.id };
    if (status)   filter.status   = status;
    if (category) filter.category = category;
    const problems = await Problem.find(filter).sort({ createdAt: -1 }).skip((page-1)*limit).limit(+limit);
    const total    = await Problem.countDocuments(filter);
    res.json({ success: true, data: problems, pagination: { total, page: +page, pages: Math.ceil(total/limit) }});
  } catch (e) { next(e); }
});

router.post('/', protect, async (req, res, next) => {
  try {
    const problem = await Problem.create({ ...req.body, user: req.user.id });
    await Activity.create({ user: req.user.id, type: 'problem_solved', title: problem.title, context: problem.category });
    res.status(201).json({ success: true, data: problem });
  } catch (e) { next(e); }
});

router.get('/:id', protect, async (req, res, next) => {
  try {
    const problem = await Problem.findOne({ _id: req.params.id, user: req.user.id });
    if (!problem) return res.status(404).json({ success: false, message: 'Problem not found.' });
    res.json({ success: true, data: problem });
  } catch (e) { next(e); }
});

router.put('/:id', protect, async (req, res, next) => {
  try {
    const problem = await Problem.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, req.body, { new: true, runValidators: true });
    if (!problem) return res.status(404).json({ success: false, message: 'Problem not found.' });
    res.json({ success: true, data: problem });
  } catch (e) { next(e); }
});

router.delete('/:id', protect, async (req, res, next) => {
  try {
    await Problem.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.json({ success: true, message: 'Problem deleted.' });
  } catch (e) { next(e); }
});

module.exports = router;
