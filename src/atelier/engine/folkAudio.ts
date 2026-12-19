/**
 * Procedural Vietnamese Pentatonic Folk Music ("Đàn Tranh", Wooden "Phách" & Bamboo Chimes)
 * plus Tactile Clay Squish, Clay Snap-Pop, Bamboo-Comb Carving, Spotlight Ceramic Ping,
 * Celebration Fanfare & Stage Arrival Audio Engine.
 *
 * Uses `getSharedAudioBus()` from `audioFeedback.ts` without emitting `tohe_sound_activity`
 * on ambient music loops so `SoundControl.tsx` stays responsive.
 */
import {
  getSharedAudioBus,
  isAudioMuted,
  playToTeWhistle,
  setAudioMuted,
  unlockAudioNow,
} from '@/lib/audioFeedback';

const MUSIC_STORAGE_KEY = 'tohe_atelier_music_enabled';

// Vietnamese Ngũ Cung Northern pentatonic scale (Hò - Xự - Xang - Xê - Cống in D major pentatonic)
export const PENTATONIC_HZ: readonly number[] = [
  293.66, // 0: D4
  329.63, // 1: E4
  392.0,  // 2: G4
  440.0,  // 3: A4
  493.88, // 4: B4
  587.33, // 5: D5
  659.25, // 6: E5
  783.99, // 7: G5
  880.0,  // 8: A5
  1174.66, // 9: D6
];

// Two-phrase A/B Northern folk melody (calming, lyrical & non-repetitive; -1 = breath/rest)
export const FOLK_MELODY_A: readonly number[] = [
  5, 6, 7, -1, 6, 5, 3, -1,
  4, 5, 3, 2, 0, -1, 2, 3,
  5, -1, 7, 6, 5, 3, 4, -1,
];

export const FOLK_MELODY_B: readonly number[] = [
  3, 5, 6, -1, 8, 7, 6, -1,
  5, 3, 4, 2, 3, -1, 5, 6,
  7, -1, 5, 4, 3, 2, 0, -1,
];

const BASS_DRONE_A: readonly number[] = [0, -1, -1, 2, -1, -1, 3, -1, 0, -1, -1, 1];
const BASS_DRONE_B: readonly number[] = [0, -1, -1, 3, -1, -1, 2, -1, 3, -1, -1, 0];

let musicEnabled = false;
let musicTimer: number | null = null;
let stepIndex = 0;
let lastSquishAt = 0;
let lastSnapAt = 0;
let lastCarveAt = 0;
let lastStageArrivalAt = 0;
let noiseBufferCache: AudioBuffer | null = null;
let listenersBound = false;

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Warm pink-tinted noise (soft organic clay & wooden transient texture, never harsh static)
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.08 * white) / 1.08;
    data[i] = last * 3.2;
  }
  noiseBufferCache = buffer;
  return buffer;
}

/**
 * Plucked Vietnamese đàn tranh zither voice with authentic fingernail plectrum ("móng gảy")
 * transient attack, 2nd & 3rd harmonic string shimmer, and warm soundboard lowpass decay.
 */
