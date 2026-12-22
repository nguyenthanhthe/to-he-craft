import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HAPTIC_PATTERNS,
  HAPTIC_THROTTLE_MS,
  isHapticsSupported,
  isReducedMotionPreferred,
  resetHapticThrottles,
  triggerHaptic,
  type HapticPatternName,
} from '@/game/audio/haptics';
import {
  ensureMobileAudioUnlock,
  getGameAudioState,
  playGameSfx,
  resetGameAudioForTest,
  setGameBgmEnabled,
  setGameMuted,
  startTactileDrag,
  stopAllGameAudio,
  stopTactileDrag,
  unlockAndStartBgm,
  updateTactileDrag,
} from '@/game/audio/soundEngine';

interface MockAudioParamCall {
  method: 'setValueAtTime' | 'linearRampToValueAtTime' | 'exponentialRampToValueAtTime' | 'setTargetAtTime' | 'cancelScheduledValues';
  args: number[];
}

class MockAudioParam {
  value = 0;
  calls: MockAudioParamCall[] = [];

  setValueAtTime(value: number, time: number): this {
    this.value = value;
    this.calls.push({ method: 'setValueAtTime', args: [value, time] });
    return this;
  }

  linearRampToValueAtTime(value: number, time: number): this {
    this.value = value;
    this.calls.push({ method: 'linearRampToValueAtTime', args: [value, time] });
    return this;
  }

  exponentialRampToValueAtTime(value: number, time: number): this {
    this.value = value;
    this.calls.push({ method: 'exponentialRampToValueAtTime', args: [value, time] });
    return this;
  }

  setTargetAtTime(target: number, startTime: number, timeConstant: number): this {
    this.value = target;
    this.calls.push({ method: 'setTargetAtTime', args: [target, startTime, timeConstant] });
    return this;
  }

  cancelScheduledValues(time: number): this {
    this.calls.push({ method: 'cancelScheduledValues', args: [time] });
    return this;
  }
}

class MockNode {
  connectedTo: MockNode[] = [];
  disconnected = false;

  connect(dest: MockNode): MockNode {
    this.connectedTo.push(dest);
    return dest;
  }

  disconnect(): void {
    this.disconnected = true;
  }
}

class MockGainNode extends MockNode {
  gain = new MockAudioParam();
}

class MockBiquadFilterNode extends MockNode {
  type: BiquadFilterType = 'lowpass';
  frequency = new MockAudioParam();
  Q = new MockAudioParam();
}

class MockOscillatorNode extends MockNode {
  type: OscillatorType = 'sine';
  frequency = new MockAudioParam();
  startedAt: number | null = null;
  stoppedAt: number | null = null;

  start(when = 0): void {
    this.startedAt = when;
  }

  stop(when = 0): void {
    this.stoppedAt = when;
  }
}

class MockAudioBuffer {
  readonly sampleRate: number;
  readonly length: number;
  readonly numberOfChannels: number;
  private readonly channels: Float32Array[];

  constructor(channels: number, length: number, sampleRate: number) {
    this.numberOfChannels = channels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.channels = Array.from({ length: channels }, () => new Float32Array(length));
  }

  getChannelData(channel: number): Float32Array {
    return this.channels[channel];
  }
}

class MockBufferSourceNode extends MockNode {
  buffer: MockAudioBuffer | null = null;
  loop = false;
  startedAt: number | null = null;
  stoppedAt: number | null = null;

  start(when = 0): void {
    this.startedAt = when;
  }

  stop(when = 0): void {
    this.stoppedAt = when;
  }
}

class MockAudioContext {
  state: AudioContextState = 'running';
  currentTime = 1.0;
  sampleRate = 44100;
  destination = new MockNode();
  createdBuffers: MockAudioBuffer[] = [];
  bufferSources: MockBufferSourceNode[] = [];
  filters: MockBiquadFilterNode[] = [];
  oscillators: MockOscillatorNode[] = [];
  gains: MockGainNode[] = [];

  createBuffer(channels: number, length: number, sampleRate: number): MockAudioBuffer {
    const buf = new MockAudioBuffer(channels, length, sampleRate);
    this.createdBuffers.push(buf);
    return buf;
  }

  createBufferSource(): MockBufferSourceNode {
    const src = new MockBufferSourceNode();
    this.bufferSources.push(src);
    return src;
  }

  createBiquadFilter(): MockBiquadFilterNode {
    const filter = new MockBiquadFilterNode();
    this.filters.push(filter);
    return filter;
  }

