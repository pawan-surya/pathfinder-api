// controllers/ai-providers/gemini.provider.js
// ─────────────────────────────────────────────────────────
//  Provider: Google Gemini
//  Models:   gemini-1.5-flash  (free, fast)
//            gemini-1.5-pro    (free, powerful)
//            gemini-2.0-flash  (latest, free)
//  Pricing:  FREE tier available — no credit card needed
//  Get Key:  aistudio.google.com → Get API Key
//  Limits:   15 requests/min, 1500 requests/day (free)
// ─────────────────────────────────────────────────────────
const axios = require('axios');

const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL      = 'gemini-2.0-flash';

const ask = async (systemPrompt, userMessage, maxTokens = 1024) => {
  console.log('\n[Gemini] Sending request...');
  console.log('[Gemini] Model:  ', MODEL);
  console.log('[Gemini] API Key:', process.env.GEMINI_API_KEY
    ? `...${process.env.GEMINI_API_KEY.slice(-6)} ✅`
    : 'MISSING ❌'
  );

  const url = `${GEMINI_API}/${MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`;

  const res = await axios.post(url, {
    system_instruction: {
      parts: [{ text: systemPrompt }]
    },
    contents: [
      { role: 'user', parts: [{ text: userMessage }] }
    ],
    generationConfig: {
      maxOutputTokens: maxTokens,
      temperature:     0.7,
    },
  }, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
  });

  console.log('[Gemini] ✅ Success\n');
  return res.data.candidates?.[0]?.content?.parts?.[0]?.text || '';
};

module.exports = { ask, name: 'Google Gemini', model: MODEL };