function pluckDanTranh(
  ctx: AudioContext,
  dest: GainNode,
  freq: number,
  volume: number,
  durationSec: number,
  bendRatio = 1,
  startOffsetSec = 0,
): void {
  const safeFreq = Number.isFinite(freq) && freq > 20 ? freq : 440;
  const safeVol = Math.max(0.001, Number.isFinite(volume) ? volume : 0.05);
  const safeDur = Math.max(0.08, Number.isFinite(durationSec) ? durationSec : 0.5);
  const safeBend = Number.isFinite(bendRatio) && bendRatio > 0.25 ? bendRatio : 1;
  const now = ctx.currentTime + Math.max(0, Number.isFinite(startOffsetSec) ? startOffsetSec : 0);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const osc3 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = 'triangle';
  osc2.type = 'sine';
  osc3.type = 'triangle';

  // Traditional "nhấn" pitch ornament glide into target note
  osc1.frequency.setValueAtTime(safeFreq * safeBend, now);
  osc1.frequency.exponentialRampToValueAtTime(safeFreq, now + 0.085);
  osc2.frequency.setValueAtTime(safeFreq * 2 * (safeBend === 1 ? 1 : 0.992), now);
  osc2.frequency.exponentialRampToValueAtTime(safeFreq * 2, now + 0.085);
  osc3.frequency.setValueAtTime(safeFreq * 3, now);

  // Soundboard body filter sweeps from bright pluck down to warm wood resonance
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(5400, safeFreq * 5.2), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(460, safeFreq * 1.45), now + safeDur);
  filter.Q.value = 1.25;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(safeVol, now + 0.009);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0006, safeVol * 0.28), now + safeDur * 0.42);
  gain.gain.exponentialRampToValueAtTime(0.0006, now + safeDur);

  const overtone2Gain = ctx.createGain();
  overtone2Gain.gain.value = 0.26;

  // Fast-decaying 3rd harmonic gives crisp silk/steel đàn tranh plucked-string transient
  const overtone3Gain = ctx.createGain();
  overtone3Gain.gain.setValueAtTime(0.14, now);
  overtone3Gain.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.16, safeDur * 0.35));

  osc1.connect(filter);
  osc2.connect(overtone2Gain);
  overtone2Gain.connect(filter);
  osc3.connect(overtone3Gain);
  overtone3Gain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  // Subtle fingernail-pluck transient click (12ms bandpass micro-burst)
  const clickSrc = ctx.createBufferSource();
  clickSrc.buffer = getNoiseBuffer(ctx);
  const clickBp = ctx.createBiquadFilter();
  clickBp.type = 'bandpass';
  clickBp.frequency.value = Math.min(3600, Math.max(1200, safeFreq * 3.1));
  clickBp.Q.value = 2.6;
  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(Math.max(0.0008, safeVol * 0.34), now);
  clickGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.022);
  clickSrc.connect(clickBp);
  clickBp.connect(clickGain);
  clickGain.connect(dest);

  osc1.start(now);
  osc2.start(now);
  osc3.start(now);
  clickSrc.start(now);
  osc1.stop(now + safeDur + 0.04);
  osc2.stop(now + safeDur + 0.04);
  osc3.stop(now + safeDur + 0.04);
  clickSrc.stop(now + 0.03);
}

/** Soft traditional Vietnamese wooden "phách" bamboo-clapper accent. */
function playPhachClick(
  ctx: AudioContext,
  dest: GainNode,
  volume: number,
  accentHigh = false,
): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const bp = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  const startHz = accentHigh ? 1480 : 1080;
  osc.frequency.setValueAtTime(startHz, now);
  osc.frequency.exponentialRampToValueAtTime(startHz * 0.62, now + 0.032);

  bp.type = 'bandpass';
  bp.frequency.value = accentHigh ? 1650 : 1220;
  bp.Q.value = 3.2;

  gain.gain.setValueAtTime(0.0005, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.042);

  osc.connect(bp);
  bp.connect(gain);
  gain.connect(dest);
  osc.start(now);
  osc.stop(now + 0.048);
}

