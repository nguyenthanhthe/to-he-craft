// ponytail: zero-dependency synthesized Web Audio feedback for Tò He (Tactile Earcons)
// Inspired by Vietnamese folk acoustics: ceramic tap, bamboo clack, pentatonic chime.
// v2 — master volume chain + real-time activity events for the header equalizer bars.

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let compressor: DynamicsCompressorNode | null = null;
let isMuted = false;
let volume = 0.85;
/** AudioContext chỉ được tạo sau cú chạm/phím đầu tiên (autoplay policy iOS/Safari). */
let audioUnlocked = false;
let silentPrimed = false;

const SOUND_STORAGE_KEY = 'tohe_sound_muted';
const VOLUME_STORAGE_KEY = 'tohe_sound_volume';

/** Phát sự kiện cho UI thanh equalizer phản hồi thời gian thực.
    Chỉ phát khi âm thật sự vang (đã mở khóa, không mute, ctx running). */
function emitActivity(kind: string): void {
  if (typeof window === 'undefined') return;
  if (!audioUnlocked || isMuted) return;
  if (audioCtx && audioCtx.state !== 'running') return;
  window.dispatchEvent(new CustomEvent('tohe_sound_activity', { detail: { kind } }));
}

function readStoredVolume(): number {
  if (typeof window === 'undefined') return 0.85;
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    const parsed = raw === null ? NaN : Number.parseFloat(raw);
    return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0.85;
  } catch {
    return 0.85;
  }
}

function ensureNodes(ctx: AudioContext): GainNode {
  if (!masterGain) {
    masterGain = ctx.createGain();
    masterGain.gain.value = isMuted ? 0 : volume;
    if (typeof ctx.createDynamicsCompressor === 'function') {
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(14, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.16, ctx.currentTime);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
    } else {
      masterGain.connect(ctx.destination);
    }
  }
  return masterGain;
}

/** Play a 1-sample silent buffer synchronously inside a touch/click gesture (required for iOS Safari WebKit). */
function primeSilentBuffer(ctx: AudioContext): void {
  if (silentPrimed) return;
  try {
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
    silentPrimed = true;
  } catch {}
}

/**
 * Synchronously create & resume the shared Web Audio context inside any user gesture
 * (tap, click, touchend, keydown). Safe to call repeatedly across iOS/Android/Desktop.
 */
export function unlockAudioNow(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  audioUnlocked = true;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (!audioCtx) return null;
  ensureNodes(audioCtx);
  primeSilentBuffer(audioCtx);
  const state = audioCtx.state as string;
  if (state === 'suspended' || state === 'interrupted') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Initialize mute state from localStorage if in browser
if (typeof window !== 'undefined') {
  try {
    isMuted = localStorage.getItem(SOUND_STORAGE_KEY) === 'true';
    volume = readStoredVolume();
  } catch {
    isMuted = false;
    volume = 0.85;
  }

  // Mở khóa AudioContext trên mọi loại cử chỉ (iOS Safari yêu cầu touchend/click,
  // chỉ gỡ listener khi ctx thực sự chuyển sang 'running').
  const GESTURES = ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'] as const;
  const unlock = () => {
    const ctx = unlockAudioNow();
    if (ctx && ctx.state === 'running') {
      for (const ev of GESTURES) window.removeEventListener(ev, unlock, true);
    }
  };
  for (const ev of GESTURES) {
    window.addEventListener(ev, unlock, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && audioCtx && !isMuted) {
      const state = audioCtx.state as string;
      if (state === 'suspended' || state === 'interrupted') {
        audioCtx.resume().catch(() => {});
      }
    }
  });
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioUnlocked) return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx) {
    const state = audioCtx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      audioCtx.resume().catch(() => {});
    }
  }
  return audioCtx;
}

export function isAudioMuted(): boolean {
  return isMuted;
}

/**
 * Set mute state explicitly. When `persist` is false, applies only for the current
 * session (e.g. phones joining `/stage` via `?wall=CODE` start quietly by default).
 */
