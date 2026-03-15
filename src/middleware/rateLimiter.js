// middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');

const makeLimit = (windowMs, max, message) => rateLimit({
  windowMs, max,
  message: { success: false, message },
  standardHeaders: true,
  legacyHeaders: false,
});

exports.general = makeLimit(15 * 60 * 1000, 200, 'Too many requests. Please slow down.');
exports.auth    = makeLimit(15 * 60 * 1000, 20,  'Too many auth attempts. Try again in 15 minutes.');
exports.ai      = makeLimit(60 * 1000,      10,  'AI rate limit reached. Max 10 requests/minute.');