  createOscillator(): MockOscillatorNode {
    const osc = new MockOscillatorNode();
    this.oscillators.push(osc);
    return osc;
  }

  createGain(): MockGainNode {
    const gain = new MockGainNode();
    this.gains.push(gain);
    return gain;
  }

  async resume(): Promise<void> {
    this.state = 'running';
  }

  async suspend(): Promise<void> {
    this.state = 'suspended';
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function setGlobalProp(key: string, value: unknown): () => void {
  const hadOwn = Object.prototype.hasOwnProperty.call(globalThis, key);
  const prevDesc = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, {
    value,
    configurable: true,
    writable: true,
  });
  return () => {
    if (hadOwn && prevDesc) {
      Object.defineProperty(globalThis, key, prevDesc);
    } else {
      delete (globalThis as Record<string, unknown>)[key];
    }
  };
}

test('haptics: invokes bounded patterns, throttles repeated drag ticks, and honors reduced motion & fallbacks', () => {
  const calls: Array<number | number[]> = [];
  let reducedMotion = false;
  let shouldThrow = false;

  const restoreNav = setGlobalProp('navigator', {
    vibrate: (pattern: number | number[]) => {
      if (shouldThrow) throw new Error('vibrate blocked');
      calls.push(pattern);
      return true;
    },
  });
  const restoreWin = setGlobalProp('window', {
    matchMedia: (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? reducedMotion : false,
    }),
  });

  try {
    resetHapticThrottles();
    assert.equal(isHapticsSupported(), true);
    assert.equal(isReducedMotionPreferred(), false);

    // Every named pattern invokes navigator.vibrate with its bounded spec
    const allPatterns: HapticPatternName[] = [
      'press',
      'kneadPulse',
      'sculptStep',
      'carveTick',
      'snap',
      'oops',
    ];
    for (const name of allPatterns) {
      assert.equal(triggerHaptic(name, 1000), true, `${name} should trigger`);
    }
    assert.equal(calls.length, allPatterns.length);
    assert.deepEqual(calls[0], HAPTIC_PATTERNS.press);
    assert.deepEqual(calls[2], [...(HAPTIC_PATTERNS.sculptStep as readonly number[])]);
    assert.deepEqual(calls[4], [...(HAPTIC_PATTERNS.snap as readonly number[])]);

    // Throttling repeated drag ticks
    calls.length = 0;
    assert.equal(triggerHaptic('kneadPulse', 1000 + HAPTIC_THROTTLE_MS.kneadPulse - 1), false);
    assert.equal(triggerHaptic('kneadPulse', 1000 + HAPTIC_THROTTLE_MS.kneadPulse), true);
    assert.equal(triggerHaptic('carveTick', 1000 + HAPTIC_THROTTLE_MS.carveTick - 1), false);
    assert.equal(triggerHaptic('carveTick', 1000 + HAPTIC_THROTTLE_MS.carveTick), true);
    assert.equal(calls.length, 2);

    // prefers-reduced-motion suppresses haptics
    calls.length = 0;
    reducedMotion = true;
    assert.equal(isReducedMotionPreferred(), true);
    assert.equal(triggerHaptic('snap', 5000), false);
    assert.equal(calls.length, 0);

    // Throwing navigator.vibrate fails silently
    reducedMotion = false;
    shouldThrow = true;
    assert.doesNotThrow(() => {
      assert.equal(triggerHaptic('press', 6000), false);
    });
  } finally {
    restoreWin();
    restoreNav();
  }

  // Missing navigator.vibrate (e.g. desktop / iOS Safari) fails silently
  const restoreNoVibrate = setGlobalProp('navigator', {});
  try {
    resetHapticThrottles();
    assert.equal(isHapticsSupported(), false);
    assert.equal(triggerHaptic('press', 7000), false);
  } finally {
    restoreNoVibrate();
  }
});

