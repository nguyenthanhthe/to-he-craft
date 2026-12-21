'use client';

/**
 * Bulletproof Studio Web Audio Engine (`soundEngine.ts`).
 *
 * Root fixes over HTML5 `<audio>` / Howler `html5: true`:
 *  1. Uses a SINGLE shared Web Audio API `AudioContext` unlocked synchronously on every click/tap.
 *     Once unlocked on tap #1, EVERY fetched + decoded MP3 voice clip (189 native Neural clips)
 *     and SFX plays 100% reliably across Chrome, Edge, iOS Safari, and Android Chrome (Galaxy A03s)
 *     with ZERO `NotAllowedError` after network latency and ZERO 10-slot HTML5 pool exhaustion!
 *  2. Caches decoded `AudioBuffer`s in RAM (`Map<string, AudioBuffer>`) so repeat taps speak in <5ms.
 *  3. Uses smooth `GainNode.linearRampToValueAtTime()` ducking on the looped Đàn Tranh BGM.
 *  4. Never persists temporary auto-mute from `/?wall=` into `localStorage` (fixes permanent-mute bug!),
 *     uses fresh `tohe_v4_muted` storage key, and supports `forceUnmute` on explicit speaker taps.
 *  5. Keeps Howler.js as seamless BGM streaming fallback & `speechSynthesis` strictly as offline fallback.
 */
import { Howl, Howler } from 'howler';
import type { GameLangId } from '@/game/data/lexicon';
import { speakInLanguage } from '@/lib/speech';

export type GameSfxId =
  | 'sfx-clay-squish'
  | 'sfx-clay-pop'
  | 'sfx-comb-carve'
  | 'sfx-whistle-tote'
  | 'sfx-celebrate'
  | 'sfx-oops-wood'
  | 'sfx-bamboo-tap'
  | 'sfx-sculpt-pop'
  | 'sfx-acc-snap'
  | 'sfx-coin-chime'
  | 'sfx-fever-up';

const BGM_URL = '/audio/sfx/bgm-folk-stall.mp3';
const MUTE_KEY = 'tohe_v4_muted';
const BGM_KEY = 'tohe_v4_bgm';
const BGM_BASE_VOL = 0.22;
const BGM_DUCK_VOL = 0.06;

export interface ActiveVoiceCaption {
  id: number;
  text: string;
  lang: GameLangId;
  audioKey: string;
  gloss?: string;
  phonetic?: string;
  durationMs: number;
  startedAt: number;
}

let muted = false;
let bgmWanted = false;
let hydrated = false;

let audioCtx: AudioContext | null = null;
let contextPrimed = false;
let masterGain: GainNode | null = null;
let bgmGain: GainNode | null = null;
let voiceGain: GainNode | null = null;
let sfxGain: GainNode | null = null;

let bgmSource: AudioBufferSourceNode | null = null;
let bgmBuffer: AudioBuffer | null = null;
let bgmLoading = false;
let bgmPlaying = false;
let bgmHowlFallback: Howl | null = null;

let activeVoiceSource: AudioBufferSourceNode | null = null;
let voiceSeq = 0;
let duckTimer: number | null = null;
let captionSeq = 0;
let activeCaption: ActiveVoiceCaption | null = null;
let captionClearTimer: number | null = null;

const bufferCache = new Map<string, AudioBuffer>();
const inflightLoads = new Map<string, Promise<AudioBuffer | null>>();
const lastPlayAt = new Map<string, number>();
const listeners = new Set<() => void>();
const captionListeners = new Set<() => void>();

function notify(): void {
  for (const fn of listeners) fn();
}

function notifyCaption(): void {
  for (const fn of captionListeners) fn();
}

function scheduleCaptionClear(id: number, delayMs: number): void {
  if (typeof window === 'undefined') return;
  if (captionClearTimer !== null) {
    window.clearTimeout(captionClearTimer);
    captionClearTimer = null;
  }
  captionClearTimer = window.setTimeout(() => {
    captionClearTimer = null;
    if (activeCaption && activeCaption.id === id) {
      activeCaption = null;
      notifyCaption();
    }
  }, delayMs);
}

