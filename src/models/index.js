// models/BusinessIdea.js
const mongoose = require('mongoose');

const BusinessIdeaSchema = new mongoose.Schema({
  user:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:        { type: String, required: true, trim: true },
  description:  { type: String, required: true },
  category:     { type: String },
  stage:        { type: String, enum: ['ideate','validate','plan','build','launch','scale'], default: 'ideate' },
  potential:    { type: String, enum: ['low','medium','high','very_high'], default: 'medium' },
  tags:         [String],
  budget:       { min: Number, max: Number, currency: { type: String, default: 'INR' }},
  targetMarket: { type: String },
  aiAnalysis:   { type: String },
  validation: {
    problemSolved:   { type: Boolean, default: false },
    marketResearched:{ type: Boolean, default: false },
    competitorsMapped:{ type: Boolean, default: false },
    mvpDefined:      { type: Boolean, default: false },
    fundingExplored: { type: Boolean, default: false },
  },
  progress:     { type: Number, default: 0, min: 0, max: 100 },
  isFavorite:   { type: Boolean, default: false },
  isPublic:     { type: Boolean, default: false },
}, { timestamps: true });

BusinessIdeaSchema.index({ user: 1, stage: 1 });
module.exports = mongoose.model('BusinessIdea', BusinessIdeaSchema);

// ─────────────────────────────────────────────────────────
// models/Campaign.js — Ad Campaigns
// ─────────────────────────────────────────────────────────
const CampaignSchema = new mongoose.Schema({
  user:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  brandName:    { type: String, required: true },
  description:  { type: String },
  plan:         { type: String, enum: ['starter','growth','scale'], default: 'starter' },
  budget:       { type: Number },
  targetAudience:{ type: String },
  platforms:    [{ type: String }],
  status:       { type: String, enum: ['draft','active','paused','completed'], default: 'draft' },
  aiStrategy:   { type: String },
  metrics: {
    reach:       { type: Number, default: 0 },
    impressions: { type: Number, default: 0 },
    clicks:      { type: Number, default: 0 },
    conversions: { type: Number, default: 0 },
  },
  startDate:    Date,
  endDate:      Date,
}, { timestamps: true });

CampaignSchema.index({ user: 1, status: 1 });
module.exports.Campaign = mongoose.model('Campaign', CampaignSchema);

// ─────────────────────────────────────────────────────────
// models/TravelNote.js
// ─────────────────────────────────────────────────────────
const TravelNoteSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  city:    { type: String, required: true },
  country: { type: String, required: true },
  query:   { type: String },
  notes:   { type: String },
  aiGuide: { type: String },
  tags:    [String],
  rating:  { type: Number, min: 1, max: 5 },
}, { timestamps: true });

module.exports.TravelNote = mongoose.model('TravelNote', TravelNoteSchema);

// ─────────────────────────────────────────────────────────
// models/Activity.js — User activity log
// ─────────────────────────────────────────────────────────
const ActivitySchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:    { type: String, enum: ['problem_solved','idea_created','travel_explored','campaign_launched','hub_query','ai_chat'], required: true },
  title:   { type: String },
  context: { type: String },
  meta:    { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

ActivitySchema.index({ user: 1, createdAt: -1 });
module.exports.Activity = mongoose.model('Activity', ActivitySchema);
