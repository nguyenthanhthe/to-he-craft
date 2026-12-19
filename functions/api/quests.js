/**
 * Tò He — Playable & Shareable AI Quest Studio (/api/quests).
 *
 * GET  /api/quests?id=...  -> lấy 1 quest theo ID hoặc 12 quest công khai mới nhất.
 * POST /api/quests         -> action 'save' (lưu D1 + link chia sẻ) hoặc
 *                             action 'generate' (sinh kịch bản 4 lượt qua Gemini / Workers AI,
 *                             trả 503 { fallback: true } nếu không khả dụng).
 */

const VALID_LANGUAGES = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru']);
const VALID_DIFFICULTIES = new Set(['Dễ thở', 'Khó nhằn', 'Ác mộng Văn hóa']);
const VALID_EMOTIONS = new Set([
  'neutral',
  'happy',
  'impressed',
  'awkward',
  'shocked',
  'angry',
]);
const CARD_THEMES = ['red', 'blue', 'amber'];
const CHOICE_CODES = ['A', 'B', 'C'];

const LANGUAGE_META = {
  fr: {
    code: 'FR',
    label: 'Tiếng Pháp (Français)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Pháp',
    defaultNpc: 'GS. Laurent Moreau',
    defaultRole: 'Giáo sư thỉnh giảng tại Khoa Pháp Festival',
    location: 'Giảng đường Khoa Pháp C1-C5 · Festival',
  },
  kr: {
    code: 'KR',
    label: 'Tiếng Hàn (Korean)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Hàn Quốc',
    defaultNpc: 'Trưởng phòng Park Jin-woo',
    defaultRole: 'Quản lý doanh nghiệp đối tác Hàn Quốc',
    location: 'Không gian giao lưu doanh nghiệp Việt - Hàn',
  },
  jp: {
    code: 'JP',
    label: 'Tiếng Nhật (Japanese)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Nhật Bản',
    defaultNpc: 'GS. Kenji Sato',
    defaultRole: 'Trưởng đoàn trao đổi học thuật ĐH Waseda',
    location: 'Không gian văn hóa Hồ Đình · Festival',
  },
  en: {
    code: 'EN',
    label: 'Tiếng Anh Học thuật (Academic English)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Anh',
    defaultNpc: 'Alex Mercer',
    defaultRole: 'Sinh viên trao đổi quốc tế · Nhóm đồ án liên văn hóa',
    location: 'Không gian tự học Homies A2 · Festival',
  },
  cn: {
    code: 'CN',
    label: 'Tiếng Trung (Mandarin Chinese)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Trung Quốc',
    defaultNpc: 'Lâm Tiểu Vũ (Lin Xiaoyu)',
    defaultRole: 'Đại diện CLB Giao lưu Văn hóa Bắc Kinh - Hà Nội',
    location: 'Không gian giao lưu quốc tế · Festival',
  },
  ru: {
    code: 'RU',
    label: 'Tiếng Nga (Russian)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Nga',
    defaultNpc: 'TS. Elena Petrova',
    defaultRole: 'Giảng viên trao đổi ngôn ngữ Nga tại Festival',
    location: 'Phòng Hội thảo Khoa Nga · Festival',
  },
};

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 20;
const GENERATION_TIMEOUT_MS = 7500;
const MAX_PAYLOAD_CHARS = 40000;
const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const WORKERS_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct';

const ipBuckets = new Map();
const initializedDbs = new WeakSet();