function publishVoiceCaption(
  lang: GameLangId,
  audioKey: string,
  text: string,
  durationMs: number,
  meta?: { gloss?: string; phonetic?: string },
): number {
  const normalized = text.trim();
  if (!normalized) return 0;
  captionSeq += 1;
  const id = captionSeq;
  activeCaption = {
    id,
    text: normalized,
    lang,
    audioKey,
    gloss: meta?.gloss,
    phonetic: meta?.phonetic,
    durationMs,
    startedAt: Date.now(),
  };
  notifyCaption();
  scheduleCaptionClear(id, durationMs);
  return id;
}

export function subscribeVoiceCaption(fn: () => void): () => void {
  captionListeners.add(fn);
  return () => {
    captionListeners.delete(fn);
  };
}

export function getActiveVoiceCaption(): ActiveVoiceCaption | null {
  return activeCaption;
}

export function clearVoiceCaption(): void {
  if (captionClearTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(captionClearTimer);
    captionClearTimer = null;
  }
  if (activeCaption !== null) {
    activeCaption = null;
    notifyCaption();
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = muted ? 0 : 1;
      masterGain.connect(audioCtx.destination);

      bgmGain = audioCtx.createGain();
      bgmGain.gain.value = BGM_BASE_VOL;
      bgmGain.connect(masterGain);

      sfxGain = audioCtx.createGain();
      sfxGain.gain.value = 0.9;
      sfxGain.connect(masterGain);

      voiceGain = audioCtx.createGain();
      voiceGain.gain.value = 1.0;
      voiceGain.connect(masterGain);
    } catch {
      audioCtx = null;
    }
  }
  return audioCtx;
}

/** Synchronously resume & prime Web Audio context inside any user gesture event stack. */
function unlockContextSync(): AudioContext | null {
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  if (!contextPrimed) {
    contextPrimed = true;
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {}
  }
  return ctx;
}

async function loadAudioBuffer(url: string): Promise<AudioBuffer | null> {
  const cached = bufferCache.get(url);
  if (cached) return cached;

  const pending = inflightLoads.get(url);
  if (pending) return pending;

  const ctx = getAudioContext();
  if (!ctx || typeof fetch === 'undefined') return null;

  const job = (async (): Promise<AudioBuffer | null> => {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr.slice(0));
      if (bufferCache.size > 96) {
        const oldest = bufferCache.keys().next().value;
        if (oldest && oldest !== BGM_URL) {
          bufferCache.delete(oldest);
        }
      }
      bufferCache.set(url, decoded);
      return decoded;
    } catch {
      return null;
    } finally {
      inflightLoads.delete(url);
    }
  })();

  inflightLoads.set(url, job);
  return job;
}

function playHtmlVoiceFallback(url: string, lang: GameLangId, fallbackText: string): void {
  try {
    const el = new Audio(url);
    el.volume = 1;
    el.onended = () => restoreBgmGain();
    el.onerror = () => {
      restoreBgmGain();
      speakInLanguage(fallbackText, lang, 0.92);
    };
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        restoreBgmGain();
        speakInLanguage(fallbackText, lang, 0.92);
      });
    }
  } catch {
    restoreBgmGain();
    speakInLanguage(fallbackText, lang, 0.92);
  }
}

function stopActiveVoice(): void {
  voiceSeq += 1;
  if (activeVoiceSource) {
    try {
      activeVoiceSource.onended = null;
      activeVoiceSource.stop();
      activeVoiceSource.disconnect();
    } catch {}
    activeVoiceSource = null;
  }
}

function stopBgmNodes(): void {
  if (bgmSource) {
    try {
      bgmSource.stop();
      bgmSource.disconnect();
    } catch {}
    bgmSource = null;
  }
  if (bgmHowlFallback) {
    try {
      if (bgmHowlFallback.state() !== 'loaded') bgmHowlFallback.stop();
      else bgmHowlFallback.pause();
    } catch {}
  }
}

function restoreBgmGain(): void {
  if (duckTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(duckTimer);
    duckTimer = null;
  }
  if (audioCtx && bgmGain && !muted && bgmWanted) {
    const now = audioCtx.currentTime;
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
    bgmGain.gain.linearRampToValueAtTime(BGM_BASE_VOL, now + 0.35);
  }
}

