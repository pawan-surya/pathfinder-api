// controllers/ai-providers/index.js
// ─────────────────────────────────────────────────────────
//  AI PROVIDER SWITCHER
//
//  To switch provider, change AI_PROVIDER in your .env:
//
//  AI_PROVIDER=anthropic   → Anthropic Claude (paid)
//  AI_PROVIDER=gemini      → Google Gemini   (free)
//  AI_PROVIDER=groq        → Groq Llama      (free)
//
//  Or set directly below by changing DEFAULT_PROVIDER
// ─────────────────────────────────────────────────────────

const anthropic = require('./anthropic.provider');
const gemini    = require('./gemini.provider');
const groq      = require('./groq.provider');

// ── Change this to switch provider ───────────────────────
const DEFAULT_PROVIDER = 'groq'; // anthropic | gemini | groq

const PROVIDERS = { anthropic, gemini, groq };

// ── Get active provider ───────────────────────────────────
const getProvider = () => {
  const name     = (process.env.AI_PROVIDER || DEFAULT_PROVIDER).toLowerCase();
  const provider = PROVIDERS[name];

  if (!provider) {
    console.error(`❌ Unknown AI provider: "${name}". Valid: anthropic, gemini, groq`);
    console.error('   Falling back to groq...');
    return groq;
  }

  console.log(`\n🤖 AI Provider: ${provider.name} (${provider.model})`);
  return provider;
};

// ── Main ask function (used by ai.controller.js) ──────────
const askAI = async (systemPrompt, userMessage, maxTokens = 1024) => {
  const provider = getProvider();

  try {
    return await provider.ask(systemPrompt, userMessage, maxTokens);
  } catch (err) {
    // ── Detailed error log ──────────────────────────────
    console.error('\n========== AI PROVIDER ERROR ==========');
    console.error('Provider:   ', provider.name);
    console.error('Model:      ', provider.model);
    console.error('HTTP Status:', err.response?.status);
    console.error('Error Msg:  ', err.message);
    console.error('API Body:   ', JSON.stringify(err.response?.data, null, 2));
    console.error('=======================================\n');
    throw err;
  }
};

module.exports = { askAI, getProvider, PROVIDERS };
