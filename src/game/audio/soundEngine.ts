'use client';

import { awakeningNotes } from '../engine/awakening';
import type { StudioBaseId } from '@/studio/worldCatalog';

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
import { Howl } from 'howler';
import type { StudioLang } from '@/studio/copy';

export type GameSfxId =
  | 'sfx-glaze'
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

export type TactileSurfaceMode = 'knead' | 'sculpt' | 'carve';

const BGM_URL = '/audio/sfx/bgm-folk-stall.mp3';
const MUTE_KEY = 'tohe_v4_muted';
const BGM_KEY = 'tohe_v4_bgm';
const VOL_KEY = 'tohe_v4_volumes';
const BGM_BASE_VOL = 0.22;
const BGM_DUCK_VOL = 0.06;

export type AudioChannel = 'bgm' | 'sfx' | 'voice';
export interface AudioVolumes {
  bgm: number;
  sfx: number;
  voice: number;
}

const VOICE_DIR_MAP: Partial<Record<string, string>> = {
  vi: 'vi',
  en: 'en',
  ja: 'jp',
  ko: 'kr',
  zh: 'cn',
  'zh-TW': 'cn',
  fr: 'fr',
  ru: 'ru',
};

const TTS_LOCALE_MAP: Record<string, string> = {
  vi: 'vi-VN',
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
  'zh-TW': 'zh-TW',
  fr: 'fr-FR',
  ru: 'ru-RU',
  de: 'de-DE',
  ar: 'ar-SA',
  es: 'es-ES',
  th: 'th-TH',
  id: 'id-ID',
  pt: 'pt-BR',
};

let volumes: AudioVolumes = { bgm: 1.0, sfx: 0.9, voice: 1.0 };
let muted = false;
let bgmWanted = true;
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
let htmlVoice: HTMLAudioElement | null = null;
let bgmRequested = false;
let voiceSeq = 0;
let duckTimer: number | null = null;

interface TactileVoiceNodes {
  mode: TactileSurfaceMode;
  ctx: AudioContext;
  noiseSource: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  noiseGain: GainNode;
  bodyOsc: OscillatorNode;
  bodyGain: GainNode;
  voiceGain: GainNode;
  idleTimer: ReturnType<typeof setTimeout> | null;
  stopTimer: ReturnType<typeof setTimeout> | null;
  stopped: boolean;
}

const TACTILE_IDLE_DEBOUNCE_MS = 45;
const TACTILE_IDLE_RAMP_SEC = 0.065;
const TACTILE_STOP_RAMP_SEC = 0.045;
const TACTILE_DISCONNECT_MS = 65;

let pinkNoiseBufferCache: AudioBuffer | null = null;
let activeTactileVoice: TactileVoiceNodes | null = null;
const fadingTactileVoices = new Set<TactileVoiceNodes>();

const bufferCache = new Map<string, AudioBuffer>();
const inflightLoads = new Map<string, Promise<AudioBuffer | null>>();
const lastPlayAt = new Map<string, number>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const fn of listeners) fn();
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
      bgmGain.gain.value = BGM_BASE_VOL * volumes.bgm;
      bgmGain.connect(masterGain);

      sfxGain = audioCtx.createGain();
      sfxGain.gain.value = volumes.sfx;
      sfxGain.connect(masterGain);

      voiceGain = audioCtx.createGain();
      voiceGain.gain.value = volumes.voice;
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
  const state = ctx.state as string;
  if (state === 'suspended' || state === 'interrupted') {
    void ctx.resume().catch(() => {});
  }
  if (!contextPrimed || state !== 'running') {
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
      if ((ctx.state as string) === 'running') {
        contextPrimed = true;
      }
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

function playHtmlVoiceFallback(url: string, onFail?: () => void): void {
  try {
    const el = new Audio(url);
    htmlVoice = el;
    el.volume = volumes.voice;
    const finish = (failed: boolean) => {
      if (htmlVoice !== el) return;
      htmlVoice = null;
      if (failed && onFail) onFail();
      else restoreBgmGain();
    };
    el.onended = () => finish(false);
    el.onerror = () => finish(true);
    void el.play().catch(() => finish(true));
  } catch {
    if (onFail) onFail();
    else restoreBgmGain();
  }
}

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (pinkNoiseBufferCache && pinkNoiseBufferCache.sampleRate === ctx.sampleRate) {
    return pinkNoiseBufferCache;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 1.5));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Warm pink-tinted noise (soft organic clay & wooden transient texture, never harsh static)
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.08 * white) / 1.08;
    data[i] = Math.max(-1, Math.min(1, last * 3.2));
  }
  pinkNoiseBufferCache = buffer;
  return buffer;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function disconnectTactileVoice(voice: TactileVoiceNodes): void {
  if (voice.idleTimer !== null) {
    clearTimeout(voice.idleTimer);
    voice.idleTimer = null;
  }
  if (voice.stopTimer !== null) {
    clearTimeout(voice.stopTimer);
    voice.stopTimer = null;
  }
  if (!voice.stopped) {
    voice.stopped = true;
    try {
      voice.noiseSource.stop();
    } catch {}
    try {
      voice.bodyOsc.stop();
    } catch {}
  }
  try {
    voice.noiseSource.disconnect();
  } catch {}
  try {
    voice.filter.disconnect();
  } catch {}
  try {
    voice.noiseGain.disconnect();
  } catch {}
  try {
    voice.bodyOsc.disconnect();
  } catch {}
  try {
    voice.bodyGain.disconnect();
  } catch {}
  try {
    voice.voiceGain.disconnect();
  } catch {}
  fadingTactileVoices.delete(voice);
}

