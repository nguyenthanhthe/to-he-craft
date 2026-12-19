/**
 * Tò He — Hybrid LLM Pragmatic Judge (/api/evaluate).
 *
 * GET  /api/evaluate -> trả về trạng thái & các AI provider khả dụng.
 * POST /api/evaluate -> chấm sắc thái ngữ dụng câu trả lời tự do (Gemini Flash /
 *                       Cloudflare Workers AI Llama-3.1-8B) với timeout 3000ms.
 *                       Trả về 503 { fallback: true } nếu không có provider hoặc lỗi
 *                       để client chuyển tức thì sang heuristic ngoại tuyến (<5ms).
 */

const VALID_EMOTIONS = new Set([
  'neutral',
  'happy',
  'impressed',
  'awkward',
  'shocked',
  'angry',
]);

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 30;
const PROVIDER_TIMEOUT_MS = 5500;
const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const WORKERS_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct-fast';

const ipBuckets = new Map();

const SYSTEM_PROMPT = [
  'You are an applied linguistics and cross-cultural pragmatics coach for Festival Vietnam students in the educational app "To He".',
  'Evaluate the student\'s response (playerInput) to the NPC\'s line (npcLine) against culturalTrapRubric and expectedKeywords.',
  'Return STRICT JSON ONLY with no markdown fences and no extra text:',
  '{',
  '  "clarityDelta": integer from -25 to 25,',
  '  "vibeDelta": integer from -35 to 30,',
  '  "npcEmotion": "neutral" | "happy" | "impressed" | "awkward" | "shocked" | "angry",',
  '  "npcReply": "1..260 chars in target language + brief Vietnamese stage direction",',
  '  "culturalNoteTitle": "1..90 chars punchy Vietnamese lesson title",',
  '  "culturalNoteBody": "1..360 chars concise Vietnamese explanation of pragmatic nuance or trap",',
  '  "matchedKeywords": ["matched", "keywords"]',
  '}',
].join('\n');

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function clampStr(value, max) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown';
  return 'unknown';
}

function checkRateLimit(ip, now) {
  if (ipBuckets.size > 500) {
    for (const [key, entry] of ipBuckets.entries()) {
      if (now >= entry.resetAt) ipBuckets.delete(key);
    }
  }
  const existing = ipBuckets.get(ip);
  if (!existing || now >= existing.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function extractJsonObject(rawText) {
  if (typeof rawText !== 'string') return null;
  let cleaned = rawText.trim();
  if (!cleaned) return null;
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeJudgment(rawObj) {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return null;

  const clarityNum = Number(rawObj.clarityDelta);
  const vibeNum = Number(rawObj.vibeDelta);
  if (!Number.isFinite(clarityNum) || !Number.isFinite(vibeNum)) return null;

  const npcEmotion = typeof rawObj.npcEmotion === 'string' ? rawObj.npcEmotion.trim().toLowerCase() : '';
  if (!VALID_EMOTIONS.has(npcEmotion)) return null;

  const npcReply = clampStr(rawObj.npcReply, 260);
  const culturalNoteTitle = clampStr(rawObj.culturalNoteTitle, 90);
  const culturalNoteBody = clampStr(rawObj.culturalNoteBody, 360);
  if (!npcReply || !culturalNoteTitle || !culturalNoteBody) return null;

  const matchedKeywords = Array.isArray(rawObj.matchedKeywords)
    ? rawObj.matchedKeywords
        .filter((k) => typeof k === 'string')
        .map((k) => clampStr(k, 80))
        .filter(Boolean)
        .slice(0, 15)
    : [];

  return {
    clarityDelta: Math.min(25, Math.max(-25, Math.round(clarityNum))),
    vibeDelta: Math.min(30, Math.max(-35, Math.round(vibeNum))),
    npcEmotion,
    npcReply,
    culturalNoteTitle,
    culturalNoteBody,
    matchedKeywords,
    evaluationMode: 'llm',
  };
}

async function callGemini(userPayload, apiKey, timeoutMs) {
  const response = await fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(userPayload) }] }],
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 360,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
  });

  if (!response.ok) return null;
  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return normalizeJudgment(extractJsonObject(rawText));
}