const QUEST_SYSTEM_PROMPT = [
  'You are a cross-cultural pragmatics curriculum designer for Festival-VNU Hanoi students in "To He".',
  'Generate a playable 4-turn pragmatic dialogue quest JSON matching GeneratedCampaignDraft.',
  'Return STRICT JSON ONLY with no markdown fences and no extra prose:',
  '{',
  '  "npcName": "string",',
  '  "npcRole": "string",',
  '  "pedagogicalGoal": "1-2 sentences in Vietnamese",',
  '  "turns": [',
  '    {',
  '      "turnNumber": 1,',
  '      "phaseTitle": "Luot 01 · ...",',
  '      "speakerName": "string",',
  '      "locationBadge": "string",',
  '      "situationContext": "Vietnamese context",',
  '      "npcLine": "NPC line in target language",',
  '      "npcTranslation": "Vietnamese translation",',
  '      "trapName": "short Vietnamese trap label",',
  '      "culturalTrapRubric": "Vietnamese pragmatic rubric",',
  '      "expectedKeywords": ["kw1", "kw2", "kw3"],',
  '      "cards": [',
  '        {',
  '          "choiceCode": "A",',
  '          "colorTheme": "red",',
  '          "label": "Phuong an A · ...",',
  '          "responseText": "blunt/rude target language response",',
  '          "vietnameseSubtext": "Vietnamese gloss",',
  '          "clarityDelta": 5,',
  '          "vibeDelta": -25,',
  '          "npcEmotion": "angry",',
  '          "npcReply": "NPC reaction",',
  '          "culturalNoteTitle": "Vietnamese note title",',
  '          "culturalNoteBody": "Vietnamese explanation"',
  '        },',
  '        { "choiceCode": "B", "colorTheme": "blue", "...": "polite-basic (+10 clarity, +8 vibe, neutral)" },',
  '        { "choiceCode": "C", "colorTheme": "amber", "...": "nuanced mastery (+22 clarity, +24 vibe, impressed)" }',
  '      ]',
  '    }',
  '  ]',
  '}',
  'Rules: turns MUST have length 4 (turnNumber 1..4). Each turn MUST have exactly 3 cards (A/red, B/blue, C/amber).',
  'npcEmotion must be one of neutral|happy|impressed|awkward|shocked|angry.',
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

function clampInt(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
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

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS custom_quests (id TEXT PRIMARY KEY, title TEXT NOT NULL, language_key TEXT NOT NULL, payload TEXT NOT NULL, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_custom_quests_created ON custom_quests(created_at DESC)',
    )
    .run();
  initializedDbs.add(db);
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

function validateSavedQuestPayload(raw, fallbackTitle, fallbackLang) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const title = clampStr(fallbackTitle || raw.title || raw.topic || raw.questTitle, 120);
  const rawLang = clampStr(
    fallbackLang || raw.languageKey || raw.languageCode || 'en',
    16,
  ).toLowerCase();
  const languageKey = VALID_LANGUAGES.has(rawLang) ? rawLang : null;

  if (!title || !languageKey) return null;
  if (!Array.isArray(raw.turns) || raw.turns.length !== 4) return null;

  for (const turn of raw.turns) {
    if (!turn || typeof turn !== 'object') return null;
    if (!clampStr(turn.npcLine, 600)) return null;
    if (!Array.isArray(turn.cards) || turn.cards.length !== 3) return null;
    for (const card of turn.cards) {
      if (!card || typeof card !== 'object') return null;
      if (!clampStr(card.responseText, 500)) return null;
      if (!Number.isFinite(Number(card.clarityDelta)) || !Number.isFinite(Number(card.vibeDelta))) {
        return null;
      }
      const emotion = typeof card.npcEmotion === 'string' ? card.npcEmotion.trim().toLowerCase() : '';
      if (!VALID_EMOTIONS.has(emotion)) return null;
    }
  }

  return { title, languageKey };
}

function normalizeGeneratedDraft(rawObj, topic, languageKey, difficulty, elapsedMs) {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return null;
  if (!Array.isArray(rawObj.turns) || rawObj.turns.length !== 4) return null;

  const meta = LANGUAGE_META[languageKey] || LANGUAGE_META.en;
  const npcName = clampStr(rawObj.npcName, 80) || meta.defaultNpc;
  const npcRole = clampStr(rawObj.npcRole, 120) || meta.defaultRole;
  const pedagogicalGoal =
    clampStr(rawObj.pedagogicalGoal, 360) ||
    `Rèn luyện phản xạ ngữ dụng và tránh bẫy giao tiếp liên văn hóa trong tình huống "${topic}".`;

  const turns = [];
  for (let i = 0; i < 4; i += 1) {
    const rawTurn = rawObj.turns[i];
    if (!rawTurn || typeof rawTurn !== 'object') return null;
    if (!Array.isArray(rawTurn.cards) || rawTurn.cards.length !== 3) return null;

    const npcLine = clampStr(rawTurn.npcLine, 480);
    if (!npcLine) return null;

    const cards = [];
    for (let c = 0; c < 3; c += 1) {
      const rawCard = rawTurn.cards[c];
      if (!rawCard || typeof rawCard !== 'object') return null;

      const responseText = clampStr(rawCard.responseText, 400);
      if (!responseText) return null;

      const clarityNum = Number(rawCard.clarityDelta);
      const vibeNum = Number(rawCard.vibeDelta);
      if (!Number.isFinite(clarityNum) || !Number.isFinite(vibeNum)) return null;

      const rawEmotion =
        typeof rawCard.npcEmotion === 'string' ? rawCard.npcEmotion.trim().toLowerCase() : '';
      if (!VALID_EMOTIONS.has(rawEmotion)) return null;

      const choiceCode = CHOICE_CODES[c];
      const colorTheme = CARD_THEMES[c];

      cards.push({
        id: `${languageKey}-t${i + 1}-${choiceCode.toLowerCase()}`,
        choiceCode,
        colorTheme,
        label: clampStr(rawCard.label, 80) || `Phương án ${choiceCode}`,
        responseText,
        vietnameseSubtext: clampStr(rawCard.vietnameseSubtext, 220) || responseText,
        clarityDelta: clampInt(clarityNum, -35, 25, 0),
        vibeDelta: clampInt(vibeNum, -45, 30, 0),
        npcEmotion: rawEmotion,
        npcReply:
          clampStr(rawCard.npcReply, 260) ||
          '(Đối phương phản hồi theo sắc thái câu trả lời của bạn.)',
        culturalNoteTitle: clampStr(rawCard.culturalNoteTitle, 90) || 'Ghi chú ngữ dụng',
        culturalNoteBody:
          clampStr(rawCard.culturalNoteBody, 360) ||
          'Lưu ý cách điều chỉnh mức độ lịch sự và ngữ cảnh giao tiếp.',
      });
    }

    const expectedKeywords = Array.isArray(rawTurn.expectedKeywords)
      ? rawTurn.expectedKeywords
          .filter((k) => typeof k === 'string')
          .map((k) => clampStr(k, 80))
          .filter(Boolean)
          .slice(0, 8)
      : [];

    turns.push({
      turnNumber: i + 1,
      phaseTitle: clampStr(rawTurn.phaseTitle, 100) || `Lượt 0${i + 1}`,
      speakerName: clampStr(rawTurn.speakerName, 80) || npcName,
      locationBadge: clampStr(rawTurn.locationBadge, 100) || meta.location,
      situationContext:
        clampStr(rawTurn.situationContext, 320) || `Bối cảnh: "${topic}".`,
      npcLine,
      npcTranslation: clampStr(rawTurn.npcTranslation, 360) || npcLine,
      trapName: clampStr(rawTurn.trapName, 120) || 'Bẫy sắc thái văn hóa',
      culturalTrapRubric:
        clampStr(rawTurn.culturalTrapRubric, 360) || pedagogicalGoal,
      expectedKeywords,
      cards,
    });
  }

  return {
    id: `llm-${languageKey}-${crypto.randomUUID().slice(0, 8)}`,
    topic,
    languageKey,
    languageCode: meta.code,
    languageLabel: meta.label,
    facultyLabel: meta.faculty,
    difficulty,
    npcName,
    npcRole,
    pedagogicalGoal,
    generatedInMs: Math.max(1, Math.round(elapsedMs)),
    turns,
  };
}

async function generateWithGemini(userPrompt, apiKey, timeoutMs) {
  const response = await fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: QUEST_SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(userPrompt) }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 2800,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
  });
  if (!response.ok) return null;
  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return extractJsonObject(rawText);
}