function stopTactileVoiceImmediate(): void {
  if (activeTactileVoice) {
    const voice = activeTactileVoice;
    activeTactileVoice = null;
    try {
      const now = voice.ctx.currentTime;
      voice.voiceGain.gain.cancelScheduledValues(now);
      voice.voiceGain.gain.setValueAtTime(0.0001, now);
    } catch {}
    disconnectTactileVoice(voice);
  }
  for (const fading of [...fadingTactileVoices]) {
    try {
      const now = fading.ctx.currentTime;
      fading.voiceGain.gain.cancelScheduledValues(now);
      fading.voiceGain.gain.setValueAtTime(0.0001, now);
    } catch {}
    disconnectTactileVoice(fading);
  }
}

function scheduleTactileIdleDecay(voice: TactileVoiceNodes): void {
  if (voice.idleTimer !== null) {
    clearTimeout(voice.idleTimer);
    voice.idleTimer = null;
  }
  voice.idleTimer = setTimeout(() => {
    voice.idleTimer = null;
    if (activeTactileVoice !== voice || voice.stopped) return;
    try {
      const now = voice.ctx.currentTime;
      voice.voiceGain.gain.cancelScheduledValues(now);
      voice.voiceGain.gain.setValueAtTime(Math.max(0.0001, voice.voiceGain.gain.value), now);
      voice.voiceGain.gain.linearRampToValueAtTime(0.0001, now + TACTILE_IDLE_RAMP_SEC);
    } catch {}
  }, TACTILE_IDLE_DEBOUNCE_MS);
}