test('tactile friction synth: start/update/stop lifecycle, idle decay, and mute/visibility teardown', async () => {
  const mockCtx = new MockAudioContext();
  const visListeners = new Set<() => void>();
  const mockDoc = {
    visibilityState: 'visible' as DocumentVisibilityState,
    addEventListener: (type: string, fn: () => void) => {
      if (type === 'visibilitychange') visListeners.add(fn);
    },
    removeEventListener: (type: string, fn: () => void) => {
      if (type === 'visibilitychange') visListeners.delete(fn);
    },
  };
  const storage = new Map<string, string>();
  const mockWin = {
    AudioContext: function MockCtor() {
      return mockCtx;
    },
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
    },
    setTimeout,
    clearTimeout,
  };

  const restoreWin = setGlobalProp('window', mockWin);
  const restoreDoc = setGlobalProp('document', mockDoc);

  try {
    setGameMuted(false, false);

    // 1. Knead voice: pink noise buffer generated & looped, bandpass + sine body modulated smoothly
    startTactileDrag('knead');
    const noiseBufs = mockCtx.createdBuffers.filter((b) => b.length > 1);
    assert.equal(noiseBufs.length, 1, 'pink noise buffer should be generated once');
    const channelData = noiseBufs[0].getChannelData(0);
    let maxAbs = 0;
    for (let i = 0; i < channelData.length; i += 1) {
      const a = Math.abs(channelData[i]);
      if (a > maxAbs) maxAbs = a;
    }
    assert.ok(maxAbs > 0.01 && maxAbs <= 1, `pink noise should be audible and bounded (got ${maxAbs})`);

    const kneadNoiseSrc = mockCtx.bufferSources[mockCtx.bufferSources.length - 1];
    const kneadFilter = mockCtx.filters[mockCtx.filters.length - 1];
    const kneadOsc = mockCtx.oscillators[mockCtx.oscillators.length - 1];
    const kneadVoiceGain = mockCtx.gains[mockCtx.gains.length - 1];
    assert.equal(kneadNoiseSrc.loop, true);
    assert.equal(kneadFilter.type, 'bandpass');
    assert.equal(kneadOsc.type, 'sine');

    updateTactileDrag(0.2, 0.1);
    const slowCutoff = kneadFilter.frequency.value;
    const slowOscHz = kneadOsc.frequency.value;

    updateTactileDrag(0.95, 0.8);
    const fastCutoff = kneadFilter.frequency.value;
    const fastOscHz = kneadOsc.frequency.value;
    assert.ok(fastCutoff > slowCutoff, 'higher drag speed should brighten bandpass cutoff');
    assert.ok(fastOscHz > slowOscHz, 'higher drag speed & progress should raise body pitch');
    assert.ok(
      kneadFilter.frequency.calls.some((c) => c.method === 'setTargetAtTime'),
      'filter frequency should ramp smoothly with setTargetAtTime',
    );

    // 2. Idle decay within 120ms when pointer pauses while down
    await sleep(75);
    assert.ok(
      kneadVoiceGain.gain.calls.some(
        (c) => c.method === 'linearRampToValueAtTime' && c.args[0] <= 0.001,
      ),
      'idle pause while pointer is down should ramp voice gain to near zero within 120ms',
    );

    // 3. Stop disconnects all nodes within 100ms
    stopTactileDrag();
    assert.notEqual(kneadNoiseSrc.stoppedAt, null);
    assert.notEqual(kneadOsc.stoppedAt, null);
    await sleep(90);
    assert.equal(kneadNoiseSrc.disconnected, true);
    assert.equal(kneadFilter.disconnected, true);
    assert.equal(kneadOsc.disconnected, true);
    assert.equal(kneadVoiceGain.disconnected, true);

    // 4. Carve mode: reuses cached pink noise buffer, uses high-Q bandpass + triangle wooden layer
    startTactileDrag('carve');
    assert.equal(
      mockCtx.createdBuffers.filter((b) => b.length > 1).length,
      1,
      'pink noise buffer should be cached and reused',
    );
    const carveFilter = mockCtx.filters[mockCtx.filters.length - 1];
    const carveOsc = mockCtx.oscillators[mockCtx.oscillators.length - 1];
    assert.ok(carveFilter.Q.value >= 7, 'carve mode should use high-Q bandpass scrape');
    assert.equal(carveOsc.type, 'triangle', 'carve mode should use wooden triangle resonator');
    updateTactileDrag(0.85, 0.5);
    assert.ok(carveFilter.frequency.value > 2000);

    // 5. Mute immediately stops & disconnects active voice
    setGameMuted(true, false);
    assert.equal(carveOsc.disconnected, true);
    assert.equal(carveFilter.disconnected, true);

    // Starting while muted is a no-op
    const oscCountWhileMuted = mockCtx.oscillators.length;
    startTactileDrag('sculpt');
    assert.equal(mockCtx.oscillators.length, oscCountWhileMuted);

    // 6. Sculpt mode + stopAllGameAudio immediate teardown
    setGameMuted(false, false);
    startTactileDrag('sculpt');
    const sculptOsc = mockCtx.oscillators[mockCtx.oscillators.length - 1];
    const sculptFilter = mockCtx.filters[mockCtx.filters.length - 1];
    updateTactileDrag(0.6, 0.75);
    assert.ok(sculptFilter.frequency.value > 600);
    stopAllGameAudio();
    assert.equal(sculptOsc.disconnected, true);
    assert.equal(sculptFilter.disconnected, true);

    // 7. Visibility hidden immediately stops & disconnects active voice
    startTactileDrag('knead');
    const hiddenOsc = mockCtx.oscillators[mockCtx.oscillators.length - 1];
    const hiddenFilter = mockCtx.filters[mockCtx.filters.length - 1];
    mockDoc.visibilityState = 'hidden';
    for (const listener of visListeners) listener();
    assert.equal(hiddenOsc.disconnected, true);
    assert.equal(hiddenFilter.disconnected, true);
  } finally {
    stopAllGameAudio();
    restoreDoc();
    restoreWin();
  }
});