export function setAudioMuted(next: boolean, persist = true): boolean {
  isMuted = next;
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(isMuted ? 0 : volume, audioCtx.currentTime, 0.015);
  }
  if (typeof window !== 'undefined') {
    if (persist) {
      try {
        localStorage.setItem(SOUND_STORAGE_KEY, String(isMuted));
      } catch {}
    }
    window.dispatchEvent(new CustomEvent('tohe_sound_change', { detail: { isMuted } }));
    if (!isMuted) {
      unlockAudioNow();
      emitActivity('unmute');
    }
  }
  return isMuted;
}

/**
 * Shared Web Audio bus for procedural folk music, tactile clay SFX, and neural TTS.
 * Deliberately does NOT call `emitActivity()` so ambient music loops never lock
 * the `SoundControl` equalizer bar animation.
 */
export function getSharedAudioBus(): { ctx: AudioContext; masterGain: GainNode } | null {
  if (isMuted) return null;
  const ctx = getAudioContext();
  if (!ctx) return null;
  const gain = ensureNodes(ctx);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  return { ctx, masterGain: gain };
}

export function toggleAudioMute(): boolean {
  const nextMuted = setAudioMuted(!isMuted, true);
  if (!nextMuted) {
    unlockAudioNow();
    playTileTap();
  }
  return nextMuted;
}

export function getSoundVolume(): number {
  return volume;
}

export function setSoundVolume(next: number): void {
  volume = Math.min(1, Math.max(0, next));
  if (masterGain && audioCtx && !isMuted) {
    masterGain.gain.setTargetAtTime(volume, audioCtx.currentTime, 0.02);
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {}
    window.dispatchEvent(
      new CustomEvent('tohe_sound_volume_change', { detail: { volume } }),
    );
    emitActivity('volume');
  }
}

/** Kết nối một GainNode con vào chuỗi master (sau khi check muted). */
function connectToMaster(ctx: AudioContext, gain: GainNode): void {
  gain.connect(ensureNodes(ctx));
}

function scheduleTap(
  type: OscillatorType,
  startFreq: number,
  endFreq: number,
  duration: number,
  peakGain: number,
  kind: string,
): void {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, now);
  if (endFreq !== startFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration * 0.9);
  }
  gain.gain.setValueAtTime(peakGain, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.005);

  osc.connect(gain);
  connectToMaster(ctx, gain);
  osc.start(now);
  osc.stop(now + duration + 0.01);
  emitActivity(kind);
}

/**
 * Ceramic tap — tiếng gõ gốm sành nhẹ (50ms)
 * Dùng cho: chọn thẻ, chạm từ vựng.
 */
export function playTileTap(): void {
  scheduleTap('sine', 860, 340, 0.05, 0.22, 'tap');
}

/**
 * Mechanical button press — tiếng nhấn nút tactile đanh gọn (45ms)
 * Dùng cho: các nút thao tác như Xáo trộn, Bỏ chọn, Gợi ý, Kiểm tra, Tạo phòng.
 */
export function playButtonPress(): void {
  scheduleTap('triangle', 540, 260, 0.045, 0.2, 'press');
}

/**
 * Tab switch — tiếng lướt êm dịu (40ms)
 * Dùng cho: chuyển đổi chế độ Thang từ / Nối chủ đề / Đa nghĩa và chọn 6 Khoa Festival.
 */
export function playTabSwitch(): void {
  scheduleTap('sine', 680, 520, 0.04, 0.16, 'tab');
}

/**
 * Theme select — tiếng chọn chủ đề A, B, C, D (60ms)
 * Dùng cho: bấm chọn Chủ đề mục tiêu trong Chế độ Nối 4×4.
 */
export function playThemeSelect(): void {
  scheduleTap('sine', 440, 660, 0.055, 0.18, 'theme');
}

/**
 * Bamboo slide — tiếng lách cách tre nứa (80ms)
 * Dùng cho: trượt thang từ vựng A2→C2, hoán đổi vị trí thẻ.
 */
export function playBambooSlide(): void {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1200, 1600].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + idx * 0.025;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.04);

    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    osc.connect(gain);
    connectToMaster(ctx, gain);
    osc.start(t);
    osc.stop(t + 0.05);
  });
  emitActivity('slide');
}

function playPentatonicNotes(
  notes: number[],
  stepMs: number,
  noteDuration: number,
  peakGain: number,
  kind: string,
): void {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const startTime = now + idx * stepMs;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + noteDuration);

    osc.connect(gain);
    connectToMaster(ctx, gain);
    osc.start(startTime);
    osc.stop(startTime + noteDuration + 0.03);
  });
  emitActivity(kind);
}