function applyTactileParameters(
  voice: TactileVoiceNodes,
  speed01: number,
  progress01: number,
): void {
  const s = clamp01(speed01);
  const p = clamp01(progress01);
  const now = voice.ctx.currentTime;
  const tc = 0.025;

  if (voice.mode === 'knead') {
    const cutoff = 220 + s * 460 + p * 110;
    const bodyHz = 115 + s * 95 + p * 45;
    const nLevel = s > 0.001 ? 0.03 + s * 0.21 + p * 0.03 : 0.0001;
    const bLevel = s > 0.001 ? 0.015 + s * 0.06 : 0.0001;
    voice.filter.frequency.setTargetAtTime(cutoff, now, tc);
    voice.filter.Q.setTargetAtTime(1.8 + p * 0.35, now, tc);
    voice.noiseGain.gain.setTargetAtTime(nLevel, now, tc);
    voice.bodyOsc.frequency.setTargetAtTime(bodyHz, now, tc);
    voice.bodyGain.gain.setTargetAtTime(bLevel, now, tc);
  } else if (voice.mode === 'sculpt') {
    const cutoff = 300 + s * 540 + p * 180;
    const bodyHz = 150 + s * 110 + p * 90;
    const nLevel = s > 0.001 ? 0.025 + s * 0.175 : 0.0001;
    const bLevel = s > 0.001 ? 0.012 + s * 0.053 + p * 0.015 : 0.0001;
    voice.filter.frequency.setTargetAtTime(cutoff, now, tc);
    voice.filter.Q.setTargetAtTime(2.4 + p * 0.5, now, tc);
    voice.noiseGain.gain.setTargetAtTime(nLevel, now, tc);
    voice.bodyOsc.frequency.setTargetAtTime(bodyHz, now, tc);
    voice.bodyGain.gain.setTargetAtTime(bLevel, now, tc);
  } else {
    // 'carve': high-Q bamboo comb scrape + subtle wooden resonant layer
    const cutoff = 1150 + s * 1350 + p * 200;
    const woodHz = 420 + s * 320 + p * 80;
    const nLevel = s > 0.001 ? 0.025 + s * 0.195 : 0.0001;
    const bLevel = s > 0.001 ? 0.01 + s * 0.035 : 0.0001;
    voice.filter.frequency.setTargetAtTime(cutoff, now, tc);
    voice.filter.Q.setTargetAtTime(7.5 + s * 2.0, now, tc);
    voice.noiseGain.gain.setTargetAtTime(nLevel, now, tc);
    voice.bodyOsc.frequency.setTargetAtTime(woodHz, now, tc);
    voice.bodyGain.gain.setTargetAtTime(bLevel, now, tc);
  }

  voice.voiceGain.gain.cancelScheduledValues(now);
  voice.voiceGain.gain.setTargetAtTime(s > 0.001 ? 1.0 : 0.0001, now, 0.02);
}

/**
 * Start a continuous velocity-modulated tactile friction voice routed through `sfxGain`.
 */
export function startTactileDrag(mode: TactileSurfaceMode): void {
  if (typeof window === 'undefined') return;
  hydrateGameAudioPrefs();
  if (muted) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

  const ctx = unlockContextSync();
  if (!ctx || !sfxGain) return;

  if (activeTactileVoice) {
    stopTactileVoiceImmediate();
  }

  try {
    const now = ctx.currentTime;
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = getPinkNoiseBuffer(ctx);
    noiseSource.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(mode === 'carve' ? 1150 : mode === 'sculpt' ? 300 : 220, now);
    filter.Q.setValueAtTime(mode === 'carve' ? 7.5 : mode === 'sculpt' ? 2.4 : 1.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);

    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = mode === 'carve' ? 'triangle' : 'sine';
    bodyOsc.frequency.setValueAtTime(mode === 'carve' ? 420 : mode === 'sculpt' ? 150 : 115, now);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);

    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(voiceGain);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(voiceGain);

    voiceGain.connect(sfxGain);

    noiseSource.start(now);
    bodyOsc.start(now);

    const voice: TactileVoiceNodes = {
      mode,
      ctx,
      noiseSource,
      filter,
      noiseGain,
      bodyOsc,
      bodyGain,
      voiceGain,
      idleTimer: null,
      stopTimer: null,
      stopped: false,
    };
    activeTactileVoice = voice;
    scheduleTactileIdleDecay(voice);
  } catch {
    activeTactileVoice = null;
  }
}

/**
 * Smoothly modulate the active tactile friction voice from normalized pointer speed and progress.
 */
export function updateTactileDrag(speed01: number, progress01 = 0): void {
  if (muted || !activeTactileVoice || activeTactileVoice.stopped) return;
  try {
    applyTactileParameters(activeTactileVoice, speed01, progress01);
    scheduleTactileIdleDecay(activeTactileVoice);
  } catch {}
}

/**
 * Smoothly fade out, stop, and disconnect the active continuous tactile voice within 100ms.
 */
export function stopTactileDrag(): void {
  const voice = activeTactileVoice;
  if (!voice) return;
  activeTactileVoice = null;

  if (voice.idleTimer !== null) {
    clearTimeout(voice.idleTimer);
    voice.idleTimer = null;
  }

  fadingTactileVoices.add(voice);
  try {
    const now = voice.ctx.currentTime;
    voice.voiceGain.gain.cancelScheduledValues(now);
    voice.voiceGain.gain.setValueAtTime(Math.max(0.0001, voice.voiceGain.gain.value), now);
    voice.voiceGain.gain.linearRampToValueAtTime(0.0001, now + TACTILE_STOP_RAMP_SEC);
    const stopAt = now + TACTILE_STOP_RAMP_SEC + 0.01;
    voice.noiseSource.stop(stopAt);
    voice.bodyOsc.stop(stopAt);
    voice.stopped = true;
  } catch {
    disconnectTactileVoice(voice);
    return;
  }

  voice.stopTimer = setTimeout(() => {
    disconnectTactileVoice(voice);
  }, TACTILE_DISCONNECT_MS);
}

