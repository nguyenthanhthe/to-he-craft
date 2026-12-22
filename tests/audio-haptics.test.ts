import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PRELOAD_SFX_URLS,
  SFX_MAX_PLAYBACK_RATE,
  SFX_MIN_PLAYBACK_RATE,
  __resetSoundEngineForTests,
  playGameSfx,
  resolveSfxPlaybackRate,
  setGameMuted,
  unlockAndStartBgm,
} from '@/game/audio/soundEngine';
import {
  __resetHapticsForTests,
  dragTick,
  haptics,
  isHapticsSupported,
  oops,
  press,
  sculptStep,
  snap,
} from '@/game/audio/haptics';

interface MockSourceNode {
  buffer: AudioBuffer | null;
  loop: boolean;
  playbackRate: { value: number };
  started: boolean;
  connectedTo: unknown[];
  connect: (dest: unknown) => void;
  start: (when?: number) => void;
  stop: () => void;
  disconnect: () => void;
}

interface MockFilterNode {
  type: string;
  frequency: { value: number };
  Q: { value: number };
  connectedTo: unknown[];
  connect: (dest: unknown) => void;
}

function createMockAudioEnv() {
  const sources: MockSourceNode[] = [];
  const filters: MockFilterNode[] = [];
  const fetchedUrls: string[] = [];

  class MockAudioContext {
    state: AudioContextState = 'running';
    currentTime = 1.0;
    destination = { kind: 'destination' };

    resume() {
      this.state = 'running';
      return Promise.resolve();
    }

    suspend() {
      this.state = 'suspended';
      return Promise.resolve();
    }

    createGain() {
      return {
        gain: {
          value: 1,
          cancelScheduledValues: () => {},
          setValueAtTime: () => {},
          linearRampToValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
      };
    }

    createBuffer() {
      return { duration: 0.1 } as unknown as AudioBuffer;
    }

    createBufferSource() {
      const node: MockSourceNode = {
        buffer: null,
        loop: false,
        playbackRate: { value: 1 },
        started: false,
        connectedTo: [],
        connect(dest: unknown) {
          this.connectedTo.push(dest);
        },
        start() {
          this.started = true;
        },
        stop() {},
        disconnect() {},
      };
      sources.push(node);
      return node;
    }

    createBiquadFilter() {
      const node: MockFilterNode = {
        type: 'lowpass',
        frequency: { value: 350 },
        Q: { value: 1 },
        connectedTo: [],
        connect(dest: unknown) {
          this.connectedTo.push(dest);
        },
      };
      filters.push(node);
      return node;
    }

    decodeAudioData() {
      return Promise.resolve({ duration: 0.25 } as unknown as AudioBuffer);
    }
  }

  const storage = new Map<string, string>();
  const mockWindow = {
    AudioContext: MockAudioContext,
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
      removeItem: (k: string) => storage.delete(k),
    },
    setTimeout,
    clearTimeout,
  };

  const mockFetch = async (url: string) => {
    fetchedUrls.push(String(url));
    return {
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    };
  };

  return { sources, filters, fetchedUrls, mockWindow, mockFetch };
}

test('resolveSfxPlaybackRate clamps extremes and applies bounded pitchJitter', () => {
  assert.equal(resolveSfxPlaybackRate(), 1);
  assert.equal(resolveSfxPlaybackRate({ playbackRate: 0.1 }), SFX_MIN_PLAYBACK_RATE);
  assert.equal(resolveSfxPlaybackRate({ playbackRate: 3.5 }), SFX_MAX_PLAYBACK_RATE);
  assert.equal(resolveSfxPlaybackRate({ playbackRate: Number.NaN }), 1);

  const low = resolveSfxPlaybackRate({ playbackRate: 1.0, pitchJitter: 0.1 }, () => 0);
  const high = resolveSfxPlaybackRate({ playbackRate: 1.0, pitchJitter: 0.1 }, () => 1);
  assert.ok(Math.abs(low - 0.9) < 1e-9);
  assert.ok(Math.abs(high - 1.1) < 1e-9);

  // Jitter cannot push rate outside [0.78, 1.32]
  assert.equal(
    resolveSfxPlaybackRate({ playbackRate: 1.3, pitchJitter: 0.2 }, () => 1),
    SFX_MAX_PLAYBACK_RATE,
  );
  assert.equal(
    resolveSfxPlaybackRate({ playbackRate: 0.8, pitchJitter: 0.2 }, () => 0),
    SFX_MIN_PLAYBACK_RATE,
  );
});

