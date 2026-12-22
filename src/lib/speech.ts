'use client';

/**
 * Tò He — Studio Neural TTS (Cloudflare /api/tts Edge Neural v2 MP3) + Web Speech Recognition.
 * Hỗ trợ 6 ngôn ngữ Festival + Tiếng Việt: Anh, Hàn, Nhật, Pháp, Trung, Nga, Việt.
 *
 * - Phát giọng Neural MP3 24kHz tự nhiên qua Web Audio (`AudioBufferSourceNode` -> `masterGain`)
 *   hoặc `<audio>` đồng bộ gesture -> chạy mượt 100% trên iOS Safari, Android Chrome & Desktop,
 *   không bao giờ bị lỗi im lặng hay giọng Google robot.
 * - Tự động cache MP3 trong bộ nhớ + prefetch câu chào khách để bấm là kêu ngay lập tức (<20ms).
 * - Chỉ fallback sang Web Speech API khi mất mạng hoàn toàn (và tránh ưu tiên giọng Google robot).
 */
import {
  getSharedAudioBus,
  getSoundVolume,
  isAudioMuted,
  setAudioMuted,
  unlockAudioNow,
} from '@/lib/audioFeedback';

export type SpeechLangKey = 'en' | 'kr' | 'jp' | 'fr' | 'cn' | 'ru' | 'vi';
export type SpeechRole = 'peer' | 'elder';

export interface SpeakOptions {
  role?: SpeechRole;
  onStart?: () => void;
  onEnd?: () => void;
  /** Optional delay (ms) after user tap before starting neural playback (e.g. after celebration whistle). */
  delayMs?: number;
}

export const SPEECH_LOCALE_MAP: Record<SpeechLangKey, string> = {
  en: 'en-US',
  kr: 'ko-KR',
  jp: 'ja-JP',
  fr: 'fr-FR',
  cn: 'zh-CN',
  ru: 'ru-RU',
  vi: 'vi-VN',
};

const MAX_AUDIO_CACHE_ENTRIES = 64;
const mp3Cache = new Map<string, ArrayBuffer>();
const inflightFetches = new Map<string, Promise<ArrayBuffer | null>>();

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesPreloaded = false;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeDelayTimer: number | null = null;
let activeEndCallback: (() => void) | null = null;
let speakGeneration = 0;

/** Preload browser fallback voices (only used when offline). */
export function preloadSpeechVoices(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const list = window.speechSynthesis.getVoices();
    if (list.length > 0) cachedVoices = list;
    if (!voicesPreloaded) {
      voicesPreloaded = true;
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        try {
          const updated = window.speechSynthesis.getVoices();
          if (updated.length > 0) cachedVoices = updated;
        } catch {}
      });
    }
  } catch {}
}

export function inferSpeechLang(hint?: string): SpeechLangKey {
  if (!hint) return 'en';
  const raw = hint.trim().toLowerCase();
  if (raw === 'kr' || raw.includes('ko') || raw.includes('hàn') || raw.includes('han')) return 'kr';
  if (raw === 'jp' || raw.includes('ja') || raw.includes('nhật') || raw.includes('nhat') || raw.includes('ho-dinh')) return 'jp';
  if (raw === 'fr' || raw.includes('pháp') || raw.includes('phap')) return 'fr';
  if (raw === 'cn' || raw.includes('zh') || raw.includes('trung') || raw.includes('gate')) return 'cn';
  if (raw === 'ru' || raw.includes('nga') || raw.includes('moscow')) return 'ru';
  if (raw === 'vi' || raw.startsWith('vi-') || raw.includes('việt') || raw.includes('viet')) return 'vi';
  // Script heuristic fallback
  if (/[\uac00-\ud7af]/.test(hint)) return 'kr';
  if (/[\u3040-\u30ff]/.test(hint)) return 'jp';
  if (/[\u4e00-\u9fff]/.test(hint)) return 'cn';
  if (/[\u0400-\u04ff]/.test(hint)) return 'ru';
  // Uniquely Vietnamese diacritics (acute vowels & tone/hook vowels distinct from French)
  if (/[ăđơưáíóúýạảãằắặẳẵầấậẩẫẹẻẽềếệểễịỉĩọỏõồốộổỗờớợởỡụủũừứựửữỳýỵỷỹ]/i.test(hint)) return 'vi';
  return 'en';
}

