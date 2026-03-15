// controllers/auth.controller.js
const crypto   = require('crypto');
const jwt      = require('jsonwebtoken');
const User     = require('../models/User');
const logger   = require('../utils/logger');
const sendEmail = require('../utils/email');

// ── Helpers ──────────────────────────────────────────────
const sendTokens = (user, statusCode, res) => {
  const accessToken  = user.getSignedJWT();
  const refreshToken = user.getRefreshToken();

  // Store refresh token (hashed) in DB
  user.refreshToken = refreshToken;
  user.save({ validateBeforeSave: false });

  const cookieOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };

  res.status(statusCode)
    .cookie('refreshToken', refreshToken, cookieOpts)
    .json({
      success: true,
      accessToken,
      user: user.toPublicJSON(),
    });
};

// ── @POST /api/v1/auth/register ───────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, primaryGoal } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ success: false, message: 'Email already registered.' });

    const user = await User.create({ firstName, lastName, email, password, primaryGoal });

    // Email verification token
    const verifyToken = crypto.randomBytes(32).toString('hex');
    user.emailVerifyToken = crypto.createHash('sha256').update(verifyToken).digest('hex');
    await user.save({ validateBeforeSave: false });

    const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verifyToken}`;
    try {
      await sendEmail({
        to: user.email,
        subject: 'Welcome to Pathfinder — Verify your email',
        template: 'welcome',
        data: { name: user.firstName, verifyUrl },
      });
    } catch (emailErr) {
      logger.warn(`Welcome email failed for ${user.email}: ${emailErr.message}`);
    }

    logger.info(`New user registered: ${user.email}`);
    sendTokens(user, 201, res);
  } catch (err) { next(err); }
};

// ── @POST /api/v1/auth/login ──────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required.' });

    const user = await User.findOne({ email, isActive: true }).select('+password');
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    // Update activity
    user.lastActive    = Date.now();
    user.totalSessions = (user.totalSessions || 0) + 1;
    await user.save({ validateBeforeSave: false });

    logger.info(`User logged in: ${user.email}`);
    sendTokens(user, 200, res);
  } catch (err) { next(err); }
};

// ── @POST /api/v1/auth/refresh ────────────────────────────
exports.refresh = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken || req.body.refreshToken;
    if (!token) return res.status(401).json({ success: false, message: 'No refresh token.' });

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user    = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== token)
      return res.status(401).json({ success: false, message: 'Invalid refresh token.' });

    sendTokens(user, 200, res);
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')
      return res.status(401).json({ success: false, message: 'Refresh token expired. Please log in again.' });
    next(err);
  }
};

// ── @POST /api/v1/auth/logout ─────────────────────────────
exports.logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { refreshToken: '' });
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) { next(err); }
};

// ── @POST /api/v1/auth/forgot-password ───────────────────
exports.forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(404).json({ success: false, message: 'No account with that email.' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken  = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpire = Date.now() + 10 * 60 * 1000; // 10 min
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
    await sendEmail({ to: user.email, subject: 'Pathfinder — Reset your password', template: 'reset', data: { name: user.firstName, resetUrl } });

    res.json({ success: true, message: 'Password reset email sent.' });
  } catch (err) { next(err); }
};

// ── @PUT /api/v1/auth/reset-password/:token ───────────────
exports.resetPassword = async (req, res, next) => {
  try {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user   = await User.findOne({ passwordResetToken: hashed, passwordResetExpire: { $gt: Date.now() } });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });

    user.password           = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpire = undefined;
    await user.save();

    sendTokens(user, 200, res);
  } catch (err) { next(err); }
};

// ── @GET /api/v1/auth/me ──────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ success: true, user: user.toPublicJSON() });
  } catch (err) { next(err); }
};