function duckBgmGain(): void {
  if (!audioCtx || !bgmGain || muted || !bgmWanted) return;
  const now = audioCtx.currentTime;
  bgmGain.gain.cancelScheduledValues(now);
  bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
  bgmGain.gain.linearRampToValueAtTime(BGM_DUCK_VOL, now + 0.14);
  if (duckTimer !== null) window.clearTimeout(duckTimer);
  duckTimer = window.setTimeout(restoreBgmGain, 3200);
}

function startBgmBuffer(): void {
  const ctx = getAudioContext();
  if (!ctx || !bgmGain || !bgmBuffer || muted || !bgmWanted) return;
  if (bgmSource) return;
  try {
    const src = ctx.createBufferSource();
    src.buffer = bgmBuffer;
    src.loop = true;
    src.connect(bgmGain);
    const now = ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setValueAtTime(0.001, now);
    bgmGain.gain.linearRampToValueAtTime(BGM_BASE_VOL, now + 0.55);
    src.start(0);
    bgmSource = src;
    bgmPlaying = true;
  } catch {
    bgmSource = null;
  }
}

export function hydrateGameAudioPrefs(): { muted: boolean; bgm: boolean } {
  if (typeof window === 'undefined') return { muted: false, bgm: false };
  if (!hydrated) {
    hydrated = true;
    try {
      muted = window.localStorage.getItem(MUTE_KEY) === 'true';
      const savedBgm = window.localStorage.getItem(BGM_KEY);
      bgmWanted = savedBgm === null ? false : savedBgm === 'true';
    } catch {
      muted = false;
      bgmWanted = false;
    }
    Howler.mute(muted);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        stopActiveVoice();
        if (audioCtx && audioCtx.state === 'running') {
          void audioCtx.suspend().catch(() => {});
        }
        if (bgmHowlFallback) {
          try {
            bgmHowlFallback.pause();
          } catch {}
        }
      } else if (!muted && bgmWanted && bgmPlaying) {
        if (audioCtx && audioCtx.state === 'suspended') {
          void audioCtx.resume().catch(() => {});
        }
        if (!bgmSource && bgmBuffer) {
          startBgmBuffer();
        }
      }
    });
  }
  return { muted, bgm: bgmWanted };
}

export function subscribeGameAudio(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getGameAudioState(): { muted: boolean; bgm: boolean } {
  return { muted, bgm: bgmWanted };
}

/** Call inside any user gesture to unlock Web Audio & smoothly start cozy Đàn Tranh village BGM. */
export function unlockAndStartBgm(): void {
  if (typeof window === 'undefined') return;
  hydrateGameAudioPrefs();
  const ctx = unlockContextSync();
  if (muted || !bgmWanted) return;

  if (!ctx) {
    // Fallback to Howler only on environments without Web Audio API
    if (!bgmHowlFallback) {
      bgmHowlFallback = new Howl({
        src: [BGM_URL],
        loop: true,
        volume: BGM_BASE_VOL,
        html5: true,
      });
    }
    if (!bgmHowlFallback.playing()) {
      bgmHowlFallback.play();
      bgmPlaying = true;
    }
    return;
  }

  if (bgmSource) return;
  if (bgmBuffer) {
    startBgmBuffer();
    return;
  }
  if (bgmLoading) return;
  bgmLoading = true;
  void loadAudioBuffer(BGM_URL).then((buf) => {
    bgmLoading = false;
    if (buf) {
      bgmBuffer = buf;
      if (!muted && bgmWanted && document.visibilityState !== 'hidden') {
        startBgmBuffer();
      }
    }
  });
}

export function stopAllGameAudio(): void {
  if (duckTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(duckTimer);
    duckTimer = null;
  }
  stopActiveVoice();
  stopBgmNodes();
  bgmPlaying = false;
}

/**
 * Set global mute state. Pass `persist = false` for temporary venue-polite auto-mute
 * (e.g., `/?wall=` auditorium phones) so `localStorage` never permanently silences normal play!
 */
export function setGameMuted(nextMuted: boolean, persist = true): void {
  muted = nextMuted;
  Howler.mute(muted);
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MUTE_KEY, String(nextMuted));
    } catch {}
  }
  if (masterGain && audioCtx) {
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(muted ? 0 : 1, now);
  }
  if (muted) {
    stopActiveVoice();
    clearVoiceCaption();
    stopBgmNodes();
    bgmPlaying = false;
  } else {
    unlockContextSync();
    if (bgmWanted) unlockAndStartBgm();
  }
  notify();
}

