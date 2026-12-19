/**
 * Tò He — Live Nuance Sculptor API (/api/sculpt).
 *
 * POST /api/sculpt
 * Body: { inputText: string, targetLang: 'en'|'kr'|'jp'|'fr'|'cn'|'ru', context?: string }
 *
 * Dùng Cloudflare Workers AI (@cf/meta/llama-3.1-8b-instruct-fast, hoặc Gemini Flash nếu có secret)
 * để "nặn" BẤT KỲ câu nói đời thực nào của sinh viên/BGK qua 5 bậc sắc thái CEFR A2 → C2
 * kèm X-Quang bẫy văn hóa (dùng với ai, rủi ro mất thể diện, bí quyết bản ngữ).
 * Trả 503 { fallback: true } nếu offline để client dùng bộ engine cục bộ không gián đoạn.
 */

const WORKERS_AI_PRIMARY = '@cf/meta/llama-3.1-8b-instruct-fast';
const WORKERS_AI_FALLBACK = '@cf/meta/llama-3.1-8b-instruct';
const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const TIMEOUT_MS = 9500;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 25;

const LANG_META = {
  en: { name: 'English', scriptRule: 'natural English ONLY (never Vietnamese)', readingHint: 'IPA pronunciation hint' },
  kr: { name: 'Korean', scriptRule: 'Korean Hangul script ONLY (한글, never Vietnamese)', readingHint: 'Korean romanization (e.g. joesonghamnida)' },
  jp: { name: 'Japanese', scriptRule: 'Japanese Kanji/Kana script ONLY (日本語, never Vietnamese)', readingHint: 'Romaji reading (e.g. sumimasen)' },
  fr: { name: 'French', scriptRule: 'natural French ONLY (Français, never Vietnamese)', readingHint: 'Pronunciation / liaison tip' },
  cn: { name: 'Mandarin Chinese', scriptRule: 'Simplified Chinese Hanzi ONLY (简体中文, never Vietnamese)', readingHint: 'Pinyin with tone marks' },
  ru: { name: 'Russian', scriptRule: 'Russian Cyrillic script ONLY (Русский, never Vietnamese)', readingHint: 'Latin transliteration' },
};

const LEVELS = ['A2', 'B1', 'B2', 'C1', 'C2'];
const ipBuckets = new Map();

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

function clampStr(v, max) {
  if (typeof v !== 'string') return '';
  return v.trim().slice(0, max);
}

function checkRateLimit(ip, now) {
  const bucket = ipBuckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    if (ipBuckets.size > 500) ipBuckets.clear();
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true };
  }
  if (bucket.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  bucket.count += 1;
  return { allowed: true };
}

function extractJsonObject(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function normalizeSculptResponse(parsed, inputText, targetLang) {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.levels)) return null;
  const byLevel = new Map();
  for (const item of parsed.levels) {
    if (!item || typeof item !== 'object') continue;
    const lv = String(item.level || '').toUpperCase().trim();
    if (!LEVELS.includes(lv)) continue;
    const text = clampStr(item.text, 280);
    if (!text) continue;
    const riskRaw = String(item.riskLevel || 'safe').toLowerCase();
    const riskLevel =
      riskRaw === 'danger' || riskRaw === 'caution' || riskRaw === 'safe' ? riskRaw : 'safe';
    byLevel.set(lv, {
      level: lv,
      text,
      reading: clampStr(item.reading, 220),
      literalVi: clampStr(item.literalVi, 180) || 'Diễn đạt tương ứng theo sắc thái ' + lv,
      audience: clampStr(item.audience, 90) || (lv === 'A2' ? 'Bạn bè thân thiết' : lv === 'C2' ? 'Giáo sư / Đối tác cấp cao' : 'Đồng nghiệp / Giảng đường'),
      riskLevel,
      riskNote: clampStr(item.riskNote, 200) || 'Cần chọn đúng người nghe để tránh lệch sắc thái.',
      craftTip: clampStr(item.craftTip, 220) || 'Chú ý lớp đệm lịch sự và khoảng cách xã hội.',
    });
  }

  if (byLevel.size < 4) return null;

  // Fill any missing level safely from nearest neighbor so UI always has 5 crisp tiers
  const ordered = [];
  for (let i = 0; i < LEVELS.length; i += 1) {
    const lv = LEVELS[i];
    const hit = byLevel.get(lv) ?? ordered[ordered.length - 1] ?? Array.from(byLevel.values())[0];
    ordered.push({ ...hit, level: lv });
  }

  return {
    sourceInput: inputText,
    targetLang,
    scenarioTitle: clampStr(parsed.scenarioTitle, 90) || 'Nặn sắc thái giao tiếp đời thực',
    culturalTrapSummary:
      clampStr(parsed.culturalTrapSummary, 240) ||
      'Cùng một ý nhưng cách chọn kính ngữ và lớp đệm quyết định việc giữ thể diện giao tiếp.',
    levels: ordered,
    mode: 'llm',
  };
}

