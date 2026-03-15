// models/User.js
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');

const UserSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true, maxlength: 50 },
  lastName:  { type: String, required: true, trim: true, maxlength: 50 },
  email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:  { type: String, required: true, minlength: 8, select: false },
  avatar:    { type: String, default: '' },
  role:      { type: String, enum: ['user','admin'], default: 'user' },
  plan:      { type: String, enum: ['free','explorer','pro','enterprise'], default: 'free' },

  // Onboarding
  primaryGoal:  { type: String, default: '' },
  onboardingDone: { type: Boolean, default: false },
  interests:    [{ type: String }],
  location:     { city: String, country: String, timezone: String },

  // Activity tracking
  streak:       { type: Number, default: 0 },
  lastActive:   { type: Date, default: Date.now },
  totalSessions:{ type: Number, default: 0 },

  // Saved items
  savedProblems:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
  savedBusinesses:[{ type: mongoose.Schema.Types.ObjectId, ref: 'BusinessIdea' }],
  savedCities:    [{ type: String }],

  // Auth tokens
  refreshToken:       { type: String, select: false },
  passwordResetToken: { type: String, select: false },
  passwordResetExpire:{ type: Date,   select: false },
  emailVerified:      { type: Boolean, default: false },
  emailVerifyToken:   { type: String,  select: false },

  // Notification preferences
  notifications: {
    email:   { type: Boolean, default: true },
    weekly:  { type: Boolean, default: true },
    tips:    { type: Boolean, default: true },
  },

  isActive:  { type: Boolean, default: true },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

// ── Indexes ──────────────────────────────────────────────
UserSchema.index({ email: 1 });
UserSchema.index({ createdAt: -1 });

// ── Pre-save: hash password ───────────────────────────────
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ── Methods ───────────────────────────────────────────────
UserSchema.methods.matchPassword = async function(entered) {
  return bcrypt.compare(entered, this.password);
};

UserSchema.methods.getSignedJWT = function() {
  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '15m',
  });
};

UserSchema.methods.getRefreshToken = function() {
  return jwt.sign({ id: this._id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d',
  });
};

UserSchema.methods.toPublicJSON = function() {
  const obj = this.toObject();
  delete obj.password; delete obj.refreshToken;
  delete obj.passwordResetToken; delete obj.emailVerifyToken;
  return obj;
};

// ── Virtuals ─────────────────────────────────────────────
UserSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

module.exports = mongoose.model('User', UserSchema);