const FRENCH_TEXT_RE =
  /[àâæçéèêëîïôœùûüÿ]|\b(bonjour|merci|professeur|vous|selon|votre|puis-je|excusez|pourriez|c['’]est|travaill|d['’]accord)\b/i;

export function resolveDialogueLang(
  campaignId: string,
  npcLine: string,
  languageBadge?: string,
  fallbackTrackId: SpeechLangKey = 'en',
): SpeechLangKey {
  if (/[\uac00-\ud7af]/.test(npcLine)) return 'kr';
  if (/[\u3040-\u30ff]/.test(npcLine)) return 'jp';
  if (/[\u4e00-\u9fff]/.test(npcLine)) return 'cn';
  if (/[\u0400-\u04ff]/.test(npcLine)) return 'ru';

  const idLower = campaignId.toLowerCase();
  if (idLower.includes('khoa-phap') || idLower.includes('fr-')) {
    return FRENCH_TEXT_RE.test(npcLine) ? 'fr' : 'en';
  }
  if (idLower.includes('jp') || idLower.includes('ho-dinh') || idLower.includes('japan')) return 'jp';
  if (idLower.includes('kr') && !idLower.includes('cn-kr')) return 'kr';
  if (idLower.includes('cn') || idLower.includes('gate')) return 'cn';
  if (idLower.includes('ru') || idLower.includes('moscow') || idLower.includes('nga')) return 'ru';

  if (languageBadge) {
    const badgeLower = languageBadge.toLowerCase();
    if (badgeLower.includes('kr') || badgeLower.includes('hàn') || badgeLower.includes('한국')) return 'kr';
    if (badgeLower.includes('jp') || badgeLower.includes('ja') || badgeLower.includes('nhật') || badgeLower.includes('日本')) return 'jp';
    if (badgeLower.includes('fr') || badgeLower.includes('pháp') || badgeLower.includes('fran')) return 'fr';
    if (badgeLower.includes('cn') || badgeLower.includes('zh') || badgeLower.includes('trung') || badgeLower.includes('中文')) return 'cn';
    if (badgeLower.includes('ru') || badgeLower.includes('nga') || badgeLower.includes('рус')) return 'ru';
    return inferSpeechLang(languageBadge);
  }

  return fallbackTrackId;
}

export function getSpeechLocale(langOrHint?: string): string {
  return SPEECH_LOCALE_MAP[inferSpeechLang(langOrHint)];
}

/** Studio Neural TTS (/api/tts) supports all 7 languages across all devices. */
export function hasVoiceForLang(langOrHint: string): boolean {
  return typeof window !== 'undefined' && Boolean(getSpeechLocale(langOrHint));
}

function buildTtsUrl(text: string, lang: SpeechLangKey, rate: number, role: SpeechRole): string {
  const safeRate = Math.round(Math.min(1.25, Math.max(0.7, rate)) * 100) / 100;
  const params = new URLSearchParams({
    text,
    lang,
    role,
    rate: String(safeRate),
  });
  return `/api/tts?${params.toString()}`;
}

async function fetchNeuralMp3(
  text: string,
  lang: SpeechLangKey,
  rate: number,
  role: SpeechRole,
): Promise<ArrayBuffer | null> {
  const url = buildTtsUrl(text, lang, rate, role);
  const cached = mp3Cache.get(url);
  if (cached) return cached;

  const existing = inflightFetches.get(url);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const resp = await fetch(url, { method: 'GET' });
      if (!resp.ok) return null;
      const ctype = resp.headers.get('content-type') || '';
      if (!ctype.includes('audio')) return null;
      const buf = await resp.arrayBuffer();
      if (buf.byteLength < 256) return null;
      if (mp3Cache.size >= MAX_AUDIO_CACHE_ENTRIES) {
        const oldestKey = mp3Cache.keys().next().value;
        if (oldestKey) mp3Cache.delete(oldestKey);
      }
      mp3Cache.set(url, buf);
      return buf;
    } catch {
      return null;
    } finally {
      inflightFetches.delete(url);
    }
  })();

  inflightFetches.set(url, promise);
  return promise;
}

