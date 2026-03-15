// controllers/ai-providers/groq.provider.js
// ─────────────────────────────────────────────────────────
//  Provider: Groq
//  Models:   llama-3.3-70b-versatile  (best quality, free)
//            llama-3.1-8b-instant     (fastest, free)
//            mixtral-8x7b-32768       (large context, free)
//  Pricing:  FREE — 14,400 requests/day, no credit card
//  Get Key:  console.groq.com → API Keys → Create Key
//  Limits:   30 requests/min (free tier)
// ─────────────────────────────────────────────────────────
const axios = require('axios');

const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL    = 'llama-3.3-70b-versatile';

const ask = async (systemPrompt, userMessage, maxTokens = 1024) => {
  console.log('\n[Groq] Sending request...');
  console.log('[Groq] Model:  ', MODEL);
  console.log('[Groq] API Key:', process.env.GROQ_API_KEY
    ? `...${process.env.GROQ_API_KEY.slice(-6)} ✅`
    : 'MISSING ❌'
  );

  const res = await axios.post(GROQ_API, {
    model:      MODEL,
    max_tokens: maxTokens,
    temperature: 0.7,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: userMessage  },
    ],
  }, {
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
    },
    timeout: 30000,
  });

  console.log('[Groq] ✅ Success\n');
  return res.data.choices?.[0]?.message?.content || '';
};

module.exports = { ask, name: 'Groq (Llama 3.3)', model: MODEL };
