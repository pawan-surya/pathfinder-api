// controllers/ai.controller.js
// ─────────────────────────────────────────────────────────
//  Uses AI Provider Switcher
//  Switch provider in .env:  AI_PROVIDER=groq|gemini|anthropic
//  Or change DEFAULT_PROVIDER in ai-providers/index.js
// ─────────────────────────────────────────────────────────
const { askAI }    = require('./ai-providers/index');
const logger       = require('../utils/logger');
const { Activity } = require('../models/index');

// ── System Prompts ────────────────────────────────────────
const PROMPTS = {
  general: `You are Pathfinder, a warm, transparent AI guide. Help users with school, career, business, travel, and daily life. Give step-by-step, actionable, honest advice. Be concise and encouraging.`,

  problem: `You are Pathfinder's problem-solving expert. Given a problem, respond with:
1. A brief empathetic acknowledgement (1 sentence)
2. Root Cause Analysis (2-3 bullets)
3. Step-by-Step Action Plan (numbered, 4-6 steps)
4. Resources & Tools to help
5. Expected timeline
Be specific, practical, and India-aware where relevant.`,

  business: `You are Pathfinder's startup advisor. Analyze the business idea and provide:
1. Idea Validation Score (1-10) with reasoning
2. Target Market & Size
3. Top 3 Competitors
4. Revenue Model suggestions
5. 90-Day Action Plan (3 phases of 30 days each)
6. Estimated startup cost range (in INR)
7. Key risks and mitigations
Be realistic, India-market aware, and actionable.`,

  travel: `You are Pathfinder's global travel & relocation expert. When asked about a city/country, provide:
1. Quick Overview (climate, culture, cost of living)
2. Visa & Entry Requirements (for Indian passport)
3. Work & Business Opportunities
4. Top Neighborhoods
5. Practical Tips (transport, healthcare, safety)
6. Estimated monthly budget (INR equivalent)`,

  advertise: `You are Pathfinder's brand & advertising strategist. Given a brand description, create:
1. Brand Positioning Statement
2. Target Audience Profile
3. Platform Strategy (which platforms, why, budget split)
4. Content Calendar Framework (weekly themes)
5. 3 Sample Ad Copy variations
6. KPIs to track
Keep it practical for small Indian businesses.`,

  hub: `You are Pathfinder's resource connector. When asked for resources, provide:
1. Top 3-5 most relevant platforms/programs
2. Eligibility criteria
3. How to apply or get started
4. Expected outcomes
5. Alternative options
Focus on real, verifiable resources. Prefer India-based where relevant.`,
};

// ── User Friendly Messages ────────────────────────────────
const PROVIDER_NAMES = {
  groq:      'Groq (Free AI)',
  gemini:    'Google Gemini (Free AI)',
  anthropic: 'Anthropic Claude',
};

const getProviderName = () => {
  const key = (process.env.AI_PROVIDER || 'groq').toLowerCase();
  return PROVIDER_NAMES[key] || key;
};

// ── Reset time helper ─────────────────────────────────────
const getResetTime = () => {
  const now       = new Date();
  const resetTime = new Date();
  const provider  = (process.env.AI_PROVIDER || 'groq').toLowerCase();

  if (provider === 'groq') {
    // Groq resets every day at midnight UTC
    resetTime.setUTCHours(24, 0, 0, 0);
    const hoursLeft = Math.ceil((resetTime - now) / 3600000);
    return `in about ${hoursLeft} hour${hoursLeft !== 1 ? 's' : ''}`;
  }
  if (provider === 'gemini') {
    // Gemini resets per minute for RPM, per day for RPD
    return 'in about 1 minute (per-minute limit) or tomorrow (daily limit)';
  }
  return 'shortly';
};

