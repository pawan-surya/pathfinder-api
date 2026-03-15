// ─────────────────────────────────────────────────────────────────────────────
//  server.js — Pathfinder API Entry Point
// ─────────────────────────────────────────────────────────────────────────────
require('dotenv').config();
const express       = require('express');
const cors          = require('cors');
const helmet        = require('helmet');
const morgan        = require('morgan');
const compression   = require('compression');
const mongoSanitize = require('express-mongo-sanitize');
const hpp           = require('hpp');

const connectDB     = require('./config/db');
const logger        = require('./utils/logger');
const errorHandler  = require('./middleware/errorHandler');
const rateLimiter   = require('./middleware/rateLimiter');

// ── Route imports ────────────────────────────────────────
const authRoutes      = require('./routes/auth.routes');
const userRoutes      = require('./routes/user.routes');
const problemRoutes   = require('./routes/problem.routes');
const businessRoutes  = require('./routes/business.routes');
const travelRoutes    = require('./routes/travel.routes');
const advertiseRoutes = require('./routes/advertise.routes');
const hubRoutes       = require('./routes/hub.routes');
const aiRoutes        = require('./routes/ai.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const recommendRoutes = require('./routes/recommend.routes');

// ── Init ─────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 5000;

// ── Connect DB ───────────────────────────────────────────
connectDB();

// ── Security Middleware ──────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(mongoSanitize());
app.use(hpp());

// ── CORS ─────────────────────────────────────────────────
app.use(cors({
  origin: [
    process.env.CLIENT_URL || 'http://localhost:3000',
    'https://pathfinder.app',
    'https://www.pathfinder.app',
  ],
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','X-Requested-With'],
}));

// ── Body Parsing ─────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());

// ── Logging ──────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    stream: { write: msg => logger.info(msg.trim()) },
  }));
}

// ── Rate Limiting ─────────────────────────────────────────
app.use('/api/', rateLimiter.general);
app.use('/api/auth/', rateLimiter.auth);
app.use('/api/ai/', rateLimiter.ai);

// ── Health Check ──────────────────────────────────────────
app.get('/health', (req, res) => res.json({
  status: 'ok',
  timestamp: new Date().toISOString(),
  uptime: Math.floor(process.uptime()),
  env: process.env.NODE_ENV,
}));

// ── API Routes ────────────────────────────────────────────
const API = '/api/v1';
app.use(`${API}/auth`,      authRoutes);
app.use(`${API}/users`,     userRoutes);
app.use(`${API}/problems`,  problemRoutes);
app.use(`${API}/business`,  businessRoutes);
app.use(`${API}/travel`,    travelRoutes);
app.use(`${API}/advertise`, advertiseRoutes);
app.use(`${API}/hub`,       hubRoutes);
app.use(`${API}/ai`,        aiRoutes);
app.use(`${API}/dashboard`, dashboardRoutes);
app.use(`${API}/recommend`, recommendRoutes);

// ── 404 ───────────────────────────────────────────────────
app.use('*', (req, res) => res.status(404).json({
  success: false,
  message: `Route ${req.originalUrl} not found`,
}));

// ── Global Error Handler ──────────────────────────────────
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────
const server = app.listen(PORT, () => {
  logger.info(`🚀 Pathfinder API running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
});

// ── Graceful Shutdown ─────────────────────────────────────
process.on('unhandledRejection', (err) => {
  logger.error(`Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  server.close(() => process.exit(0));
});

module.exports = app;