async function callWorkersAi(userPayload, aiBinding, timeoutMs) {
  let timerId = null;
  try {
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => reject(new Error('workers_ai_timeout')), timeoutMs);
    });
    const aiPromise = aiBinding.run(WORKERS_AI_MODEL, {
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: JSON.stringify(userPayload) },
      ],
      max_tokens: 340,
      temperature: 0.2,
    });
    const res = await Promise.race([aiPromise, timeoutPromise]);
    if (res && typeof res.response === 'object' && res.response !== null) {
      return normalizeJudgment(res.response);
    }
    const rawText =
      typeof res?.response === 'string'
        ? res.response
        : typeof res?.choices?.[0]?.message?.content === 'string'
          ? res.choices[0].message.content
          : '';
    return normalizeJudgment(extractJsonObject(rawText));
  } finally {
    if (timerId !== null) clearTimeout(timerId);
  }
}

export async function onRequestGet(context) {
  const { env } = context;
  const geminiKey = typeof env?.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
  return json({
    status: 'ok',
    engine: 'nuance-pragmatic-judge',
    providers: {
      workersAi: Boolean(env?.AI),
      gemini: Boolean(geminiKey),
    },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const now = Date.now();

  const rate = checkRateLimit(getClientIp(request), now);
  if (!rate.allowed) {
    return json(
      { fallback: true, error: 'rate_limited', retryAfterSec: rate.retryAfterSec },
      429,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  const rawInput = body?.playerInput;
  if (typeof rawInput !== 'string') {
    return json({ error: 'invalid_player_input' }, 400);
  }
  const playerInput = rawInput.trim();
  if (playerInput.length < 1 || playerInput.length > 600) {
    return json({ error: 'invalid_player_input' }, 400);
  }

  const turnRaw = Number(body?.turnNumber);
  const turnNumber = Number.isFinite(turnRaw)
    ? Math.min(20, Math.max(1, Math.round(turnRaw)))
    : 1;

  const expectedKeywords = Array.isArray(body?.expectedKeywords)
    ? body.expectedKeywords
        .filter((k) => typeof k === 'string')
        .map((k) => clampStr(k, 80))
        .filter(Boolean)
        .slice(0, 20)
    : [];

  const userPayload = {
    campaignId: clampStr(body?.campaignId, 120) || 'custom',
    turnNumber,
    npcLine: clampStr(body?.npcLine, 800),
    culturalTrapRubric: clampStr(body?.culturalTrapRubric, 1000),
    expectedKeywords,
    playerInput,
    targetLanguage: clampStr(body?.targetLanguage, 60) || undefined,
  };

  const geminiKey = typeof env?.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
  const hasAi = Boolean(env?.AI && typeof env.AI.run === 'function');

  if (!geminiKey && !hasAi) {
    return json({ fallback: true, error: 'llm_unavailable' }, 503);
  }

  const startedAt = Date.now();
  if (geminiKey) {
    try {
      const verdict = await callGemini(userPayload, geminiKey, PROVIDER_TIMEOUT_MS);
      if (verdict) {
        return json({ ...verdict, latencyMs: Math.max(1, Date.now() - startedAt) }, 200);
      }
    } catch {
      // Fall through to Workers AI if remaining budget allows, else 503.
    }
  }

  const elapsed = Date.now() - startedAt;
  if (hasAi && (!geminiKey || elapsed < 1200)) {
    const remainingBudget = geminiKey
      ? Math.max(1500, PROVIDER_TIMEOUT_MS - elapsed)
      : PROVIDER_TIMEOUT_MS;
    try {
      const verdict = await callWorkersAi(userPayload, env.AI, remainingBudget);
      if (verdict) {
        return json({ ...verdict, latencyMs: Math.max(1, Date.now() - startedAt) }, 200);
      }
    } catch {
      // Fall through to 503 fallback.
    }
  }

  return json({ fallback: true, error: 'llm_unavailable' }, 503);
}
