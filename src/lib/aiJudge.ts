/**
 * TÒ HE (CultureBridge / Festival) — Hybrid AI Pragmatic Judge & <5ms Offline Heuristic
 * 100% Zod-validated input & output contracts. Safe to import on both client and server.
 */

import { z } from 'zod';
import type {
  EvaluateRequest,
  EvaluateResponse,
  NPCEmotion,
} from '@/types/game';
import { getCampaignOrLandmarkById } from '@/data/scenarios';
import { clamp } from '@/lib/utils';

/* ========================== Zod Validation Schemas ========================== */

export const npcEmotionSchema = z.enum([
  'neutral',
  'happy',
  'impressed',
  'awkward',
  'shocked',
  'angry',
]);

export const evaluateRequestSchema = z.object({
  campaignId: z.string().min(1),
  turnNumber: z.number().int().min(1).max(20),
  npcLine: z.string().min(1),
  culturalTrapRubric: z.string().min(1),
  expectedKeywords: z.array(z.string()).default([]),
  playerInput: z.string().min(1).max(600),
});

export const evaluateResponseSchema = z.object({
  clarityDelta: z.number().int().min(-30).max(25),
  vibeDelta: z.number().int().min(-40).max(30),
  npcEmotion: npcEmotionSchema,
  npcReply: z.string().min(1),
  culturalNoteTitle: z.string().min(1),
  culturalNoteBody: z.string().min(1),
  evaluationMode: z.enum(['llm', 'heuristic-offline']),
  matchedKeywords: z.array(z.string()),
});

/* ========================== Normalization Helpers =========================== */

function foldText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

const POLITENESS_CUSHIONS: string[] = [
  // English pragmatic softeners & collaborative frames
  'please',
  'could',
  'would',
  'appreciate',
  'understand',
  'thank',
  'thanks',
  'what if',
  'how about',
  'perhaps',
  'maybe',
  'fair enough',
  'i see',
  'love to',
  'commit',
  'swap',
  'divide and conquer',
  'dropped the ball',
  'honestly',
  'right back at you',
  'fingers crossed',
  'solidarity',
  'bet',
  'guest of honor',
  'seat of honor',
  // Japanese (Honne & Tatemae / Keigo)
  'sumimasen',
  'arigatou',
  'gozaimasu',
  'chotto',
  'kentou',
  'kashikomarimashita',
  'iie',
  'mada mada',
  'sensei',
  'gochisousama',
  'kondo',
  'ogorasete',
  'otsukaresama',
  'sorosoro',
  'kiotsukete',
  'onegaishimasu',
  'sou desu ne',
  'zehi',
  // Chinese & Korean etiquette & slang
  'nǎlǐ',
  'nali',
  'guòjiǎng',
  'guojiang',
  'qǐng',
  'qing',
  'xièxie',
  'xiexie',
  'yyds',
  '666',
  'gānbēi',
  'ganbei',
  'geonbae',
  'daebak',
  'suíyì',
  'suiyi',
  'shàngzuò',
  'shangzuo',
  '哪里',
  '过奖',
  '谢谢',
  '请',
  '干杯',
  '幸会',
  '您好',
  '尽地主之谊',
  '건배',
  '안녕하세요',
  '감사합니다',
  '처음 뵙겠습니다',
  '고생 많으셨어요',
  '대박',
  // French academic pragmatics
  'je ne suis pas tout a fait',
  'pourriez-vous',
  'puis-je',
  'merci',
  'excusez-moi',
  'en un mot',
  'professeur',
  'pudeur',
  // Vietnamese high-context politeness
  'xin phep',
  'da ',
  'da,',
  'cam on',
  'thay',
  'khach quy',
  'thuong toa',
  'nhuong',
  'tang 2',
  'ca phe',
  'tra sua',
  'hoc hoi',
  'hai tay',
  'thap hon',
  'chu nha',
  'qua khen',
];

const RUDE_BLUNT_TRIGGERS: string[] = [
  'terrible idea',
  'impossible',
  'not my fault',
  'your loss',
  'whatever',
  'shut up',
  'stupid',
  'ridicule',
  'vous avez tort',
  'i insist',
  'take my card',
  'no way',
  "you clearly don't understand",
  "you don't understand",
  'standard english',
  'why would you say that',
  'morbid',
  'boss seat',
  'start over',
  'cover for me',
  '90% retention',
];

/* =================== Mandatory <5ms Offline Heuristic Judge ================= */

/**
 * Resilient deterministic pragmatic evaluator (<5ms execution, 0 network dependency).
 * Can be called directly on the client (0ms offline fallback) or by `POST /api/evaluate`.
 */