async function generateWithWorkersAi(userPrompt, aiBinding, timeoutMs) {
  let timerId = null;
  try {
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => reject(new Error('workers_ai_timeout')), timeoutMs);
    });
    const aiPromise = aiBinding.run(WORKERS_AI_MODEL, {
      messages: [
        { role: 'system', content: QUEST_SYSTEM_PROMPT },
        { role: 'user', content: JSON.stringify(userPrompt) },
      ],
      max_tokens: 2400,
      temperature: 0.35,
    });
    const res = await Promise.race([aiPromise, timeoutPromise]);
    if (res && typeof res.response === 'object' && res.response !== null) {
      return res.response;
    }
    const rawText =
      typeof res?.response === 'string'
        ? res.response
        : typeof res?.choices?.[0]?.message?.content === 'string'
          ? res.choices[0].message.content
          : '';
    return extractJsonObject(rawText);
  } finally {
    if (timerId !== null) clearTimeout(timerId);
  }
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const url = new URL(request.url);
  const idParam = url.searchParams.get('id');

  try {
    await ensureSchema(env.ROOMS);

    if (idParam !== null) {
      const id = clampStr(idParam, 64);
      if (!id || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
        return json({ ok: false, error: 'invalid_id' }, 400);
      }

      const row = await env.ROOMS.prepare(
        'SELECT id, title, language_key, payload, created_at FROM custom_quests WHERE id = ?1',
      )
        .bind(id)
        .first();

      if (!row) {
        return json({ ok: false, error: 'not_found' }, 404);
      }

      let payload = null;
      try {
        payload = JSON.parse(row.payload);
      } catch {
        payload = null;
      }

      return json({
        ok: true,
        quest: {
          id: row.id,
          title: row.title,
          languageKey: row.language_key,
          createdAt: Number(row.created_at) || 0,
          payload,
        },
      });
    }

    const res = await env.ROOMS.prepare(
      'SELECT id, title, language_key, created_at FROM custom_quests ORDER BY created_at DESC LIMIT 12',
    ).all();
    const rows = Array.isArray(res?.results) ? res.results : [];
    const quests = rows.map((row) => ({
      id: row.id,
      title: row.title,
      languageKey: row.language_key,
      createdAt: Number(row.created_at) || 0,
    }));

    return json({ ok: true, quests });
  } catch {
    return json({ ok: false, error: 'quests_query_failed' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const now = Date.now();

  const rate = checkRateLimit(getClientIp(request), now);
  if (!rate.allowed) {
    return json(
      { ok: false, fallback: true, error: 'rate_limited', retryAfterSec: rate.retryAfterSec },
      429,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const action = clampStr(body?.action, 16).toLowerCase();

  if (action === 'save') {
    if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

    const rawQuest = body?.quest || body?.payload || body?.campaign;
    const validated = validateSavedQuestPayload(rawQuest, body?.title, body?.languageKey);
    if (!validated) {
      return json({ ok: false, error: 'invalid_quest_payload' }, 400);
    }

    const id = `q-${crypto.randomUUID().slice(0, 12)}`;
    const storedObject = {
      ...rawQuest,
      id,
      title: rawQuest.title || validated.title,
      languageKey: rawQuest.languageKey || validated.languageKey,
    };
    const serialized = JSON.stringify(storedObject);

    if (serialized.length > MAX_PAYLOAD_CHARS) {
      return json({ ok: false, error: 'payload_too_large' }, 413);
    }

    try {
      await ensureSchema(env.ROOMS);
      await env.ROOMS.prepare(
        'INSERT INTO custom_quests (id, title, language_key, payload, created_at) VALUES (?1, ?2, ?3, ?4, ?5)',
      )
        .bind(id, validated.title, validated.languageKey, serialized, now)
        .run();

      const origin = new URL(request.url).origin;
      const shareUrl = `${origin}/?quest=${encodeURIComponent(id)}`;
      return json({ ok: true, id, shareUrl });
    } catch {
      return json({ ok: false, error: 'quest_save_failed' }, 500);
    }
  }

  if (action === 'generate') {
    const topic = clampStr(body?.topic, 180);
    if (topic.length < 3) {
      return json({ ok: false, error: 'invalid_topic' }, 400);
    }

    const rawLang = clampStr(body?.languageKey, 16).toLowerCase() || 'en';
    const languageKey = VALID_LANGUAGES.has(rawLang) ? rawLang : 'en';

    const rawDiff = clampStr(body?.difficulty, 32);
    const difficulty = VALID_DIFFICULTIES.has(rawDiff) ? rawDiff : 'Khó nhằn';

    const geminiKey = typeof env?.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
    const hasAi = Boolean(env?.AI && typeof env.AI.run === 'function');

    if (!geminiKey && !hasAi) {
      return json({ fallback: true, error: 'llm_unavailable' }, 503);
    }

    const meta = LANGUAGE_META[languageKey] || LANGUAGE_META.en;
    const promptInput = {
      topic,
      languageKey,
      languageLabel: meta.label,
      difficulty,
      defaultNpc: meta.defaultNpc,
      defaultRole: meta.defaultRole,
      location: meta.location,
    };

    const startedAt = Date.now();
    if (geminiKey) {
      try {
        const rawDraft = await generateWithGemini(
          promptInput,
          geminiKey,
          GENERATION_TIMEOUT_MS,
        );
        const draft = normalizeGeneratedDraft(
          rawDraft,
          topic,
          languageKey,
          difficulty,
          Date.now() - startedAt,
        );
        if (draft) {
          return json({ ok: true, draft, mode: 'llm' }, 200);
        }
      } catch {
        // Fall through to Workers AI if budget remains, else 503.
      }
    }

    const elapsed = Date.now() - startedAt;
    if (hasAi && (!geminiKey || elapsed < 3500)) {
      const remainingBudget = geminiKey
        ? Math.max(2500, GENERATION_TIMEOUT_MS - elapsed)
        : GENERATION_TIMEOUT_MS;
      try {
        const rawDraft = await generateWithWorkersAi(
          promptInput,
          env.AI,
          remainingBudget,
        );
        const draft = normalizeGeneratedDraft(
          rawDraft,
          topic,
          languageKey,
          difficulty,
          Date.now() - startedAt,
        );
        if (draft) {
          return json({ ok: true, draft, mode: 'llm' }, 200);
        }
      } catch {
        // Fall through to 503 fallback.
      }
    }

    return json({ fallback: true, error: 'llm_unavailable' }, 503);
  }

  return json({ ok: false, error: 'invalid_action' }, 400);
}