function buildSystemPrompt(langKey) {
  const meta = LANG_META[langKey] || LANG_META.en;
  return [
    'You are "To He", a cross-cultural pragmatics coach for Vietnamese students (Festival).',
    `Translate the user's intention into 5 distinct pragmatic register sentences in ${meta.name}: A2, B1, B2, C1, C2.`,
    `CRITICAL: Every "text" MUST be written in ${meta.scriptRule}. NEVER write Vietnamese in "text". Write "literalVi", "audience", "riskNote", "craftTip" in concise Vietnamese.`,
    'Return ONLY valid JSON matching this exact 5-tier structure:',
    '{',
    '  "scenarioTitle": "Short Vietnamese title",',
    '  "culturalTrapSummary": "1 concise Vietnamese sentence about the cultural trap",',
    '  "levels": [',
    `    {"level":"A2","text":"(${meta.name} blunt/casual)","reading":"phonetic","literalVi":"VI","audience":"Bạn thân","riskLevel":"danger","riskNote":"VI","craftTip":"VI"},`,
    `    {"level":"B1","text":"(${meta.name} plain everyday)","reading":"phonetic","literalVi":"VI","audience":"Bạn học","riskLevel":"caution","riskNote":"VI","craftTip":"VI"},`,
    `    {"level":"B2","text":"(${meta.name} polite classmate/work)","reading":"phonetic","literalVi":"VI","audience":"Đồng nghiệp","riskLevel":"safe","riskNote":"VI","craftTip":"VI"},`,
    `    {"level":"C1","text":"(${meta.name} tactful face-saving)","reading":"phonetic","literalVi":"VI","audience":"Giảng viên / Tiền bối","riskLevel":"safe","riskNote":"VI","craftTip":"VI"},`,
    `    {"level":"C2","text":"(${meta.name} formal academic/executive)","reading":"phonetic","literalVi":"VI","audience":"Giáo sư / Đối tác","riskLevel":"safe","riskNote":"VI","craftTip":"VI"}`,
    '  ]',
    '}',
  ].join('\n');
}

async function runWorkersModel(model, prompt, userText, aiBinding, timeoutMs) {
  let timer = null;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
    });
    const run = aiBinding.run(model, {
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: userText },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 1400,
      temperature: 0.2,
    });
    const res = await Promise.race([run, timeout]);
    if (res && typeof res.response === 'object' && res.response !== null) return res.response;
    const rawText =
      typeof res?.response === 'string'
        ? res.response
        : typeof res?.choices?.[0]?.message?.content === 'string'
          ? res.choices[0].message.content
          : '';
    return extractJsonObject(rawText);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

async function callWorkersAi(prompt, userText, aiBinding) {
  try {
    const primary = await runWorkersModel(WORKERS_AI_PRIMARY, prompt, userText, aiBinding, 8500);
    if (primary) return primary;
  } catch {
    // fallback to fast 8B model
  }
  return runWorkersModel(WORKERS_AI_FALLBACK, prompt, userText, aiBinding, 5500);
}

async function callGemini(prompt, userText, apiKey) {
  const res = await fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: prompt }] },
      contents: [{ role: 'user', parts: [{ text: userText }] }],
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 1100,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return extractJsonObject(data?.candidates?.[0]?.content?.parts?.[0]?.text || '');
}

export async function onRequestGet(context) {
  const { env } = context;
  return json({
    status: 'ok',
    engine: 'tohe-live-nuance-sculptor',
    providers: {
      workersAi: Boolean(env?.AI),
      gemini: Boolean(env?.GEMINI_API_KEY),
    },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';
  const rate = checkRateLimit(ip, Date.now());
  if (!rate.allowed) {
    return json({ fallback: true, error: 'rate_limited' }, 429);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  const inputText = clampStr(body?.inputText, 280);
  if (inputText.length < 2) {
    return json({ error: 'input_too_short' }, 400);
  }

  const targetLang = LANG_META[body?.targetLang] ? body.targetLang : 'en';
  const contextNote = clampStr(body?.context, 140);
  const userMessage = contextNote
    ? `Sentence / intention: "${inputText}"\nContext / listener: ${contextNote}`
    : `Sentence / intention: "${inputText}"`;

  const geminiKey = typeof env?.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
  const hasAi = Boolean(env?.AI && typeof env.AI.run === 'function');
  if (!geminiKey && !hasAi) {
    return json({ fallback: true, error: 'llm_unavailable' }, 503);
  }

  const systemPrompt = buildSystemPrompt(targetLang);
  const startedAt = Date.now();

  if (geminiKey) {
    try {
      const raw = await callGemini(systemPrompt, userMessage, geminiKey);
      const norm = normalizeSculptResponse(raw, inputText, targetLang);
      if (norm) return json({ ...norm, latencyMs: Math.max(1, Date.now() - startedAt) }, 200);
    } catch {
      // fall through to Workers AI
    }
  }

  if (hasAi) {
    try {
      const raw = await callWorkersAi(systemPrompt, userMessage, env.AI);
      const norm = normalizeSculptResponse(raw, inputText, targetLang);
      if (norm) return json({ ...norm, latencyMs: Math.max(1, Date.now() - startedAt) }, 200);
    } catch {
      // fall through to 503 fallback
    }
  }

  return json({ fallback: true, error: 'llm_unavailable' }, 503);
}