export function evaluateHeuristic(input: EvaluateRequest): EvaluateResponse {
  const raw = input.playerInput.trim();
  const lower = raw.toLowerCase();
  const folded = foldText(raw);
  const wordCount = raw.split(/\s+/).filter(Boolean).length;

  // Look up turn metadata if available for extra-authentic NPC voice
  const campaign = getCampaignOrLandmarkById(input.campaignId);
  const turn = campaign?.turns.find((t) => t.turnNumber === input.turnNumber);

  // 1. Match expected keywords (case-insensitive + diacritic-insensitive)
  const matchedKeywords: string[] = [];
  for (const kw of input.expectedKeywords) {
    const kwLower = kw.toLowerCase().trim();
    const kwFolded = foldText(kw);
    if (
      (kwLower && lower.includes(kwLower)) ||
      (kwFolded && folded.includes(kwFolded))
    ) {
      matchedKeywords.push(kw);
    }
  }

  // 2. Count politeness cushions
  const matchedPoliteness: string[] = [];
  for (const marker of POLITENESS_CUSHIONS) {
    const mFolded = foldText(marker);
    if (lower.includes(marker.toLowerCase()) || (mFolded && folded.includes(mFolded))) {
      matchedPoliteness.push(marker);
    }
  }

  // 3. Detect rude or blunt triggers
  const hasRudeTrigger =
    RUDE_BLUNT_TRIGGERS.some((t) => lower.includes(t) || folded.includes(foldText(t))) ||
    /^(no|nope|nah|khong|sai roi|khong đời nào)[.!?\s]*$/i.test(raw);

  // 4. Check if player input closely matches one of the turn's pre-authored cards
  if (turn) {
    for (const card of turn.cards) {
      const cardFolded = foldText(card.responseText);
      if (cardFolded && (folded === cardFolded || (folded.length > 18 && cardFolded.includes(folded)))) {
        return {
          clarityDelta: clamp(Math.round(card.clarityDelta), -30, 25),
          vibeDelta: clamp(Math.round(card.vibeDelta), -40, 30),
          npcEmotion: card.npcEmotion,
          npcReply: card.npcReply,
          culturalNoteTitle: `AI góp ý nhanh · ${card.culturalNoteTitle}`,
          culturalNoteBody: card.culturalNoteBody,
          evaluationMode: 'heuristic-offline',
          matchedKeywords:
            matchedKeywords.length > 0
              ? matchedKeywords
              : turn.expectedKeywords.slice(0, 2),
        };
      }
    }
  }

  // 5. Handle overly short / dismissive input (< 2 words and no CJK/Korean script)
  const hasEastAsianChars = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/.test(raw);
  if ((raw.length < 6 || wordCount < 2) && !hasEastAsianChars) {
    return {
      clarityDelta: -18,
      vibeDelta: -24,
      npcEmotion: 'awkward',
      npcReply:
        '(Đối phương hơi sững lại vì câu trả lời quá cụt lủn, thiếu lớp đệm giao tiếp cần thiết.)',
      culturalNoteTitle: 'Phản xạ quá ngắn — Thiếu lớp đệm ngữ dụng (Pragmatic Cushion)',
      culturalNoteBody: `Trong giao tiếp liên văn hóa, trả lời cụt lủn 1–2 từ dễ bị hiểu nhầm là lạnh nhạt hoặc thiếu tôn trọng. Gợi ý chiến thuật: ${input.culturalTrapRubric}`,
      evaluationMode: 'heuristic-offline',
      matchedKeywords,
    };
  }

  // 6. Handle rude / blunt cultural trap trigger
  if (hasRudeTrigger) {
    const severe = matchedPoliteness.length === 0;
    const clarityDelta = clamp(10, -30, 25);
    const vibeDelta = clamp(severe ? -32 : -20, -40, 30);
    const npcEmotion: NPCEmotion = severe ? 'angry' : 'shocked';
    return {
      clarityDelta,
      vibeDelta,
      npcEmotion,
      npcReply:
        turn?.cards[0]?.npcReply ??
        '(Đối phương biến sắc, không khí trùng xuống rõ rệt — câu nói thẳng thừng của bạn vừa chạm phải lằn ranh văn hóa!)',
      culturalNoteTitle:
        turn?.cards[0]?.culturalNoteTitle ??
        'Chạm lằn ranh văn hóa — Câu nói trực diện gây mất thể diện!',
      culturalNoteBody:
        turn?.cards[0]?.culturalNoteBody ??
        `Câu trả lời tuy rõ ý (Clarity +${clarityDelta}) nhưng lại dùng cách diễn đạt trực diện gây mất thể diện (Vibe ${vibeDelta}). Quy tắc giải mã: ${input.culturalTrapRubric}`,
      evaluationMode: 'heuristic-offline',
      matchedKeywords,
    };
  }

  // 7. Compute pragmatic score from keyword hits + politeness cushions + elaboration length
  const kwScore = matchedKeywords.length * 9;
  const politeScore = Math.min(3, matchedPoliteness.length) * 6;
  const lengthBonus =
    raw.length >= 45 || (hasEastAsianChars && raw.length >= 14)
      ? 7
      : raw.length >= 20 || (hasEastAsianChars && raw.length >= 8)
        ? 4
        : 0;

  const rawClarity = 10 + Math.min(15, Math.round(kwScore * 0.6 + politeScore * 0.4 + lengthBonus));
  const rawVibe = 4 + Math.min(26, Math.round(kwScore * 0.8 + politeScore * 0.7 + lengthBonus));

  const clarityDelta = clamp(rawClarity, -30, 25);
  const vibeDelta = clamp(
    matchedKeywords.length === 0 && matchedPoliteness.length === 0
      ? 6
      : rawVibe,
    -40,
    30,
  );

  // 8. Determine emotion and rich feedback tier
  if (vibeDelta >= 20) {
    const combinedKeywords = Array.from(
      new Set([...matchedKeywords, ...matchedPoliteness.slice(0, 3)]),
    );
    return {
      clarityDelta,
      vibeDelta,
      npcEmotion: 'impressed',
      npcReply:
        turn?.cards[2]?.npcReply ??
        '(Ánh mắt đối phương sáng bừng, gật đầu tâm đắc — pha ứng biến ngoại giao tự do cực kỳ sắc sảo!)',
      culturalNoteTitle:
        'Ứng biến thượng thừa (hệ số 1.5×) — Giải mã sắc bén bẫy văn hóa',
      culturalNoteBody: `Bạn đã hóa giải hoàn hảo bẫy văn hóa bằng cách kết hợp từ khóa ngữ dụng (${
        combinedKeywords.slice(0, 4).join(', ') || 'lịch sự & tinh tế'
      }) với cấu trúc giữ thể diện song phương. ${input.culturalTrapRubric}`,
      evaluationMode: 'heuristic-offline',
      matchedKeywords: combinedKeywords.slice(0, 5),
    };
  }

  if (vibeDelta >= 10) {
    return {
      clarityDelta,
      vibeDelta,
      npcEmotion: 'happy',
      npcReply:
        turn?.cards[1]?.npcReply ??
        '(Đối phương mỉm cười thiện cảm — câu trả lời lịch sự, đúng hướng và giữ được bầu không khí ấm áp.)',
      culturalNoteTitle: 'Phản xạ ngữ dụng tốt — Giữ vững nhịp giao tiếp',
      culturalNoteBody: `Câu trả lời của bạn lịch sự và truyền tải rõ thông điệp. Để đạt mức "Critical Cultural Parry (+25 Vibe)", hãy lồng ghép thêm các từ khóa vàng (${
        input.expectedKeywords.join(', ') || 'nghi thức bản địa'
      }). Bí quyết: ${input.culturalTrapRubric}`,
      evaluationMode: 'heuristic-offline',
      matchedKeywords,
    };
  }

  return {
    clarityDelta: clamp(Math.max(8, clarityDelta - 4), -30, 25),
    vibeDelta: clamp(4, -40, 30),
    npcEmotion: 'neutral',
    npcReply:
      '(Đối phương gật đầu ghi nhận — câu trả lời an toàn nhưng còn hơi sách vở, chưa chạm tới điểm tinh tế văn hóa.)',
    culturalNoteTitle: 'An toàn nhưng chưa giải mã sâu ẩn ý văn hóa',
    culturalNoteBody: `Bạn không mắc lỗi bất lịch sự, nhưng chưa điểm trúng "mật mã văn hóa" của tình huống này. Gợi ý nâng cấp: thử dùng các cụm từ khóa vàng (${
      input.expectedKeywords.join(', ')
    }) — ${input.culturalTrapRubric}`,
    evaluationMode: 'heuristic-offline',
    matchedKeywords,
  };
}

