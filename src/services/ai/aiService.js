import axios from 'axios';
import { getAIConfig, LIMITS } from '../../config/settings.js';
import { AIServiceError, redactSecrets } from '../../utils/errors.js';

function getProviderOrder(config) {
  const providers = [];
  if (config.preferredProvider === 'openai') {
    if (config.openaiKey) providers.push('openai');
    if (config.geminiKey) providers.push('gemini');
  } else {
    if (config.geminiKey) providers.push('gemini');
    if (config.openaiKey) providers.push('openai');
  }
  return providers;
}

async function callGemini({ apiKey, model, systemPrompt, userPrompt, httpClient }) {
  const client = httpClient || axios.create({ timeout: LIMITS.httpTimeoutMs });
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await client.post(
      endpoint,
      {
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }]
          }
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1400
        }
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: LIMITS.httpTimeoutMs
      }
    );

    const text =
      response?.data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || '';

    if (!text) {
      throw new AIServiceError('Gemini returned an empty response.', 'gemini');
    }
    return text;
  } catch (err) {
    if (err instanceof AIServiceError) throw err;
    const status = err?.response?.status;
    if (status === 401 || status === 403) {
      throw new AIServiceError('Gemini API key was rejected (401/403). Verify GEMINI_API_KEY.', 'gemini');
    }
    if (status === 429) {
      throw new AIServiceError('Gemini API rate limit reached (429). Try again shortly.', 'gemini');
    }
    if (err?.code === 'ECONNABORTED') {
      throw new AIServiceError('Gemini API request timed out.', 'gemini');
    }
    throw new AIServiceError(
      `Gemini request failed: ${redactSecrets(err?.message || 'Unknown error')}`,
      'gemini',
      err
    );
  }
}

async function callOpenAI({ apiKey, model, systemPrompt, userPrompt, httpClient }) {
  const client = httpClient || axios.create({ timeout: LIMITS.httpTimeoutMs });
  const endpoint = 'https://api.openai.com/v1/chat/completions';

  try {
    const response = await client.post(
      endpoint,
      {
        model,
        temperature: 0.4,
        max_tokens: 1400,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        timeout: LIMITS.httpTimeoutMs
      }
    );

    const text = response?.data?.choices?.[0]?.message?.content?.trim() || '';
    if (!text) {
      throw new AIServiceError('OpenAI returned an empty response.', 'openai');
    }
    return text;
  } catch (err) {
    if (err instanceof AIServiceError) throw err;
    const status = err?.response?.status;
    if (status === 401) {
      throw new AIServiceError('OpenAI API key was rejected (401). Verify OPENAI_API_KEY.', 'openai');
    }
    if (status === 429) {
      throw new AIServiceError('OpenAI API rate limit or quota exceeded (429).', 'openai');
    }
    if (err?.code === 'ECONNABORTED') {
      throw new AIServiceError('OpenAI API request timed out.', 'openai');
    }
    throw new AIServiceError(
      `OpenAI request failed: ${redactSecrets(err?.message || 'Unknown error')}`,
      'openai',
      err
    );
  }
}

export function getAIStatus() {
  const cfg = getAIConfig();
  const order = getProviderOrder(cfg);
  return {
    configured: order.length > 0,
    primaryProvider: order[0] || null,
    availableProviders: order,
    geminiModel: cfg.geminiModel,
    openaiModel: cfg.openaiModel
  };
}

/**
 * Send a prompt to the configured AI provider (Gemini primary, OpenAI fallback).
 * Returns null if no provider is configured.
 */
export async function generateAIText(
  { systemPrompt, userPrompt },
  { httpClient = null, configOverride = null } = {}
) {
  const cfg = configOverride || getAIConfig();
  const order = getProviderOrder(cfg);
  if (order.length === 0) {
    return null;
  }

  let lastError = null;
  for (const provider of order) {
    try {
      if (provider === 'gemini') {
        const text = await callGemini({
          apiKey: cfg.geminiKey,
          model: cfg.geminiModel,
          systemPrompt,
          userPrompt,
          httpClient
        });
        return { provider: 'gemini', model: cfg.geminiModel, text };
      }
      if (provider === 'openai') {
        const text = await callOpenAI({
          apiKey: cfg.openaiKey,
          model: cfg.openaiModel,
          systemPrompt,
          userPrompt,
          httpClient
        });
        return { provider: 'openai', model: cfg.openaiModel, text };
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new AIServiceError('All configured AI providers failed.');
}

/**
 * Parse a JSON block returned by an LLM safely.
 */
export function extractJsonFromAIResponse(text) {
  if (!text || typeof text !== 'string') return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}