test('glaze sound: throttle rapid taps, silence pending notes, ignore background gestures', () => {
  const ctx = new MockAudioContext();
  const doc = { hidden: false };
  const restoreDoc = setGlobalProp('document', doc);
  const restoreWin = setGlobalProp('window', {
    AudioContext: function () { return ctx; },
    localStorage: { getItem: () => 'false' },
  });
  try {
    resetGameAudioForTest();
    playGameSfx('sfx-glaze', .55, 900);
    playGameSfx('sfx-glaze', .55, 900);
    assert.equal(ctx.oscillators.length, 10);
    for (const note of ctx.oscillators) {
      assert.ok(note.stoppedAt && note.stoppedAt < ctx.currentTime + 1.5);
    }
    const output = ctx.oscillators[0].connectedTo[0].connectedTo[0];
    setGameMuted(true, false);
    assert.equal(output.disconnected, true);
    playGameSfx('sfx-glaze');
    setGameMuted(false, false);
    doc.hidden = true;
    playGameSfx('sfx-glaze');
    assert.equal(ctx.oscillators.length, 10);
  } finally {
    resetGameAudioForTest();
    restoreDoc();
    restoreWin();
  }
});

test('mobile BGM unlock: resumes interrupted/suspended AudioContext on gesture and respects mute/BGM toggle', async () => {
  const winListeners = new Map<string, Set<() => void>>();
  let resumeCalls = 0;
  const mockCtx = new MockAudioContext();
  (mockCtx as unknown as { state: string }).state = 'interrupted';
  const origResume = mockCtx.resume.bind(mockCtx);
  mockCtx.resume = async () => {
    resumeCalls += 1;
    await origResume();
  };

  const storage = new Map<string, string>();
  const mockDoc = {
    visibilityState: 'visible' as DocumentVisibilityState,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const mockWin = {
    AudioContext: function MockCtor() {
      return mockCtx;
    },
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
    },
    addEventListener: (type: string, fn: () => void) => {
      const set = winListeners.get(type) ?? new Set();
      set.add(fn);
      winListeners.set(type, set);
    },
    removeEventListener: (type: string, fn: () => void) => {
      winListeners.get(type)?.delete(fn);
    },
    setTimeout,
    clearTimeout,
  };

  const restoreWin = setGlobalProp('window', mockWin);
  const restoreDoc = setGlobalProp('document', mockDoc);
  try {
    resetGameAudioForTest();
    setGameMuted(false, true);
    setGameBgmEnabled(true);
    ensureMobileAudioUnlock();

    assert.ok((winListeners.get('touchstart')?.size ?? 0) >= 1, 'touchstart capture listener should be armed');
    assert.ok((winListeners.get('pointerdown')?.size ?? 0) >= 1, 'pointerdown capture listener should be armed');

    // Simulate user tap unlocking iOS interrupted AudioContext
    unlockAndStartBgm();
    await sleep(10);
    assert.equal(mockCtx.state, 'running', 'interrupted context should resume to running');
    assert.ok(resumeCalls >= 1);

    // Toggle BGM off/on cleanly updates state
    setGameBgmEnabled(false);
    assert.equal(getGameAudioState().bgm, false);
    setGameBgmEnabled(true);
    assert.equal(getGameAudioState().bgm, true);
  } finally {
    resetGameAudioForTest();
    restoreDoc();
    restoreWin();
  }
});