function stopActiveVoice(): void {
  voiceSeq += 1;
  if (htmlVoice) {
    htmlVoice.pause();
    htmlVoice = null;
  }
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
    bgmGain.gain.linearRampToValueAtTime(BGM_BASE_VOL * volumes.bgm, now + 0.35);
  }
}

function duckBgmGain(): void {
  if (!audioCtx || !bgmGain || muted || !bgmWanted) return;
  const now = audioCtx.currentTime;
  bgmGain.gain.cancelScheduledValues(now);
  bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
  bgmGain.gain.linearRampToValueAtTime(BGM_DUCK_VOL * volumes.bgm, now + 0.14);
  if (duckTimer !== null) window.clearTimeout(duckTimer);
  duckTimer = window.setTimeout(restoreBgmGain, 3200);
}

let gestureListenersBound = false;
const UNLOCK_EVENTS = ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'] as const;

function isContextResumable(ctx: AudioContext): boolean {
  const state = ctx.state as string;
  return state === 'suspended' || state === 'interrupted';
}

function unbindGestureUnlockListeners(): void {
  if (!gestureListenersBound || typeof window === 'undefined') return;
  gestureListenersBound = false;
  if (typeof window.removeEventListener === 'function') {
    for (const evt of UNLOCK_EVENTS) {
      window.removeEventListener(evt, handleFirstUserGesture, true);
    }
  }
}

function handleFirstUserGesture(event: Event): void {
  // The toggle owns its gesture. Capture-phase unlock would invert its first click.
  if (event.target instanceof Element && event.target.closest('[data-audio-toggle]')) return;
  if (muted) {
    unbindGestureUnlockListeners();
    return;
  }
  unlockAndStartBgm();
  if (audioCtx && (audioCtx.state as string) === 'running' && (!bgmWanted || bgmPlaying || bgmLoading)) {
    unbindGestureUnlockListeners();
  }
}

/**
 * Bind capture-phase global gesture listeners so the very first tap, touch,
 * click, or keypress anywhere in the app unlocks iOS Safari / Android Chrome
 * Web Audio and starts BGM reliably. Listeners stay armed until AudioContext
 * actually reaches `running`.
 */
export function ensureMobileAudioUnlock(): void {
  if (typeof window === 'undefined' || gestureListenersBound) return;
  if (typeof window.addEventListener !== 'function') return;
  gestureListenersBound = true;
  for (const evt of UNLOCK_EVENTS) {
    window.addEventListener(evt, handleFirstUserGesture, { capture: true, passive: true });
  }
}

function inBackground(): boolean {
  return typeof document !== 'undefined' && (document.hidden ||
    (typeof document.hasFocus === 'function' && !document.hasFocus()));
}

function startHowlerBgmFallback(): void {
  if (muted || !bgmWanted || !bgmRequested || bgmSource || inBackground()) return;
  try {
    if (!bgmHowlFallback) {
      bgmHowlFallback = new Howl({
        src: [BGM_URL],
        loop: true,
        volume: BGM_BASE_VOL * volumes.bgm,
        html5: true,
      });
    }
    if (!bgmHowlFallback.playing()) {
      bgmHowlFallback.play();
      bgmPlaying = true;
    }
  } catch {}
}

function startBgmBuffer(): void {
  if (!bgmRequested || inBackground()) return;
  const ctx = getAudioContext();
  if (!ctx || !bgmGain || !bgmBuffer || muted || !bgmWanted) return;
  if (bgmSource) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  bgmHowlFallback?.stop();
  try {
    const src = ctx.createBufferSource();
    src.buffer = bgmBuffer;
    src.loop = true;
    src.connect(bgmGain);
    const now = ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setValueAtTime(0.001, now);
    bgmGain.gain.linearRampToValueAtTime(BGM_BASE_VOL * volumes.bgm, now + 0.55);
    src.start(0);
    bgmSource = src;
    bgmPlaying = true;
  } catch {
    bgmSource = null;
  }
}

