// controllers/ai-providers/anthropic.provider.js
// ─────────────────────────────────────────────────────────
//  Provider: Anthropic Claude
//  Models:   claude-3-5-sonnet-20241022 (best)
//            claude-3-5-haiku-20241022  (fastest/cheapest)
//            claude-3-opus-20240229     (most powerful)
//  Pricing:  Pay per use — console.anthropic.com
//  Get Key:  console.anthropic.com → API Keys
// ─────────────────────────────────────────────────────────
const axios = require('axios');

const ANTHROPIC_API = 'https://api.anthropic.com/v1/messages';
const MODEL         = 'claude-3-5-sonnet-20241022';

const ask = async (systemPrompt, userMessage, maxTokens = 1024) => {
  console.log('\n[Anthropic] Sending request...');
  console.log('[Anthropic] Model:  ', MODEL);
  console.log('[Anthropic] API Key:', process.env.ANTHROPIC_API_KEY
    ? `...${process.env.ANTHROPIC_API_KEY.slice(-6)} ✅`
    : 'MISSING ❌'
  );

  const res = await axios.post(ANTHROPIC_API, {
    model:      MODEL,
    max_tokens: maxTokens,
    system:     systemPrompt,
    messages:   [{ role: 'user', content: userMessage }],
  }, {
    headers: {
      'Content-Type':      'application/json',
      'x-api-key':         process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    timeout: 30000,
  });

  console.log('[Anthropic] ✅ Success\n');
  return res.data.content?.[0]?.text || '';
};

module.exports = { ask, name: 'Anthropic Claude', model: MODEL };