function tickFolkMusic(): void {
  if (!musicEnabled || isAudioMuted()) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

  const bus = getSharedAudioBus();
  if (!bus) return;

  const phraseLen = FOLK_MELODY_A.length;
  const cycleStep = stepIndex % (phraseLen * 2);
  const inPhraseB = cycleStep >= phraseLen;
  const localStep = cycleStep % phraseLen;
  const melody = inPhraseB ? FOLK_MELODY_B : FOLK_MELODY_A;
  const bassSeq = inPhraseB ? BASS_DRONE_B : BASS_DRONE_A;

  const noteIdx = melody[localStep];
  if (noteIdx >= 0) {
    const freq = PENTATONIC_HZ[noteIdx];
    // Subtle expressive "nhấn" pitch ornament on phrase peaks & openings
    const bend = localStep % 6 === 0 ? 0.962 : localStep === 18 ? 1.028 : 1;
    const dur = localStep === 12 || localStep === 22 ? 1.15 : 0.94;
    pluckDanTranh(bus.ctx, bus.masterGain, freq, 0.22, dur, bend);
  }

  const bassIdx = bassSeq[localStep % bassSeq.length];
  if (bassIdx >= 0) {
    const bassFreq = PENTATONIC_HZ[bassIdx] * 0.5;
    pluckDanTranh(bus.ctx, bus.masterGain, bassFreq, 0.14, 1.38, 1);
  }

  // Gentle wooden "phách" bamboo clapper heartbeat on calm folk pulse
  if (localStep % 8 === 0) {
    playPhachClick(bus.ctx, bus.masterGain, 0.08, false);
  } else if (localStep % 8 === 6) {
    playPhachClick(bus.ctx, bus.masterGain, 0.055, true);
  }

  // Delicate bamboo wind-chime shimmer on alternating phrase midpoints
  if (localStep % 8 === 4) {
    const chimePool = inPhraseB ? [5, 7, 8] : [6, 5, 8];
    const chimeHz = PENTATONIC_HZ[chimePool[(localStep / 8) | 0] % chimePool.length] * 2;
    pluckDanTranh(bus.ctx, bus.masterGain, Math.min(1760, chimeHz), 0.07, 0.58, 1);
  }

  stepIndex = (stepIndex + 1) % (phraseLen * 2);
}

function stopLoopTimer(): void {
  if (musicTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}

function startLoopTimer(): void {
  if (typeof window === 'undefined') return;
  stopLoopTimer();
  musicTimer = window.setInterval(tickFolkMusic, 510);
}

function ensureLifecycleListeners(): void {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;

  window.addEventListener('tohe_sound_change', (e: Event) => {
    const detail = (e as CustomEvent<{ isMuted: boolean }>).detail;
    if (detail?.isMuted) {
      stopLoopTimer();
    } else if (musicEnabled && musicTimer === null) {
      startLoopTimer();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      stopLoopTimer();
    } else if (musicEnabled && !isAudioMuted() && musicTimer === null) {
      startLoopTimer();
    }
  });
}

export function isFolkMusicEnabled(): boolean {
  return musicEnabled;
}

/** Stop the active folk BGM loop cleanly on component unmount without overwriting saved preference. */
export function stopFolkMusicSession(): void {
  musicEnabled = false;
  stopLoopTimer();
}

export function hydrateFolkMusicPreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    musicEnabled = window.localStorage.getItem(MUSIC_STORAGE_KEY) === 'true';
  } catch {
    musicEnabled = false;
  }
  return musicEnabled;
}

export function setFolkMusicEnabled(enabled: boolean): void {
  musicEnabled = enabled;
  if (typeof window !== 'undefined') {
    ensureLifecycleListeners();
    try {
      window.localStorage.setItem(MUSIC_STORAGE_KEY, String(enabled));
    } catch {}
  }

  stopLoopTimer();
  if (enabled && typeof window !== 'undefined') {
    const ctx = unlockAudioNow();
    if (isAudioMuted()) {
      setAudioMuted(false, true);
    }
    if (!isAudioMuted()) {
      stopLoopTimer();
      if (ctx && ctx.state !== 'running') {
        ctx
          .resume()
          .then(() => {
            if (musicEnabled && !isAudioMuted()) {
              tickFolkMusic();
            }
          })
          .catch(() => {});
      } else {
        tickFolkMusic();
      }
      startLoopTimer();
    }
  }
}