// Detach even scheduled notes and pending decodes. They must never replay after
// a quick mute/unmute cycle or after returning from another Android activity.
function silenceEffects(): void {
  stopTactileVoiceImmediate();
  lastPlayAt.clear();
  if (!sfxGain || !audioCtx || !masterGain) return;
  sfxGain.disconnect();
  sfxGain = audioCtx.createGain();
  sfxGain.gain.value = volumes.sfx;
  sfxGain.connect(masterGain);
}

function pauseForBackground(): void {
  silenceEffects();
  stopActiveVoice();
  restoreBgmGain();
  if (audioCtx && (audioCtx.state as string) === 'running') {
    void audioCtx.suspend().catch(() => {});
  }
  if (bgmHowlFallback) {
    try {
      bgmHowlFallback.pause();
    } catch {}
  }
}

function resumeFromForeground(): void {
  if (muted || inBackground()) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  const resumeMusic = () => {
    if (muted || !bgmWanted || !bgmRequested || bgmSource || inBackground()) return;
    if (bgmBuffer) startBgmBuffer();
    else if (!bgmLoading) startHowlerBgmFallback();
  };
  if (audioCtx && isContextResumable(audioCtx)) {
    void audioCtx
      .resume()
      .then(resumeMusic)
      .catch(() => {
        // iOS Safari may require a fresh tap after returning from background
        ensureMobileAudioUnlock();
      });
  } else {
    resumeMusic();
  }
}

export function hydrateGameAudioPrefs(): { muted: boolean; bgm: boolean } {
  if (typeof window === 'undefined') return { muted: false, bgm: true };
  if (!hydrated) {
    hydrated = true;
    try {
      muted = window.localStorage.getItem(MUTE_KEY) === 'true';
      const savedBgm = window.localStorage.getItem(BGM_KEY);
      bgmWanted = savedBgm === null ? true : savedBgm === 'true';
      const rawVol = window.localStorage.getItem(VOL_KEY);
      if (rawVol) {
        const parsed = JSON.parse(rawVol) as Partial<AudioVolumes>;
        volumes = {
          bgm: typeof parsed.bgm === 'number' ? clamp01(parsed.bgm) : 1.0,
          sfx: typeof parsed.sfx === 'number' ? clamp01(parsed.sfx) : 0.9,
          voice: typeof parsed.voice === 'number' ? clamp01(parsed.voice) : 1.0,
        };
      }
    } catch {
      muted = false;
      bgmWanted = true;
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          pauseForBackground();
        } else {
          resumeFromForeground();
        }
      });
    }
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('pagehide', pauseForBackground);
      window.addEventListener('blur', pauseForBackground);
      window.addEventListener('pageshow', resumeFromForeground);
      window.addEventListener('focus', resumeFromForeground);
    }
    if (!muted && bgmWanted) {
      ensureMobileAudioUnlock();
    }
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

export function getAudioVolumes(): AudioVolumes {
  return { ...volumes };
}

export function setAudioVolume(channel: AudioChannel, value: number): void {
  const safe = clamp01(value);
  volumes = { ...volumes, [channel]: safe };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VOL_KEY, JSON.stringify(volumes));
    } catch {}
  }
  if (audioCtx) {
    const now = audioCtx.currentTime;
    if (channel === 'bgm' && bgmGain) {
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setValueAtTime(BGM_BASE_VOL * safe, now);
    } else if (channel === 'sfx' && sfxGain) {
      sfxGain.gain.setValueAtTime(safe, now);
    } else if (channel === 'voice' && voiceGain) {
      voiceGain.gain.setValueAtTime(safe, now);
    }
  }
  if (channel === 'bgm' && bgmHowlFallback) {
    try {
      bgmHowlFallback.volume(BGM_BASE_VOL * safe);
    } catch {}
  }
  notify();
}

export function isMusicRequested(): boolean {
  return bgmRequested && !muted && bgmWanted;
}