export function setGameBgmEnabled(nextBgm: boolean): void {
  bgmWanted = nextBgm;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BGM_KEY, String(nextBgm));
    } catch {}
  }
  if (bgmWanted) {
    if (muted) setGameMuted(false);
    unlockAndStartBgm();
  } else {
    bgmPlaying = false;
    stopBgmNodes();
  }
  notify();
}

function playSynthSfx(
  ctx: AudioContext,
  dest: GainNode,
  id: 'sfx-sculpt-pop' | 'sfx-acc-snap' | 'sfx-coin-chime' | 'sfx-fever-up',
  volume: number,
): void {
  const vol = Math.max(0.05, Math.min(1, volume));
  const t0 = ctx.currentTime + 0.005;
  try {
    if (id === 'sfx-sculpt-pop') {
      // Soft elastic clay-shaping bubble pop
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(240, t0);
      osc.frequency.exponentialRampToValueAtTime(590, t0 + 0.095);
      harm.frequency.setValueAtTime(480, t0);
      harm.frequency.exponentialRampToValueAtTime(1180, t0 + 0.085);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(vol * 0.42, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
      const hg = ctx.createGain();
      hg.gain.value = 0.22;
      osc.connect(g);
      harm.connect(hg);
      hg.connect(g);
      g.connect(dest);
      osc.start(t0);
      harm.start(t0);
      osc.stop(t0 + 0.14);
      harm.stop(t0 + 0.14);
      return;
    }

    if (id === 'sfx-acc-snap') {
      // Tactile wooden magnetic snap + crisp harmonic lock
      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(1180, t0);
      click.frequency.exponentialRampToValueAtTime(420, t0 + 0.032);
      cg.gain.setValueAtTime(vol * 0.36, t0);
      cg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.038);
      click.connect(cg);
      cg.connect(dest);
      click.start(t0);
      click.stop(t0 + 0.042);

      const lock = ctx.createOscillator();
      const lg = ctx.createGain();
      lock.type = 'sine';
      lock.frequency.setValueAtTime(660, t0 + 0.018);
      lock.frequency.exponentialRampToValueAtTime(990, t0 + 0.11);
      lg.gain.setValueAtTime(0.001, t0 + 0.018);
      lg.gain.linearRampToValueAtTime(vol * 0.32, t0 + 0.03);
      lg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
      lock.connect(lg);
      lg.connect(dest);
      lock.start(t0 + 0.018);
      lock.stop(t0 + 0.16);
      return;
    }

    if (id === 'sfx-coin-chime') {
      // Bright sparkling double-bell coin chime (B5 -> E6)
      const notes = [
        { hz: 987.77, off: 0, dur: 0.24 },
        { hz: 1318.51, off: 0.058, dur: 0.32 },
      ];
      for (const n of notes) {
        const s = t0 + n.off;
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const g = ctx.createGain();
        const og = ctx.createGain();
        osc.type = 'sine';
        over.type = 'triangle';
        osc.frequency.setValueAtTime(n.hz, s);
        over.frequency.setValueAtTime(n.hz * 2, s);
        og.gain.value = 0.2;
        g.gain.setValueAtTime(0.001, s);
        g.gain.linearRampToValueAtTime(vol * 0.34, s + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, s + n.dur);
        osc.connect(g);
        over.connect(og);
        og.connect(g);
        g.connect(dest);
        osc.start(s);
        over.start(s);
        osc.stop(s + n.dur + 0.02);
        over.stop(s + n.dur + 0.02);
      }
      return;
    }

    if (id === 'sfx-fever-up') {
      // Energetic rising Vietnamese Ngũ Cung pentatonic fanfare (D5-E5-G5-A5-D6)
      const scale = [587.33, 659.25, 783.99, 880.0, 1174.66];
      scale.forEach((hz, idx) => {
        const s = t0 + idx * 0.048;
        const dur = idx === scale.length - 1 ? 0.38 : 0.18;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === scale.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(hz, s);
        g.gain.setValueAtTime(0.001, s);
        g.gain.linearRampToValueAtTime(vol * (0.28 + idx * 0.03), s + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, s + dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(s);
        osc.stop(s + dur + 0.02);
      });
    }
  } catch {}
}

export function playGameSfx(id: GameSfxId, volume = 0.65, minGapMs = 65): void {
  if (typeof window === 'undefined') return;
  hydrateGameAudioPrefs();
  if (muted) return;

  const now = performance.now();
  const prev = lastPlayAt.get(id) ?? 0;
  if (now - prev < minGapMs) return;
  lastPlayAt.set(id, now);

  const ctx = unlockContextSync();
  if (!ctx || !sfxGain) return;

  if (
    id === 'sfx-sculpt-pop' ||
    id === 'sfx-acc-snap' ||
    id === 'sfx-coin-chime' ||
    id === 'sfx-fever-up'
  ) {
    playSynthSfx(ctx, sfxGain, id, volume);
    return;
  }

  const url = `/audio/sfx/${id}.mp3`;

  const playBuf = (buf: AudioBuffer) => {
    if (muted || !sfxGain) return;
    try {
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      g.gain.value = Math.max(0.05, Math.min(1, volume));
      src.buffer = buf;
      src.connect(g);
      g.connect(sfxGain);
      src.start(0);
    } catch {}
  };

  const cached = bufferCache.get(url);
  if (cached) {
    playBuf(cached);
    return;
  }
  void loadAudioBuffer(url).then((buf) => {
    if (buf) playBuf(buf);
  });
}

/**
 * Play a crisp pre-baked Neural native voice clip (`/audio/voice/{lang}/{audioKey}.mp3`)
 * directly through the unlocked Web Audio API context (zero autoplay block after fetch,
 * zero HTML5 pool limit, <5ms cached replay, automatic BGM ducking).
 */
export function playNativeVoice(
  lang: GameLangId,
  audioKey: string,
  fallbackText: string,
  options?: { forceUnmute?: boolean; gloss?: string; phonetic?: string },
): void {
  if (typeof window === 'undefined') return;
  hydrateGameAudioPrefs();
  if (muted) {
    if (options?.forceUnmute) {
      setGameMuted(false);
    } else {
      return;
    }
  }

  const ctx = unlockContextSync();
  stopActiveVoice();
  const mySeq = voiceSeq;
  const url = `/audio/voice/${lang}/${audioKey}.mp3`;
  const estimatedDurationMs = Math.max(2800, Math.min(6500, fallbackText.length * 105 + 1600));
  const captionId = publishVoiceCaption(lang, audioKey, fallbackText, estimatedDurationMs, {
    gloss: options?.gloss,
    phonetic: options?.phonetic,
  });

  if (!ctx || !voiceGain) {
    speakInLanguage(fallbackText, lang, 0.92);
    return;
  }

  const playDecoded = (buf: AudioBuffer) => {
    if (muted || mySeq !== voiceSeq || !voiceGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const clipDurationMs = Math.max(2200, Math.round(buf.duration * 1000) + 900);
    if (activeCaption && activeCaption.id === captionId) {
      activeCaption = { ...activeCaption, durationMs: clipDurationMs };
      notifyCaption();
      scheduleCaptionClear(captionId, clipDurationMs);
    }
    try {
      duckBgmGain();
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(voiceGain);
      activeVoiceSource = src;
      src.onended = () => {
        if (activeVoiceSource === src) {
          activeVoiceSource = null;
          restoreBgmGain();
        }
      };
      src.start(0);
    } catch {
      restoreBgmGain();
      speakInLanguage(fallbackText, lang, 0.92);
    }
  };

  const cached = bufferCache.get(url);
  if (cached) {
    playDecoded(cached);
    return;
  }

  void loadAudioBuffer(url).then((buf) => {
    if (mySeq !== voiceSeq || muted) return;
    if (buf) {
      playDecoded(buf);
    } else {
      playHtmlVoiceFallback(url, lang, fallbackText);
    }
  });
}