/** Tactile filtered-noise + warm resonant clay squish SFX during Step 2 kneading. */
export function playClaySquish(intensity = 0.6): void {
  const nowMs = Date.now();
  if (nowMs - lastSquishAt < 85) return;
  lastSquishAt = nowMs;

  const bus = getSharedAudioBus();
  if (!bus) return;
  const { ctx, masterGain } = bus;
  const clamped = Math.max(0.15, Math.min(1, intensity));
  const now = ctx.currentTime;

  // Filtered warm dough noise puff
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(280 + clamped * 240, now);
  bp.frequency.exponentialRampToValueAtTime(140, now + 0.095);
  bp.Q.value = 1.8;

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.001, now);
  nGain.gain.linearRampToValueAtTime(0.16 * clamped, now + 0.018);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  noise.connect(bp);
  bp.connect(nGain);
  nGain.connect(masterGain);
  noise.start(now);
  noise.stop(now + 0.12);

  // Soft elastic dough body pop
  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(165 + clamped * 60, now);
  osc.frequency.exponentialRampToValueAtTime(275 + clamped * 90, now + 0.065);
  oGain.gain.setValueAtTime(0.075 * clamped, now);
  oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  osc.connect(oGain);
  oGain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.09);
}

/**
 * Warm elastic dough pinch-pop SFX when switching folk base, expression,
 * or cultural accessory in Step 3 / Free Atelier / Stage Express.
 */
export function playClaySnap(): void {
  const nowMs = Date.now();
  if (nowMs - lastSnapAt < 55) return;
  lastSnapAt = nowMs;

  const bus = getSharedAudioBus();
  if (!bus) return;
  const { ctx, masterGain } = bus;
  const now = ctx.currentTime;

  // Primary elastic dough pinch bubble (pitch rises crisply then rounds off)
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'sine';
  bodyOsc.frequency.setValueAtTime(210, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(520, now + 0.048);
  bodyOsc.frequency.exponentialRampToValueAtTime(340, now + 0.095);

  bodyGain.gain.setValueAtTime(0.001, now);
  bodyGain.gain.linearRampToValueAtTime(0.14, now + 0.01);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  bodyOsc.connect(bodyGain);
  bodyGain.connect(masterGain);
  bodyOsc.start(now);
  bodyOsc.stop(now + 0.12);

  // Soft warm tactile dough puff
  const puff = ctx.createBufferSource();
  puff.buffer = getNoiseBuffer(ctx);
  const lp = ctx.createBiquadFilter();
  lp.type = 'bandpass';
  lp.frequency.setValueAtTime(620, now);
  lp.Q.value = 1.6;
  const puffGain = ctx.createGain();
  puffGain.gain.setValueAtTime(0.085, now);
  puffGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

  puff.connect(lp);
  lp.connect(puffGain);
  puffGain.connect(masterGain);
  puff.start(now);
  puff.stop(now + 0.06);
}

/**
 * Ascending Vietnamese pentatonic đàn tranh celebration arpeggio paired with
 * the signature crimson "tò te" whistle on Step 4 handover victory!
 */
export function playCelebrationFanfare(): void {
  playToTeWhistle();

  const bus = getSharedAudioBus();
  if (!bus) return;
  const { ctx, masterGain } = bus;

  // Ascending D-major pentatonic bloom (D5 -> E5 -> G5 -> A5 -> D6) with clean speaker headroom
  const fanfareNotes = [
    { hz: PENTATONIC_HZ[5], delay: 0.14, vol: 0.18, dur: 0.56, bend: 0.96 },
    { hz: PENTATONIC_HZ[6], delay: 0.21, vol: 0.19, dur: 0.6, bend: 1 },
    { hz: PENTATONIC_HZ[7], delay: 0.28, vol: 0.2, dur: 0.66, bend: 1 },
    { hz: PENTATONIC_HZ[8], delay: 0.35, vol: 0.21, dur: 0.78, bend: 0.98 },
    { hz: PENTATONIC_HZ[9], delay: 0.43, vol: 0.22, dur: 1.05, bend: 1 },
  ];

  for (const n of fanfareNotes) {
    pluckDanTranh(ctx, masterGain, n.hz, n.vol, n.dur, n.bend, n.delay);
  }
  // Gentle harmonic D4 warmth underpinning the peak chord
  pluckDanTranh(ctx, masterGain, PENTATONIC_HZ[0], 0.12, 0.98, 1, 0.43);
}

/**
 * Gentle Bát Tràng ceramic chime ping when advancing through the Spotlight Tutorial.
 */
export function playSpotlightStep(stepIndexArg = 0): void {
  const bus = getSharedAudioBus();
  if (!bus) return;
  const { ctx, masterGain } = bus;
  const now = ctx.currentTime;

  const baseScale = [587.33, 659.25, 783.99, 880.0]; // D5, E5, G5, A5
  const freq = baseScale[Math.abs(Math.floor(stepIndexArg)) % baseScale.length];

  const mainOsc = ctx.createOscillator();
  const ceramicOver = ctx.createOscillator();
  const mainGain = ctx.createGain();
  const overGain = ctx.createGain();

  mainOsc.type = 'sine';
  ceramicOver.type = 'sine';
  mainOsc.frequency.setValueAtTime(freq, now);
  // Subtle ceramic bell 2.75x partial for delicate handmade stoneware shimmer
  ceramicOver.frequency.setValueAtTime(freq * 2.75, now);

  mainGain.gain.setValueAtTime(0.0005, now);
  mainGain.gain.linearRampToValueAtTime(0.09, now + 0.008);
  mainGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.28);

  overGain.gain.setValueAtTime(0.0005, now);
  overGain.gain.linearRampToValueAtTime(0.025, now + 0.005);
  overGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);

  mainOsc.connect(mainGain);
  ceramicOver.connect(overGain);
  mainGain.connect(masterGain);
  overGain.connect(masterGain);

  mainOsc.start(now);
  ceramicOver.start(now);
  mainOsc.stop(now + 0.31);
  ceramicOver.stop(now + 0.14);
}

