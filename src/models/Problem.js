// models/Problem.js
const mongoose = require('mongoose');

const StepSchema = new mongoose.Schema({
  order: Number,
  title: String,
  description: String,
  resources: [{ label: String, url: String }],
  completed: { type: Boolean, default: false },
});

const ProblemSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:       { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, required: true, maxlength: 2000 },
  category:    { type: String, enum: ['school','career','finance','health','relationships','daily','business','other'], required: true },
  status:      { type: String, enum: ['open','in_progress','solved','archived'], default: 'open' },
  steps:       [StepSchema],
  aiResponse:  { type: String },
  tags:        [String],
  isPublic:    { type: Boolean, default: false },
  helpful:     { type: Number, default: 0 },
  views:       { type: Number, default: 0 },
}, { timestamps: true });

ProblemSchema.index({ user: 1, status: 1 });
ProblemSchema.index({ category: 1, isPublic: 1 });

module.exports = mongoose.model('Problem', ProblemSchema);