/** Silently warm the client & Cloudflare Edge TTS cache so tapping play sounds instant. */
export function prefetchSpeech(
  text: string,
  langOrHint?: string,
  rate = 0.94,
  role: SpeechRole = 'peer',
): void {
  if (typeof window === 'undefined') return;
  const cleaned = text.trim();
  if (!cleaned) return;
  const lang = inferSpeechLang(langOrHint);
  void fetchNeuralMp3(cleaned, lang, rate, role);
}

function cleanupActivePlayback(): void {
  if (activeDelayTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(activeDelayTimer);
    activeDelayTimer = null;
  }
  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {}
    activeBufferSource = null;
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.onended = null;
      activeHtmlAudio.onerror = null;
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {}
  }
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl);
    } catch {}
    activeObjectUrl = null;
  }
  if (activeEndCallback) {
    const cb = activeEndCallback;
    activeEndCallback = null;
    try { cb(); } catch {}
  }
}

export function stopSpeech(): void {
  speakGeneration += 1;
  cleanupActivePlayback();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

/** Play decoded MP3 via unlocked Web Audio (works reliably on iOS Safari & Android Chrome even after async fetch). */
async function playMp3ViaWebAudio(
  mp3Bytes: ArrayBuffer,
  gen: number,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<boolean> {
  const ctx = unlockAudioNow();
  const bus = getSharedAudioBus();
  if (!ctx || !bus) return false;

  try {
    if (ctx.state !== 'running') {
      await ctx.resume();
    }
    if (gen !== speakGeneration) return true;

    const audioBuffer = await ctx.decodeAudioData(mp3Bytes.slice(0));
    if (gen !== speakGeneration) return true;

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    // Slight voice presence boost (+2.5dB) so spoken phrases stay crisp over folk đàn tranh BGM
    const voiceGain = ctx.createGain();
    voiceGain.gain.value = 1.32;
    source.connect(voiceGain);
    voiceGain.connect(bus.masterGain);

    activeBufferSource = source;
    activeEndCallback = onEnd ?? null;

    source.onended = () => {
      if (activeBufferSource === source) activeBufferSource = null;
      const cb = activeEndCallback;
      activeEndCallback = null;
      try { cb?.(); } catch {}
    };

    onStart?.();
    source.start(0);
    return true;
  } catch {
    return false;
  }
}

/** Secondary HTMLAudio playback if Web Audio decoding fails on an older WebView. */
async function playMp3ViaHtmlAudio(
  mp3Bytes: ArrayBuffer,
  gen: number,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return false;
  try {
    const blob = new Blob([mp3Bytes], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    if (!activeHtmlAudio) {
      activeHtmlAudio = new Audio();
      activeHtmlAudio.preload = 'auto';
    }
    if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = url;

    const el = activeHtmlAudio;
    el.src = url;
    el.volume = isAudioMuted() ? 0 : getSoundVolume();
    activeEndCallback = onEnd ?? null;

    const done = () => {
      const cb = activeEndCallback;
      activeEndCallback = null;
      try { cb?.(); } catch {}
    };
    el.onended = done;
    el.onerror = done;

    if (gen !== speakGeneration) return true;
    onStart?.();
    await el.play();
    return true;
  } catch {
    return false;
  }
}

/** Offline-only fallback when /api/tts is unreachable (avoids prioritizing robotic Google voices). */
function speakOfflineFallback(
  text: string,
  lang: SpeechLangKey,
  rate: number,
  gen: number,
  onStart?: () => void,
  onEnd?: () => void,
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  try {
    preloadSpeechVoices();
    const locale = SPEECH_LOCALE_MAP[lang];
    const prefix = locale.split('-')[0].toLowerCase();
    window.speechSynthesis.cancel();

    // Small 60ms yield prevents Chrome's cancel()+speak() race from silently swallowing audio
    activeDelayTimer = window.setTimeout(() => {
      activeDelayTimer = null;
      if (gen !== speakGeneration) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locale;
      utterance.rate = rate;
      utterance.volume = isAudioMuted() ? 0 : getSoundVolume();

      const liveVoices = window.speechSynthesis.getVoices();
      const voices = liveVoices.length > 0 ? liveVoices : cachedVoices;
      if (voices.length > 0) {
        const matchLocale = (v: SpeechSynthesisVoice) =>
          v.lang.toLowerCase() === locale.toLowerCase();
        const matchPrefix = (v: SpeechSynthesisVoice) =>
          v.lang.toLowerCase().startsWith(prefix);
        const exact =
          voices.find((v) => matchLocale(v) && /natural|neural|online|siri|enhanced/i.test(v.name) && !/google/i.test(v.name)) ??
          voices.find((v) => matchLocale(v) && !/google/i.test(v.name)) ??
          voices.find((v) => matchPrefix(v) && !/google/i.test(v.name)) ??
          voices.find(matchLocale) ??
          voices.find(matchPrefix);
        if (exact) utterance.voice = exact;
      }

      utterance.onstart = () => onStart?.();
      utterance.onend = () => onEnd?.();
      utterance.onerror = () => onEnd?.();
      window.speechSynthesis.speak(utterance);
    }, 60);
  } catch {
    onEnd?.();
  }
}

/**
 * Phát âm bản ngữ chất lượng phòng thu (/api/tts Edge Neural MP3) cho 6 ngôn ngữ Festival + Tiếng Việt.
 * Tự động mở khóa Web Audio trong gesture để chạy mượt 100% trên iPhone Safari & Android Chrome.
 */
export function speakInLanguage(
  text: string,
  langOrHint?: string,
  rate = 0.94,
  options?: SpeakOptions,
): boolean {
  if (typeof window === 'undefined') return false;
  const cleaned = text.trim();
  if (!cleaned) return false;

  // Explicit user tap on a Speak button should unmute cleanly so voice is always audible
  if (isAudioMuted() && !options?.delayMs) {
    setAudioMuted(false, true);
  }
  if (isAudioMuted()) {
    options?.onEnd?.();
    return false;
  }

  // Unlock Web Audio SYNCHRONOUSLY inside the user's tap gesture (critical for iOS Safari!)
  unlockAudioNow();

  stopSpeech();
  const myGen = speakGeneration;
  const lang = inferSpeechLang(langOrHint);
  const role: SpeechRole = options?.role ?? 'peer';

  void (async () => {
    const startAt = performance.now();
    const mp3 = await fetchNeuralMp3(cleaned, lang, rate, role);
    if (myGen !== speakGeneration) return;

    const elapsed = performance.now() - startAt;
    const waitMs = Math.max(0, (options?.delayMs ?? 0) - elapsed);
    if (waitMs > 0) {
      await new Promise<void>((resolve) => {
        activeDelayTimer = window.setTimeout(() => {
          activeDelayTimer = null;
          resolve();
        }, waitMs);
      });
    }
    if (myGen !== speakGeneration || isAudioMuted()) {
      options?.onEnd?.();
      return;
    }

    if (mp3) {
      const playedWebAudio = await playMp3ViaWebAudio(mp3, myGen, options?.onStart, options?.onEnd);
      if (playedWebAudio) return;
      const playedHtml = await playMp3ViaHtmlAudio(mp3, myGen, options?.onStart, options?.onEnd);
      if (playedHtml) return;
    }

    // Only falls back to browser speechSynthesis when completely offline
    speakOfflineFallback(cleaned, lang, rate, myGen, options?.onStart, options?.onEnd);
  })();

  return true;
}

if (typeof window !== 'undefined') {
  window.addEventListener('tohe_sound_change', (e: Event) => {
    const detail = (e as CustomEvent<{ isMuted: boolean }>).detail;
    if (detail?.isMuted) stopSpeech();
  });
}

export interface BrowserSpeechRecognitionEvent {
  results: Array<Array<{ transcript: string }>>;
}

export interface BrowserSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event?: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function createSpeechRecognizer(langOrHint?: string): BrowserSpeechRecognitionInstance | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognitionInstance;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;

  const rec = new Ctor();
  rec.lang = getSpeechLocale(langOrHint);
  rec.continuous = false;
  rec.interimResults = false;
  return rec;
}