/* ======================== Hybrid LLM + Fallback Judge ======================= */

const SYSTEM_PROMPT = `You are the Pragmatic Cultural Judge for "Tò He" (an AI-assisted multilingual vocabulary nuance and cross-cultural communication web app at Festival-VNU Hanoi).
Evaluate the player's free-form response (playerInput) to the NPC's line (npcLine) against the culturalTrapRubric and expectedKeywords.
Return ONLY a valid JSON object matching this exact schema (no markdown fences, no extra keys):
{
  "clarityDelta": integer from -30 to 25,
  "vibeDelta": integer from -40 to 30,
  "npcEmotion": one of ["neutral", "happy", "impressed", "awkward", "shocked", "angry"],
  "npcReply": "NPC's in-character reaction in target language + brief Vietnamese stage direction",
  "culturalNoteTitle": "Short punchy Vietnamese title summarizing the pragmatic lesson",
  "culturalNoteBody": "2-3 sentences in Vietnamese explaining why the player's phrasing succeeded or triggered a cultural trap",
  "matchedKeywords": ["array", "of", "matched", "keywords"]
}`;

/** Fixed endpoint — never interpolate request data or secrets into the URL (SSRF-safe). */
const GEMINI_JUDGE_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

async function callGeminiJudge(
  input: EvaluateRequest,
  apiKey: string,
  signal: AbortSignal,
): Promise<EvaluateResponse | null> {
  const res = await fetch(GEMINI_JUDGE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: JSON.stringify({
                campaignId: input.campaignId,
                turnNumber: input.turnNumber,
                npcLine: input.npcLine,
                culturalTrapRubric: input.culturalTrapRubric,
                expectedKeywords: input.expectedKeywords,
                playerInput: input.playerInput,
              }),
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const parsedJson = JSON.parse(rawText) as Record<string, unknown>;
  const candidate = {
    ...parsedJson,
    clarityDelta: clamp(Number(parsedJson.clarityDelta ?? 12), -30, 25),
    vibeDelta: clamp(Number(parsedJson.vibeDelta ?? 10), -40, 30),
    evaluationMode: 'llm' as const,
    matchedKeywords: Array.isArray(parsedJson.matchedKeywords)
      ? parsedJson.matchedKeywords.map(String)
      : [],
  };

  const validated = evaluateResponseSchema.safeParse(candidate);
  return validated.success ? validated.data : null;
}

async function callOpenAIJudge(
  input: EvaluateRequest,
  apiKey: string,
  signal: AbortSignal,
): Promise<EvaluateResponse | null> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal,
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: JSON.stringify({
            campaignId: input.campaignId,
            turnNumber: input.turnNumber,
            npcLine: input.npcLine,
            culturalTrapRubric: input.culturalTrapRubric,
            expectedKeywords: input.expectedKeywords,
            playerInput: input.playerInput,
          }),
        },
      ],
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) return null;

  const parsedJson = JSON.parse(rawText) as Record<string, unknown>;
  const candidate = {
    ...parsedJson,
    clarityDelta: clamp(Number(parsedJson.clarityDelta ?? 12), -30, 25),
    vibeDelta: clamp(Number(parsedJson.vibeDelta ?? 10), -40, 30),
    evaluationMode: 'llm' as const,
    matchedKeywords: Array.isArray(parsedJson.matchedKeywords)
      ? parsedJson.matchedKeywords.map(String)
      : [],
  };

  const validated = evaluateResponseSchema.safeParse(candidate);
  return validated.success ? validated.data : null;
}

