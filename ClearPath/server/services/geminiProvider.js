const { GoogleGenerativeAI } = require('@google/generative-ai');

const MODEL = 'gemini-flash-lite-latest';

const hasGeminiKey = () => Boolean(
  process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
);

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function canRetry(error, hasValidator) {
  const status = Number(error?.status || error?.statusCode);
  return status === 429 || status === 503 || error?.name === 'AbortError' || /abort|timeout|timed out|fetch failed|network/i.test(String(error?.message || '')) || (hasValidator && !status);
}

function extractJson(text) {
  return JSON.parse(text.replace(/```(?:json)?|```/gi, '').trim());
}

async function generateText(prompt, { json = false, maxTokens = 4096, validate } = {}) {
  if (!hasGeminiKey()) {
    const error = new Error('GEMINI_API_KEY is not configured on the server.');
    error.code = 'GEMINI_NOT_CONFIGURED';
    throw error;
  }

  const generationConfig = { maxOutputTokens: maxTokens };
  if (json) generationConfig.responseMimeType = 'application/json';
  const model = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel(
    { model: MODEL, generationConfig },
    { timeout: 30000 }
  );
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const value = validate ? validate(text) : text;
      return { text, value, provider: 'Gemini Flash-Lite' };
    } catch (error) {
      lastError = error;
      if (!canRetry(error, Boolean(validate)) || attempt === 2) throw error;
      const status = Number(error?.status || error?.statusCode);
      if (!status && attempt > 0) throw error;
      console.warn(`Gemini Flash-Lite request failed (${status || error.name || 'invalid response'}); retrying.`);
      await wait(attempt === 0 ? 500 : 1200);
    }
  }
  throw lastError;
}

module.exports = { generateText, hasGeminiKey, extractJson, MODEL };