// ── Error Handler ─────────────────────────────────────────
const handleAIError = (err, res, next) => {
  const status   = err.response?.status;
  const apiMsg   = err.response?.data?.error?.message || err.message;
  const provider = getProviderName();

  logger.error(`AI Error [${status}] [${provider}]: ${apiMsg}`);

  // ── Rate limit / quota exceeded ───────────────────────
  if (status === 429 ||
      apiMsg.toLowerCase().includes('rate limit') ||
      apiMsg.toLowerCase().includes('quota') ||
      apiMsg.toLowerCase().includes('exceeded') ||
      apiMsg.toLowerCase().includes('too many requests')
  ) {
    const resetTime = getResetTime();
    return res.status(503).json({
      success: false,
      code:    'RATE_LIMIT_EXCEEDED',
      message: `🙏 We're sorry! Your free AI quota for ${provider} has been exceeded for now. We'll be back to full speed ${resetTime}. Thank you for your patience — please try again soon!`,
      retryAfter: resetTime,
    });
  }

  // ── No credits (Anthropic) ────────────────────────────
  if (status === 400 && (
      apiMsg.toLowerCase().includes('credit') ||
      apiMsg.toLowerCase().includes('billing') ||
      apiMsg.toLowerCase().includes('balance')
  )) {
    return res.status(503).json({
      success: false,
      code:    'NO_CREDITS',
      message: `🙏 We're sorry! The AI service (${provider}) has run out of credits for now. Our team has been notified and we are working to restore it as soon as possible. Please check back in a little while — thank you for your understanding!`,
    });
  }

  // ── Invalid API key ───────────────────────────────────
  if (status === 401 ||
      apiMsg.toLowerCase().includes('invalid api key') ||
      apiMsg.toLowerCase().includes('unauthorized')
  ) {
    return res.status(503).json({
      success: false,
      code:    'AUTH_ERROR',
      message: `😔 We're experiencing a temporary issue connecting to our AI service. Our team has been notified and is working on a fix. Please try again in a few minutes!`,
    });
  }

  // ── Model not found ───────────────────────────────────
  if (status === 404 || apiMsg.toLowerCase().includes('model')) {
    return res.status(503).json({
      success: false,
      code:    'MODEL_ERROR',
      message: `😔 Our AI service is temporarily unavailable. We are working to fix this as quickly as possible. Please try again shortly!`,
    });
  }

  // ── Timeout ───────────────────────────────────────────
  if (err.code === 'ECONNABORTED' || apiMsg.toLowerCase().includes('timeout')) {
    return res.status(503).json({
      success: false,
      code:    'TIMEOUT',
      message: `⏳ The AI is taking a bit longer than usual to respond. Please try again — it usually resolves in a moment!`,
    });
  }

  // ── Generic 400 ───────────────────────────────────────
  if (status === 400) {
    return res.status(400).json({
      success: false,
      code:    'BAD_REQUEST',
      message: `😔 Something went wrong with your request. Please try rephrasing your question and try again!`,
    });
  }

  // ── Fallback ──────────────────────────────────────────
  next(err);
};

// ── @POST /api/v1/ai/chat ─────────────────────────────────
exports.chat = async (req, res, next) => {
  try {
    const { message, context = 'general' } = req.body;
    if (!message) return res.status(400).json({ success:false, message:'Message is required.' });
    const response = await askAI(PROMPTS[context] || PROMPTS.general, message);
    if (req.user) {
      await Activity.create({ user:req.user.id, type:'ai_chat', title:'AI Chat', context:message.substring(0,80) }).catch(()=>{});
    }
    res.json({ success:true, response, context });
  } catch (err) { handleAIError(err, res, next); }
};

// ── @POST /api/v1/ai/problem ──────────────────────────────
exports.analyzeProblem = async (req, res, next) => {
  try {
    const { problem, category } = req.body;
    const response = await askAI(PROMPTS.problem, `Category: ${category}\n\nProblem: ${problem}`, 1500);
    res.json({ success:true, response });
  } catch (err) { handleAIError(err, res, next); }
};

// ── @POST /api/v1/ai/business ─────────────────────────────
exports.analyzeBusiness = async (req, res, next) => {
  try {
    const { idea, targetMarket, budget } = req.body;
    const prompt = `Business Idea: ${idea}\nTarget Market: ${targetMarket||'Not specified'}\nBudget: ${budget||'Not specified'}`;
    const response = await askAI(PROMPTS.business, prompt, 2000);
    res.json({ success:true, response });
  } catch (err) { handleAIError(err, res, next); }
};

// ── @POST /api/v1/ai/travel ───────────────────────────────
exports.travelGuide = async (req, res, next) => {
  try {
    const { query, city, country } = req.body;
    const response = await askAI(PROMPTS.travel, `City: ${city||''}, Country: ${country||''}\nQuery: ${query}`, 1500);
    res.json({ success:true, response });
  } catch (err) { handleAIError(err, res, next); }
};

// ── @POST /api/v1/ai/advertise ────────────────────────────
exports.adStrategy = async (req, res, next) => {
  try {
    const { brand, audience, budget, platforms } = req.body;
    const prompt = `Brand: ${brand}\nAudience: ${audience||'Not specified'}\nBudget: ${budget||'Not specified'}\nPlatforms: ${platforms?.join(', ')||'Open'}`;
    const response = await askAI(PROMPTS.advertise, prompt, 1500);
    res.json({ success:true, response });
  } catch (err) { handleAIError(err, res, next); }
};

// ── @POST /api/v1/ai/hub ──────────────────────────────────
exports.findResources = async (req, res, next) => {
  try {
    const { query } = req.body;
    const response  = await askAI(PROMPTS.hub, query, 1200);
    res.json({ success:true, response });
  } catch (err) { handleAIError(err, res, next); }
};

// ── @GET /api/v1/recommend ────────────────────────────────
exports.getRecommendations = async (req, res, next) => {
  try {
    const user   = req.user;
    const prompt = `User: Goal="${user.primaryGoal}", Interests=[${user.interests?.join(',')||'general'}], Location="${user.location?.city||'India'}". Suggest 5 personalized next actions for career, learning, and business. Be specific.`;
    const response = await askAI(PROMPTS.general, prompt, 1200);
    res.json({ success:true, response });
  } catch (err) { handleAIError(err, res, next); }
};

// ── @GET /api/v1/ai/provider (check active provider) ──────
exports.getProvider = (req, res) => {
  const { getProvider } = require('./ai-providers/index');
  const p = getProvider();
  res.json({ success:true, provider:p.name, model:p.model, hint:'Set AI_PROVIDER=groq|gemini|anthropic in server/.env' });
};