test('playGameSfx applies clamped playbackRate, optional lowpass filter, minGapMs throttling, and preloads core SFX', async () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevFetch = globalThis.fetch;
  const prevPerfNow = performance.now.bind(performance);
  let fakeNow = 1000;

  const env = createMockAudioEnv();
  (globalThis as { window?: unknown }).window = env.mockWindow;
  (globalThis as { fetch?: unknown }).fetch = env.mockFetch;
  performance.now = () => fakeNow;

  try {
    __resetSoundEngineForTests();

    // Preload on initial unlock fetches squish + comb buffers
    unlockAndStartBgm();
    await new Promise((r) => setTimeout(r, 10));
    for (const url of PRELOAD_SFX_URLS) {
      assert.ok(
        env.fetchedUrls.includes(url),
        `Expected unlockAndStartBgm to preload ${url}, got ${env.fetchedUrls.join(', ')}`,
      );
    }

    // Clear initial prime buffer + BGM source count baseline
    const beforePlaySources = env.sources.length;
    const beforePlayFilters = env.filters.length;

    // 1. Backward-compatible call (no options) -> playbackRate 1.0, no filter
    playGameSfx('sfx-clay-squish', 0.5, 100);
    assert.equal(env.sources.length, beforePlaySources + 1);
    assert.equal(env.filters.length, beforePlayFilters);
    assert.equal(env.sources[env.sources.length - 1].playbackRate.value, 1);
    assert.equal(env.sources[env.sources.length - 1].loop, false);

    // 2. Throttled call within minGapMs (100ms) -> skipped
    fakeNow += 40;
    playGameSfx('sfx-clay-squish', 0.6, 100, { playbackRate: 1.2, lowpassHz: 1800 });
    assert.equal(env.sources.length, beforePlaySources + 1);

    // 3. Call after minGapMs with clamped playbackRate + lowpassHz -> creates BiquadFilterNode
    fakeNow += 80;
    playGameSfx('sfx-clay-squish', 0.6, 100, { playbackRate: 2.5, lowpassHz: 1800 });
    assert.equal(env.sources.length, beforePlaySources + 2);
    assert.equal(env.filters.length, beforePlayFilters + 1);
    const latestSrc = env.sources[env.sources.length - 1];
    const latestFilter = env.filters[env.filters.length - 1];
    assert.equal(latestSrc.playbackRate.value, SFX_MAX_PLAYBACK_RATE);
    assert.equal(latestSrc.loop, false);
    assert.equal(latestFilter.type, 'lowpass');
    assert.equal(latestFilter.frequency.value, 1800);
    assert.equal(latestSrc.connectedTo[0], latestFilter);

    // 4. Muted state suppresses playback
    setGameMuted(true, false);
    fakeNow += 200;
    playGameSfx('sfx-comb-carve', 0.5, 50, { playbackRate: 0.9 });
    assert.equal(env.sources.length, beforePlaySources + 2);
  } finally {
    __resetSoundEngineForTests();
    performance.now = prevPerfNow;
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
    (globalThis as { fetch?: unknown }).fetch = prevFetch;
  }
});

test('haptics helper gates on navigator.vibrate, prefers-reduced-motion, error fallback, and dragTick cooldown', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const prevPerfNow = performance.now.bind(performance);
  let fakeNow = 2000;
  let reducedMotion = false;
  const calls: Array<number | number[]> = [];

  const setNavigator = (val: unknown) => {
    Object.defineProperty(globalThis, 'navigator', {
      value: val,
      configurable: true,
      writable: true,
    });
  };

  performance.now = () => fakeNow;
  (globalThis as { window?: unknown }).window = {
    matchMedia: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reducedMotion : false,
    }),
  };

  try {
    __resetHapticsForTests();

    // 1. Missing navigator.vibrate -> silently no-ops
    setNavigator({});
    assert.equal(isHapticsSupported(), false);
    assert.equal(press(), false);
    assert.equal(dragTick(), false);

    // 2. Supported navigator.vibrate -> fires named cues
    setNavigator({
      vibrate: (pattern: number | number[]) => {
        calls.push(pattern);
        return true;
      },
    });
    assert.equal(isHapticsSupported(), true);
    assert.equal(press(), true);
    assert.equal(sculptStep(), true);
    assert.equal(snap(), true);
    assert.equal(oops(), true);
    assert.equal(calls.length, 4);

    // 3. dragTick enforces minimum cooldown
    assert.equal(dragTick(), true);
    assert.equal(calls.length, 5);
    fakeNow += 30;
    assert.equal(dragTick(), false);
    assert.equal(calls.length, 5);
    fakeNow += 60;
    assert.equal(dragTick(), true);
    assert.equal(calls.length, 6);

    // 4. prefers-reduced-motion disables vibration
    reducedMotion = true;
    fakeNow += 200;
    assert.equal(isHapticsSupported(), false);
    assert.equal(haptics.press(), false);
    assert.equal(haptics.dragTick(), false);
    assert.equal(calls.length, 6);

    // 5. Thrown vibrate error is safely caught
    reducedMotion = false;
    setNavigator({
      vibrate: () => {
        throw new Error('Blocked by browser');
      },
    });
    fakeNow += 200;
    assert.doesNotThrow(() => {
      assert.equal(haptics.snap(), false);
    });
  } finally {
    __resetHapticsForTests();
    performance.now = prevPerfNow;
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
    if (prevNavigatorDescriptor) {
      Object.defineProperty(globalThis, 'navigator', prevNavigatorDescriptor);
    } else {
      delete (globalThis as { navigator?: unknown }).navigator;
    }
  }
});