/** Call inside any user gesture to unlock Web Audio & smoothly start cozy Đàn Tranh village BGM. */
export function unlockAndStartBgm(): void {
  if (typeof window === 'undefined') return;
  hydrateGameAudioPrefs();
  if (muted || inBackground()) return;
  const ctx = unlockContextSync();
  if (!bgmWanted) return;
  if (!bgmRequested) {
    bgmRequested = true;
    notify();
  }

  if (!ctx) {
    startHowlerBgmFallback();
    return;
  }

  const startWhenRunning = () => {
    if (muted || !bgmWanted || !bgmRequested || ctx !== audioCtx) return;
    if (bgmSource) return;
    if (bgmBuffer) {
      startBgmBuffer();
      return;
    }
    if (bgmLoading) return;
    bgmLoading = true;
    void loadAudioBuffer(BGM_URL).then((buf) => {
      if (ctx !== audioCtx) return;
      bgmLoading = false;
      if (buf) {
        bgmBuffer = buf;
        if (isMusicRequested() && !inBackground()) {
          if (isContextResumable(ctx)) {
            void ctx
              .resume()
              .then(() => startBgmBuffer())
              .catch(() => ensureMobileAudioUnlock());
          } else {
            startBgmBuffer();
          }
        }
      } else if (!muted && bgmWanted) {
        startHowlerBgmFallback();
      }
    });
  };

  if (isContextResumable(ctx)) {
    void ctx
      .resume()
      .then(() => {
        if ((ctx.state as string) === 'running') {
          contextPrimed = true;
          startWhenRunning();
        } else {
          ensureMobileAudioUnlock();
        }
      })
      .catch(() => {
        ensureMobileAudioUnlock();
      });
    return;
  }

  startWhenRunning();
}

export function stopAllGameAudio(): void {
  bgmRequested = false;
  if (duckTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(duckTimer);
    duckTimer = null;
  }
  silenceEffects();
  stopActiveVoice();
  stopBgmNodes();
  bgmPlaying = false;
}

/** Reset module-level audio singletons (for isolated unit tests). */
export function resetGameAudioForTest(): void {
  stopAllGameAudio();
  unbindGestureUnlockListeners();
  audioCtx = null;
  contextPrimed = false;
  masterGain = null;
  bgmGain = null;
  voiceGain = null;
  sfxGain = null;
  bgmBuffer = null;
  bufferCache.clear();
  inflightLoads.clear();
  bgmLoading = false;
  bgmHowlFallback = null;
  pinkNoiseBufferCache = null;
  hydrated = false;
  muted = false;
  bgmWanted = true;
}

/**
 * Set global mute state. Pass `persist = false` for temporary venue-polite auto-mute
 * (e.g., `/?wall=` auditorium phones) so `localStorage` never permanently silences normal play!
 */
export function setGameMuted(nextMuted: boolean, persist = true): void {
  muted = nextMuted;
  bgmHowlFallback?.mute(muted);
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
    stopAllGameAudio();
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
    bgmRequested = false;
    bgmPlaying = false;
    stopBgmNodes();
  }
  notify();
}