/**
 * Pentatonic Chime — tiếng chuông khánh ngũ cung thanh thoát (300ms)
 * Dùng cho: ghép đúng nhóm 4×4 Collocation, khớp từ đa nghĩa, lượt hội thoại tốt.
 */
export function playSuccessChime(): void {
  playPentatonicNotes([1046.5, 1318.5, 1567.9], 0.045, 0.32, 0.18, 'chime');
}

/**
 * Streak Chime — chuông ngũ cung leo bậc theo chuỗi điểm tốt hiện tại.
 * Chuỗi càng dài, quãng càng vươn cao (C5 → C6) — phản hồi tiến bộ thời gian thực.
 */
export function playStreakChime(streak: number): void {
  const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5 D5 E5 G5 A5 C6
  const count = Math.min(scale.length, Math.max(2, streak + 1));
  playPentatonicNotes(scale.slice(0, count), 0.06, 0.22, 0.15, 'streak');
}

/**
 * Score Ping — tiếng gốm chấm dòng điểm mới trong phòng học (theo thứ hạng).
 * Hạng càng cao, âm càng trong — nghe là biết bạn vừa vượt lên.
 */
export function playScorePing(rank: number): void {
  const base = 1174.7; // D6
  const freq = base * Math.pow(0.93, Math.min(6, Math.max(0, rank - 1)));
  scheduleTap('sine', freq, freq * 0.82, 0.14, 0.2, 'score');
}

/**
 * Soft Warning — cảnh báo nhẹ nhàng (150ms)
 * Dùng cho: chọn nhầm nhóm, còn 1 lượt thử cuối cùng, lượt hội thoại chưa đạt.
 */
export function playSoftWarning(): void {
  scheduleTap('triangle', 260, 220, 0.14, 0.14, 'warn');
}

/**
 * Victory Celebration — chuông trống hội ăn mừng (450ms)
 * Dùng cho: hoàn thành trọn vẹn toàn bộ bàn chơi hoặc combo Critical 1.5×.
 */
export function playVictoryCelebration(): void {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Drum thud (tiếng trống trầm ấm)
  const drumOsc = ctx.createOscillator();
  const drumGain = ctx.createGain();
  drumOsc.type = 'sine';
  drumOsc.frequency.setValueAtTime(140, now);
  drumOsc.frequency.exponentialRampToValueAtTime(45, now + 0.25);
  drumGain.gain.setValueAtTime(0.38, now);
  drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  drumOsc.connect(drumGain);
  connectToMaster(ctx, drumGain);
  drumOsc.start(now);
  drumOsc.stop(now + 0.3);

  // Pentatonic celebration arpeggio
  const notes = [784.0, 1046.5, 1318.5, 1568.0, 2093.0]; // G5, C6, E6, G6, C7
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + 0.08 + idx * 0.06;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    osc.connect(gain);
    connectToMaster(ctx, gain);
    osc.start(t);
    osc.stop(t + 0.38);
  });
  emitActivity('victory');
}

let lastWhistleAt = 0;

/**
 * Tò Te Whistle — âm sắc còi tre nguyên bản nghề nặn Tò He dân gian (<180ms).
 * Dùng khi mở khóa tượng Tò He mới trên Mẹt hoặc hoàn thành Daily Challenge.
 */
export function playToTeWhistle(): void {
  if (isMuted) return;
  const nowMs = Date.now();
  if (nowMs - lastWhistleAt < 180) return;
  lastWhistleAt = nowMs;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes: Array<{ freq: number; start: number; dur: number }> = [
    { freq: 659.25, start: 0, dur: 0.085 },    // E5 — "tò"
    { freq: 880.0, start: 0.085, dur: 0.115 }, // A5 — "te"
  ];

  for (const n of notes) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const t = now + n.start;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.freq * 0.96, t);
    osc.frequency.exponentialRampToValueAtTime(n.freq, t + 0.025);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(n.freq * 1.4, t);
    filter.Q.setValueAtTime(2.2, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

    osc.connect(filter);
    filter.connect(gain);
    connectToMaster(ctx, gain);

    osc.start(t);
    osc.stop(t + n.dur + 0.02);
  }
  emitActivity('victory');
}