/** Crisp wooden bamboo-comb carving scrape SFX during Step 3 detailing. */
export function playCombCarve(): void {
  const nowMs = Date.now();
  if (nowMs - lastCarveAt < 65) return;
  lastCarveAt = nowMs;

  const bus = getSharedAudioBus();
  if (!bus) return;
  const { ctx, masterGain } = bus;
  const now = ctx.currentTime;

  // Short crisp wooden bamboo teeth clicks
  for (let i = 0; i < 2; i += 1) {
    const t = now + i * 0.024;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180 + i * 260, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.028);
    gain.gain.setValueAtTime(0.085, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.036);
  }
}

/** Silky upward-flick bamboo whoosh + soft landing thud when planting onto Stage Tray. */
export function playPlantFlick(): void {
  const bus = getSharedAudioBus();
  if (!bus) return;
  const { ctx, masterGain } = bus;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(980, now + 0.14);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.16, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.18);

  // Soft pentatonic sparkle tip
  pluckDanTranh(ctx, masterGain, 880, 0.12, 0.34, 0.98);
}

/**
 * Rate-limited (>= 1500ms) PA-friendly pentatonic arrival chime for `/stage` projector.
 * Distinct melodic coloring per Festival language index (`0..5`).
 */
export function playStageArrival(langIndex: number): void {
  const nowMs = Date.now();
  if (nowMs - lastStageArrivalAt < 1500) return;
  lastStageArrivalAt = nowMs;

  const bus = getSharedAudioBus();
  if (!bus) return;
  const baseIdx = Math.abs(Math.floor(langIndex)) % 5;

  const chord = [
    PENTATONIC_HZ[baseIdx + 2],
    PENTATONIC_HZ[baseIdx + 4],
    PENTATONIC_HZ[(baseIdx + 6) % PENTATONIC_HZ.length],
  ];

  chord.forEach((freq, i) => {
    window.setTimeout(() => {
      const liveBus = getSharedAudioBus();
      if (!liveBus) return;
      pluckDanTranh(liveBus.ctx, liveBus.masterGain, freq, 0.12, 0.72, 1);
    }, i * 75);
  });
}