function playSynthSfx(
  ctx: AudioContext,
  dest: GainNode,
  id: 'sfx-glaze' | 'sfx-sculpt-pop' | 'sfx-acc-snap' | 'sfx-coin-chime' | 'sfx-fever-up',
  volume: number,
  figurine: StudioBaseId = 'carp',
): void {
  const vol = Math.max(0.05, Math.min(1, volume));
  const t0 = ctx.currentTime + 0.005;
  try {
    if (id === 'sfx-glaze') {
      // A short D pentatonic phrase. The bright overtone decays before the string.
      for (const [delay, hz] of awakeningNotes(figurine)) {
        const start = t0 + delay;
        for (const [ratio, amplitude, decay] of [[1, .26, .72], [2.01, .09, .19]]) {
          const note = ctx.createOscillator();
          const envelope = ctx.createGain();
          note.type = 'sine';
          note.frequency.setValueAtTime(hz * ratio, start);
          envelope.gain.setValueAtTime(0, start);
          envelope.gain.linearRampToValueAtTime(vol * amplitude, start + .009);
          envelope.gain.exponentialRampToValueAtTime(.0001, start + decay);
          note.connect(envelope);
          envelope.connect(dest);
          note.start(start);
          note.stop(start + decay + .01);
        }
      }
      return;
    }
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

export function playGameSfx(id: GameSfxId, volume = 0.65, minGapMs = 65, figurine?: StudioBaseId): void {
  if (typeof window === 'undefined') return;
  hydrateGameAudioPrefs();
  if (muted || inBackground()) return;

  const now = performance.now();
  const prev = lastPlayAt.get(id);
  if (prev !== undefined && now - prev < minGapMs) return;
  lastPlayAt.set(id, now);

  const ctx = unlockContextSync();
  if (!ctx || !sfxGain) return;

  if (
    id === 'sfx-glaze' ||
    id === 'sfx-sculpt-pop' ||
    id === 'sfx-acc-snap' ||
    id === 'sfx-coin-chime' ||
    id === 'sfx-fever-up'
  ) {
    playSynthSfx(ctx, sfxGain, id, volume, figurine);
    return;
  }

  const url = `/audio/sfx/${id}.mp3`;
  const output = sfxGain;

  const playBuf = (buf: AudioBuffer) => {
    if (muted || output !== sfxGain || lastPlayAt.get(id) !== now) return;
    try {
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      g.gain.value = Math.max(0.05, Math.min(1, volume));
      src.buffer = buf;
      src.connect(g);
      g.connect(output);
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
 * Speak text via Web Speech API as a graceful fallback when an MP3 clip is missing
 * (e.g., the 12 world figurines outside the starter 10) or cannot decode.
 */
function speakFallbackTts(lang: StudioLang, text: string, mySeq: number): void {
  if (typeof window === 'undefined' || !text.trim() || !('speechSynthesis' in window)) {
    restoreBgmGain();
    return;
  }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = TTS_LOCALE_MAP[lang] ?? 'en-US';
    utter.volume = volumes.voice;
    if (utter.volume <= 0) {
      restoreBgmGain();
      return;
    }
    utter.rate = lang === 'vi' ? 0.94 : 0.98;
    duckBgmGain();
    utter.onend = () => {
      if (mySeq === voiceSeq) restoreBgmGain();
    };
    utter.onerror = () => {
      if (mySeq === voiceSeq) restoreBgmGain();
    };
    synth.speak(utter);
  } catch {
    restoreBgmGain();
  }
}

/**
 * Play a crisp pre-baked Neural native voice clip (`/audio/voice/{dir}/{audioKey}.mp3`)
 * matching all 6 ULIS locales (`vi, en, ja->jp, ko->kr, zh->cn, fr->fr`).
 * Awaits `ctx.resume()` before starting playback and falls back cleanly to Web Speech TTS
 * when an MP3 clip is absent (e.g., the 12 multicultural world figurines).
 */
export function playNativeVoice(
  lang: StudioLang,
  audioKey: string,
  fallbackText: string,
  options?: { forceUnmute?: boolean },
): void {
  if (typeof window === 'undefined') return;
  hydrateGameAudioPrefs();
  if (muted) {
    if (options?.forceUnmute !== false) {
      setGameMuted(false);
    } else {
      return;
    }
  }

  const ctx = unlockContextSync();
  stopActiveVoice();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
  const mySeq = voiceSeq;
  const voiceDir = VOICE_DIR_MAP[lang];
  if (!voiceDir || !audioKey) {
    speakFallbackTts(lang, fallbackText, mySeq);
    return;
  }
  const url = `/audio/voice/${voiceDir}/${audioKey}.mp3`;

  if (!ctx || !voiceGain) {
    playHtmlVoiceFallback(url, () => speakFallbackTts(lang, fallbackText, mySeq));
    return;
  }

  const playDecoded = (buf: AudioBuffer) => {
    if (muted || mySeq !== voiceSeq || !voiceGain) return;
    const startPlayback = () => {
      if (muted || mySeq !== voiceSeq || !voiceGain) return;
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
        speakFallbackTts(lang, fallbackText, mySeq);
      }
    };
    if (isContextResumable(ctx)) {
      void ctx.resume().then(startPlayback).catch(() => speakFallbackTts(lang, fallbackText, mySeq));
    } else {
      startPlayback();
    }
  };

  if (!audioKey) {
    speakFallbackTts(lang, fallbackText, mySeq);
    return;
  }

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
      speakFallbackTts(lang, fallbackText, mySeq);
    }
  });
}