/**
 * Evaluates a free-form player response using Gemini/OpenAI (with a strict 3.2s AbortController
 * timeout) if API keys are configured, and automatically falls back to `evaluateHeuristic`
 * (<5ms offline) so the game never crashes or hangs.
 */
export async function evaluatePragmaticParry(
  rawInput: unknown,
): Promise<EvaluateResponse> {
  const parsed = evaluateRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new Error(`Invalid EvaluateRequest: ${parsed.error.message}`);
  }
  const input = parsed.data;

  const geminiKey =
    typeof process !== 'undefined' ? process.env?.GEMINI_API_KEY?.trim() : undefined;
  const openAiKey =
    typeof process !== 'undefined' ? process.env?.OPENAI_API_KEY?.trim() : undefined;

  if (geminiKey || openAiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    try {
      if (geminiKey) {
        const llmResult = await callGeminiJudge(input, geminiKey, controller.signal);
        if (llmResult) return llmResult;
      }
      if (openAiKey) {
        const llmResult = await callOpenAIJudge(input, openAiKey, controller.signal);
        if (llmResult) return llmResult;
      }
    } catch {
      // Fall through seamlessly to deterministic offline heuristic
    } finally {
      clearTimeout(timer);
    }
  }

  return evaluateResponseSchema.parse(evaluateHeuristic(input));
}
