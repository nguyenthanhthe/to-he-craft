'use client';

/**
 * Festival Voice Pronunciation Coach (`voiceCoach.ts`).
 *
 * Uses native browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`)
 * across all 7 languages (`en, kr, jp, fr, cn, ru, vi`) with zero external API keys,
 * paired with a forgiving Unicode-aware fuzzy pronunciation scorer so kids & learners
 * can speak a greeting aloud to earn the golden "Giọng Bản Ngữ" medal.
 */
import type { GameLangId } from '@/game/data/lexicon';

export const RECOGNITION_LOCALES: Record<GameLangId, string> = {
  en: 'en-US',
  kr: 'ko-KR',
  jp: 'ja-JP',
  fr: 'fr-FR',
  cn: 'zh-CN',
  ru: 'ru-RU',
  vi: 'vi-VN',
};

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isVoiceRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

function normalizePhrase(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLatinDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .normalize('NFC');
}

function bigrams(str: string): Set<string> {
  const clean = str.replace(/\s+/g, '');
  const out = new Set<string>();
  if (clean.length <= 1) {
    if (clean.length === 1) out.add(clean);
    return out;
  }
  for (let i = 0; i < clean.length - 1; i += 1) {
    out.add(clean.slice(i, i + 2));
  }
  return out;
}

function diceSimilarity(a: string, b: string): number {
  const bgA = bigrams(a);
  const bgB = bigrams(b);
  if (bgA.size === 0 || bgB.size === 0) return 0;
  let hits = 0;
  for (const g of bgA) {
    if (bgB.has(g)) hits += 1;
  }
  return (2 * hits) / (bgA.size + bgB.size);
}

export interface SpokenMatchResult {
  matched: boolean;
  score: number;
  transcript: string;
}

/**
 * Pure, forgiving pronunciation match scorer across Latin, Cyrillic, Vietnamese,
 * Korean Hangul, Japanese Kana/Kanji, and Mandarin Hanzi.
 */
export function scoreSpokenMatch(
  transcript: string,
  targetNative: string,
  targetPhonetic = '',
): SpokenMatchResult {
  const spoken = normalizePhrase(transcript);
  if (!spoken) return { matched: false, score: 0, transcript: '' };

  const target = normalizePhrase(targetNative);
  const phonetic = normalizePhrase(targetPhonetic);

  const candidates = [target, stripLatinDiacritics(target)];
  if (phonetic) {
    candidates.push(phonetic, stripLatinDiacritics(phonetic));
  }

  const spokenVariants = [spoken, stripLatinDiacritics(spoken)];

  let best = 0;
  for (const sv of spokenVariants) {
    const svTokens = sv.split(' ').filter((w) => w.length >= 2);
    for (const cv of candidates) {
      if (!cv) continue;
      if (sv === cv || sv.includes(cv)) {
        best = Math.max(best, 0.94);
      } else if (cv.includes(sv) && sv.length >= 2) {
        const coverage = sv.length / Math.max(1, cv.length);
        if (coverage >= 0.35 || sv.length >= 4) {
          best = Math.max(best, Math.min(0.9, 0.45 + coverage * 0.5));
        }
      }
      best = Math.max(best, diceSimilarity(sv, cv));

      const cvTokens = cv.split(' ').filter((w) => w.length >= 2);
      if (svTokens.length > 0 && cvTokens.length > 0) {
        let tokenHits = 0;
        for (const st of svTokens) {
          if (cvTokens.some((ct) => ct === st || ct.includes(st) || st.includes(ct))) {
            tokenHits += 1;
          }
        }
        const tokenRatio = tokenHits / Math.max(1, Math.min(svTokens.length, cvTokens.length));
        best = Math.max(best, tokenRatio * 0.85);
      }
    }
  }

  const score = Math.round(Math.max(0, Math.min(1, best)) * 100);
  // Forgiving learner threshold (36% similarity or any clear spoken keyword match)
  return {
    matched: score >= 36,
    score,
    transcript: transcript.trim(),
  };
}

export interface VoiceListenHandle {
  /** Gracefully stops capture (may still emit final buffered transcript). */
  stop: () => void;
  /** Immediately aborts recognition and discards all pending callbacks/results. */
  cancel: () => void;
}

export function startVoiceListen(
  lang: GameLangId,
  callbacks: {
    onTranscript: (transcript: string) => void;
    onError: (reason: 'unsupported' | 'permission' | 'no-speech' | 'aborted') => void;
    onEnd: () => void;
  },
): VoiceListenHandle {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('unsupported');
    callbacks.onEnd();
    return { stop: () => {}, cancel: () => {} };
  }

  const rec = new Ctor();
  rec.lang = RECOGNITION_LOCALES[lang];
  rec.interimResults = false;
  rec.maxAlternatives = 3;
  rec.continuous = false;

  let finished = false;
  let cancelled = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    if (!cancelled) callbacks.onEnd();
  };

  rec.onresult = (ev) => {
    if (cancelled || finished) return;
    const alts: string[] = [];
    for (let i = 0; i < ev.results.length; i += 1) {
      const res = ev.results[i];
      for (let j = 0; j < res.length; j += 1) {
        if (res[j]?.transcript) alts.push(res[j].transcript);
      }
    }
    const joined = alts.join(' ').trim();
    if (joined) callbacks.onTranscript(joined);
    finish();
  };

  rec.onerror = (ev) => {
    if (cancelled || finished) return;
    const code = ev?.error ?? '';
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      callbacks.onError('permission');
    } else if (code === 'no-speech') {
      callbacks.onError('no-speech');
    } else {
      callbacks.onError('aborted');
    }
    finish();
  };

  rec.onend = finish;

  try {
    rec.start();
  } catch {
    callbacks.onError('aborted');
    finish();
  }

  return {
    stop: () => {
      try {
        rec.stop();
      } catch {}
    },
    cancel: () => {
      cancelled = true;
      finished = true;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {}
    },
  };
}
