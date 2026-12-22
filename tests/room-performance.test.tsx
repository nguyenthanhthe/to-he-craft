import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React, { Profiler, act } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import {
  AppRouterContext,
  type AppRouterInstance,
} from 'next/dist/shared/lib/app-router-context.shared-runtime';

import {
  computeCountdownSeconds,
  computeLiveRemainingSeconds,
  RoomCountdownBadge,
} from '@/components/RoomCountdownBadge';
import { LobbyScreen } from '@/components/lobby/LobbyScreen';
import { RoomScreen } from '@/components/report/MultiplayerRoomModal';
import {
  createRoom,
  getRoomSnapshot,
  joinRoom,
  leaveRoom,
  subscribeRoom,
  type RoomMember,
  type RoomMistakeStat,
  type RoomPhase,
  type RoomScoreEntry,
} from '@/lib/roomChannel';

/* ========================= Minimal DOM & Clock Harness ========================= */

class FakeNode {
  nodeType: number;
  nodeName: string;
  parentNode: FakeNode | null = null;
  childNodes: FakeNode[] = [];
  ownerDocument: FakeDocument;
  nodeValue: string | null = null;

  constructor(nodeType: number, nodeName: string, ownerDocument: FakeDocument) {
    this.nodeType = nodeType;
    this.nodeName = nodeName;
    this.ownerDocument = ownerDocument;
  }

  get firstChild(): FakeNode | null {
    return this.childNodes[0] ?? null;
  }

  get lastChild(): FakeNode | null {
    return this.childNodes[this.childNodes.length - 1] ?? null;
  }

  get nextSibling(): FakeNode | null {
    if (!this.parentNode) return null;
    const idx = this.parentNode.childNodes.indexOf(this);
    return idx >= 0 ? (this.parentNode.childNodes[idx + 1] ?? null) : null;
  }

  get previousSibling(): FakeNode | null {
    if (!this.parentNode) return null;
    const idx = this.parentNode.childNodes.indexOf(this);
    return idx > 0 ? (this.parentNode.childNodes[idx - 1] ?? null) : null;
  }

  get textContent(): string {
    if (this.nodeType === 3) return this.nodeValue ?? '';
    return this.childNodes.map((child) => child.textContent).join('');
  }

  set textContent(value: string) {
    if (this.nodeType === 3) {
      this.nodeValue = String(value);
      return;
    }
    for (const child of this.childNodes) {
      child.parentNode = null;
    }
    this.childNodes = [];
    if (value !== '') {
      this.appendChild(this.ownerDocument.createTextNode(String(value)));
    }
  }

  appendChild<T extends FakeNode>(child: T): T {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  insertBefore<T extends FakeNode>(newNode: T, refNode: FakeNode | null): T {
    if (!refNode) return this.appendChild(newNode);
    if (newNode.parentNode) newNode.parentNode.removeChild(newNode);
    const idx = this.childNodes.indexOf(refNode);
    if (idx === -1) return this.appendChild(newNode);
    newNode.parentNode = this;
    this.childNodes.splice(idx, 0, newNode);
    return newNode;
  }

  removeChild<T extends FakeNode>(child: T): T {
    const idx = this.childNodes.indexOf(child);
    if (idx >= 0) {
      this.childNodes.splice(idx, 1);
      child.parentNode = null;
    }
    return child;
  }

  addEventListener(): void {}
  removeEventListener(): void {}
}

class FakeElement extends FakeNode {
  tagName: string;
  namespaceURI: string;
  attributes = new Map<string, string>();
  style: Record<string, string> = {};
  className = '';
  value = '';
  checked = false;
  disabled = false;
  selected = false;
  defaultSelected = false;
  type = '';
  tabIndex = 0;

  get options(): FakeElement[] {
    return this.querySelectorAll('option');
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 };
  }

  constructor(tagName: string, ownerDocument: FakeDocument, namespaceURI = 'http://www.w3.org/1999/xhtml') {
    super(1, tagName.toUpperCase(), ownerDocument);
    this.tagName = tagName.toUpperCase();
    this.namespaceURI = namespaceURI;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, String(value));
    if (name === 'class') this.className = String(value);
  }

  setAttributeNS(_ns: string | null, name: string, value: string): void {
    this.setAttribute(name, value);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
    if (name === 'class') this.className = '';
  }

  focus(): void {
    this.ownerDocument.activeElement = this;
  }

  blur(): void {
    if (this.ownerDocument.activeElement === this) {
      this.ownerDocument.activeElement = this.ownerDocument.body;
    }
  }

  querySelectorAll(selector: string): FakeElement[] {
    const results: FakeElement[] = [];
    const walk = (node: FakeNode) => {
      if (node instanceof FakeElement) {
        if (selector === '*' || node.tagName.toLowerCase() === selector.toLowerCase()) {
          results.push(node);
        }
      }
      for (const child of node.childNodes) walk(child);
    };
    for (const child of this.childNodes) walk(child);
    return results;
  }
}

class FakeDocument extends FakeNode {
  defaultView: Record<string, unknown> | null = null;
  documentElement: FakeElement;
  head: FakeElement;
  body: FakeElement;
  activeElement: FakeElement | null = null;

  constructor() {
    super(9, '#document', null as unknown as FakeDocument);
    this.ownerDocument = this;
    this.documentElement = new FakeElement('html', this);
    this.head = new FakeElement('head', this);
    this.body = new FakeElement('body', this);
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
    this.appendChild(this.documentElement);
    this.activeElement = this.body;
  }

  createElement(tagName: string): FakeElement {
    return new FakeElement(tagName, this);
  }

  createElementNS(ns: string, tagName: string): FakeElement {
    return new FakeElement(tagName, this, ns);
  }

  createTextNode(text: string): FakeNode {
    const node = new FakeNode(3, '#text', this);
    node.nodeValue = String(text);
    return node;
  }

  createComment(text: string): FakeNode {
    const node = new FakeNode(8, '#comment', this);
    node.nodeValue = String(text);
    return node;
  }
}

interface ScheduledTimer {
  id: number;
  kind: 'timeout' | 'interval';
  callback: () => void;
  nextAt: number;
  intervalMs: number;
}

class FakeClock {
  nowMs: number;
  private nextId = 1;
  private timers = new Map<number, ScheduledTimer>();
  private rafs = new Map<number, () => void>();

  constructor(startMs = 1_700_000_000_000) {
    this.nowMs = startMs;
  }

  setTimeout = (cb: () => void, delay = 0): number => {
    const id = this.nextId++;
    this.timers.set(id, {
      id,
      kind: 'timeout',
      callback: cb,
      nextAt: this.nowMs + Math.max(0, delay),
      intervalMs: 0,
    });
    return id;
  };

  clearTimeout = (id?: number): void => {
    if (typeof id === 'number') this.timers.delete(id);
  };

  setInterval = (cb: () => void, delay = 0): number => {
    const id = this.nextId++;
    const step = Math.max(1, delay);
    this.timers.set(id, {
      id,
      kind: 'interval',
      callback: cb,
      nextAt: this.nowMs + step,
      intervalMs: step,
    });
    return id;
  };

  clearInterval = (id?: number): void => {
    if (typeof id === 'number') this.timers.delete(id);
  };

  requestAnimationFrame = (cb: () => void): number => {
    const id = this.nextId++;
    this.rafs.set(id, cb);
    return id;
  };

  cancelAnimationFrame = (id: number): void => {
    this.rafs.delete(id);
  };

  activeIntervalCount(): number {
    let count = 0;
    for (const timer of this.timers.values()) {
      if (timer.kind === 'interval') count += 1;
    }
    return count;
  }

  activeTimeoutCount(): number {
    let count = 0;
    for (const timer of this.timers.values()) {
      if (timer.kind === 'timeout') count += 1;
    }
    return count;
  }

  flushRafs(): void {
    const pending = Array.from(this.rafs.values());
    this.rafs.clear();
    for (const cb of pending) cb();
  }

  async advance(ms: number): Promise<void> {
    const target = this.nowMs + ms;
    while (true) {
      let earliest: ScheduledTimer | null = null;
      for (const timer of this.timers.values()) {
        if (timer.nextAt <= target && (!earliest || timer.nextAt < earliest.nextAt)) {
          earliest = timer;
        }
      }
      if (!earliest) break;
      this.nowMs = earliest.nextAt;
      if (earliest.kind === 'timeout') {
        this.timers.delete(earliest.id);
      } else {
        earliest.nextAt += earliest.intervalMs;
      }
      earliest.callback();
      await flushMicrotasks();
    }
    this.nowMs = target;
    await flushMicrotasks();
  }
}

async function flushMicrotasks(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await Promise.resolve();
  }
}

class FakeStorage {
  private map = new Map<string, string>();
  getItemCalls: string[] = [];

  getItem(key: string): string | null {
    this.getItemCalls.push(key);
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }
}

class FakeBroadcastChannel {
  static channels = new Map<string, Set<FakeBroadcastChannel>>();
  name: string;
  onmessage: ((event: MessageEvent) => void) | null = null;

  constructor(name: string) {
    this.name = name;
    let set = FakeBroadcastChannel.channels.get(name);
    if (!set) {
      set = new Set();
      FakeBroadcastChannel.channels.set(name, set);
    }
    set.add(this);
  }

  postMessage(data: unknown): void {
    const peers = FakeBroadcastChannel.channels.get(this.name);
    if (!peers) return;
    for (const peer of peers) {
      if (peer !== this && peer.onmessage) {
        peer.onmessage({ data } as MessageEvent);
      }
    }
  }

  close(): void {
    FakeBroadcastChannel.channels.get(this.name)?.delete(this);
  }
}

interface TestEnv {
  clock: FakeClock;
  document: FakeDocument;
  localStorage: FakeStorage;
  sessionStorage: FakeStorage;
  setFetch: (fn: typeof fetch) => void;
  cleanup: () => void;
}

function installTestEnv(startMs = 1_700_000_000_000): TestEnv {
  const clock = new FakeClock(startMs);
  const document = new FakeDocument();
  const localStorage = new FakeStorage();
  const sessionStorage = new FakeStorage();

  const origWindow = (globalThis as Record<string, unknown>).window;
  const origSelf = (globalThis as Record<string, unknown>).self;
  const origDocument = (globalThis as Record<string, unknown>).document;
  const origNavigator = (globalThis as Record<string, unknown>).navigator;
  const origBroadcastChannel = (globalThis as Record<string, unknown>).BroadcastChannel;
  const origNode = (globalThis as Record<string, unknown>).Node;
  const origElement = (globalThis as Record<string, unknown>).Element;
  const origHTMLElement = (globalThis as Record<string, unknown>).HTMLElement;
  const origHTMLDialogElement = (globalThis as Record<string, unknown>).HTMLDialogElement;
  const origSVGElement = (globalThis as Record<string, unknown>).SVGElement;
  const origHTMLIFrameElement = (globalThis as Record<string, unknown>).HTMLIFrameElement;
  const origGetComputedStyle = (globalThis as Record<string, unknown>).getComputedStyle;
  const origFetch = globalThis.fetch;
  const origDateNow = Date.now;
  const origActEnv = (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT;

  class FakeHTMLIFrameElement {}
  const fakeGetComputedStyle = () => ({
    getPropertyValue: () => '',
    transform: 'none',
  });

  let currentFetch: typeof fetch = (async () =>
    ({
      ok: false,
      status: 503,
      json: async () => ({ ok: false }),
    }) as Response) as typeof fetch;

  const fakeWindow: Record<string, unknown> = {
    document,
    Node: FakeNode,
    Element: FakeElement,
    HTMLElement: FakeElement,
    HTMLDialogElement: FakeElement,
    SVGElement: FakeElement,
    HTMLIFrameElement: FakeHTMLIFrameElement,
    getComputedStyle: fakeGetComputedStyle,
    requestIdleCallback: (cb: () => void) => clock.setTimeout(cb, 1),
    cancelIdleCallback: (id: number) => clock.clearTimeout(id),
    location: {
      origin: 'https://tohe.example',
      href: 'https://tohe.example/study',
      search: '',
      pathname: '/study',
      hash: '',
    },
    localStorage,
    sessionStorage,
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
    setInterval: clock.setInterval,
    clearInterval: clock.clearInterval,
    requestAnimationFrame: clock.requestAnimationFrame,
    cancelAnimationFrame: clock.cancelAnimationFrame,
    addEventListener: () => {},
    removeEventListener: () => {},
    matchMedia: () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
    scrollTo: () => {},
    navigator: {
      clipboard: { writeText: async () => {} },
      userAgent: 'node-test',
    },
  };
  document.defaultView = fakeWindow;

  Date.now = () => clock.nowMs;
  (globalThis as Record<string, unknown>).window = fakeWindow;
  (globalThis as Record<string, unknown>).self = fakeWindow;
  (globalThis as Record<string, unknown>).document = document;
  (globalThis as Record<string, unknown>).Node = FakeNode;
  (globalThis as Record<string, unknown>).Element = FakeElement;
  (globalThis as Record<string, unknown>).HTMLElement = FakeElement;
  (globalThis as Record<string, unknown>).HTMLDialogElement = FakeElement;
  (globalThis as Record<string, unknown>).SVGElement = FakeElement;
  (globalThis as Record<string, unknown>).HTMLIFrameElement = FakeHTMLIFrameElement;
  (globalThis as Record<string, unknown>).getComputedStyle = fakeGetComputedStyle;
  Object.defineProperty(globalThis, 'navigator', {
    value: fakeWindow.navigator,
    configurable: true,
    writable: true,
  });
  (globalThis as Record<string, unknown>).BroadcastChannel = FakeBroadcastChannel;
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
    currentFetch(input, init)) as typeof fetch;

  return {
    clock,
    document,
    localStorage,
    sessionStorage,
    setFetch: (fn) => {
      currentFetch = fn;
    },
    cleanup: () => {
      leaveRoom();
      FakeBroadcastChannel.channels.clear();
      Date.now = origDateNow;
      globalThis.fetch = origFetch;
      (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = origActEnv;
      if (origWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = origWindow;
      }
      if (origDocument === undefined) {
        delete (globalThis as Record<string, unknown>).document;
      } else {
        (globalThis as Record<string, unknown>).document = origDocument;
      }
      if (origNavigator !== undefined) {
        Object.defineProperty(globalThis, 'navigator', {
          value: origNavigator,
          configurable: true,
          writable: true,
        });
      }
      if (origBroadcastChannel === undefined) {
        delete (globalThis as Record<string, unknown>).BroadcastChannel;
      } else {
        (globalThis as Record<string, unknown>).BroadcastChannel = origBroadcastChannel;
      }
      for (const [key, val] of [
        ['self', origSelf],
        ['Node', origNode],
        ['Element', origElement],
        ['HTMLElement', origHTMLElement],
        ['HTMLDialogElement', origHTMLDialogElement],
        ['SVGElement', origSVGElement],
        ['HTMLIFrameElement', origHTMLIFrameElement],
        ['getComputedStyle', origGetComputedStyle],
      ] as const) {
        if (val === undefined) {
          delete (globalThis as Record<string, unknown>)[key];
        } else {
          (globalThis as Record<string, unknown>)[key] = val;
        }
      }
    },
  };
}

interface RelayServerState {
  phase: RoomPhase;
  topic: string;
  faculty: 'en' | 'kr' | 'jp' | 'fr' | 'cn' | 'ru';
  mode: 'ladder' | 'grid' | 'tricontext';
  puzzleId: string;
  durationSec: number;
  startedAt: number;
  countdownEndsAt: number;
  members: RoomMember[];
  scores: RoomScoreEntry[];
  mistakes: RoomMistakeStat[];
}

function makeServerState(overrides: Partial<RelayServerState> = {}): RelayServerState {
  return {
    phase: 'lobby',
    topic: 'Thang từ CEFR A2→C2',
    faculty: 'en',
    mode: 'ladder',
    puzzleId: 'ladder-04',
    durationSec: 60,
    startedAt: 0,
    countdownEndsAt: 0,
    members: [{ id: 'host-1', name: 'Cô Lan', faculty: 'EN', isHost: true }],
    scores: [],
    mistakes: [],
    ...overrides,
  };
}

/* ================================ Tests ================================ */

test('roomChannel: repeated relayPollOnce() with identical server state keeps snapshot reference and fires 0 listeners', async () => {
  const env = installTestEnv();
  try {
    const serverState = makeServerState();
    let getPollCount = 0;

    env.setFetch((async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (!init || init.method !== 'POST') getPollCount += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, state: structuredClone(serverState) }),
      } as Response;
    }) as typeof fetch);

    createRoom({ id: 'host-1', name: 'Cô Lan', faculty: 'EN' });
    await flushMicrotasks();

    const initialSnapshot = getRoomSnapshot();
    assert.ok(initialSnapshot, 'expected active room snapshot');
    assert.equal(Object.isFrozen(initialSnapshot), true);

    let notifications = 0;
    const unsub = subscribeRoom(() => {
      notifications += 1;
    });

    await env.clock.advance(1600 * 5);

    assert.equal(getPollCount, 5, 'expected 5 relay polls');
    assert.equal(notifications, 0, 'identical polls must notify 0 subscribers');
    assert.equal(getRoomSnapshot(), initialSnapshot, 'identical polls must keep exact frozen snapshot reference');

    unsub();
  } finally {
    env.cleanup();
  }
});

test('roomChannel: changes to members, scores, mistakes, phase, and connected emit new frozen snapshots', async () => {
  const env = installTestEnv();
  try {
    let serverState = makeServerState();
    let failFetch = false;

    env.setFetch((async () => {
      if (failFetch) {
        return {
          ok: false,
          status: 503,
          json: async () => ({ ok: false }),
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, state: structuredClone(serverState) }),
      } as Response;
    }) as typeof fetch);

    createRoom({ id: 'host-1', name: 'Cô Lan', faculty: 'EN' });
    await flushMicrotasks();

    let notifications = 0;
    const unsub = subscribeRoom(() => {
      notifications += 1;
    });

    let prev = getRoomSnapshot()!;

    // 1. members change
    serverState = {
      ...serverState,
      members: [
        ...serverState.members,
        { id: 'guest-1', name: 'Minh', faculty: 'EN', isHost: false },
      ],
    };
    await env.clock.advance(1600);
    let next = getRoomSnapshot()!;
    assert.notEqual(next, prev);
    assert.equal(Object.isFrozen(next), true);
    assert.equal(next.members.length, 2);
    assert.equal(notifications, 1);
    prev = next;

    // 2. scores change
    serverState = {
      ...serverState,
      scores: [
        {
          id: 'guest-1',
          name: 'Minh',
          faculty: 'EN',
          score: 120,
          solved: 1,
          accuracy: 95,
          elapsedMs: 4200,
          updatedAt: env.clock.nowMs,
        },
      ],
    };
    await env.clock.advance(1600);
    next = getRoomSnapshot()!;
    assert.notEqual(next, prev);
    assert.equal(Object.isFrozen(next), true);
    assert.equal(next.scores.length, 1);
    assert.equal(notifications, 2);
    prev = next;

    // 3. mistakes change
    serverState = {
      ...serverState,
      mistakes: [{ itemKey: 'nuance-1', label: 'furious vs annoyed', count: 3 }],
    };
    await env.clock.advance(1600);
    next = getRoomSnapshot()!;
    assert.notEqual(next, prev);
    assert.equal(Object.isFrozen(next), true);
    assert.equal(next.mistakes.length, 1);
    assert.equal(notifications, 3);
    prev = next;

    // 4. phase change (countdown -> stranded live transition)
    const countdownEndsAt = env.clock.nowMs + 2500;
    serverState = {
      ...serverState,
      phase: 'countdown',
      countdownEndsAt,
    };
    await env.clock.advance(1600);
    next = getRoomSnapshot()!;
    assert.notEqual(next, prev);
    assert.equal(next.phase, 'countdown');
    assert.equal(notifications, 4);
    prev = next;

    // Advance past countdownEndsAt while server still reports countdown (stranded transition -> live)
    await env.clock.advance(1600);
    next = getRoomSnapshot()!;
    assert.notEqual(next, prev);
    assert.equal(next.phase, 'live');
    assert.equal(notifications, 5);
    prev = next;

    // 5. connected flip to false after RELAY_CONNECTED_MS (8000ms) of failed polls
    failFetch = true;
    await env.clock.advance(1600 * 5); // 8000ms
    next = getRoomSnapshot()!;
    assert.notEqual(next, prev);
    assert.equal(next.connected, false);
    assert.equal(Object.isFrozen(next), true);
    assert.equal(notifications, 6);
    prev = next;

    // Additional failed polls while already disconnected stay deduplicated
    await env.clock.advance(1600 * 3);
    assert.equal(getRoomSnapshot(), prev);
    assert.equal(notifications, 6);

    unsub();
  } finally {
    env.cleanup();
  }
});

test('RoomCountdownBadge: rounding semantics (Math.ceil countdown, Math.floor live) and interval cleanup', async () => {
  assert.equal(computeCountdownSeconds(10_000, 7_001), 3);
  assert.equal(computeCountdownSeconds(10_000, 7_000), 3);
  assert.equal(computeCountdownSeconds(10_000, 9_999), 1);
  assert.equal(computeCountdownSeconds(10_000, 10_500), 0);

  assert.equal(computeLiveRemainingSeconds(10_000, 60, 10_000), 60);
  assert.equal(computeLiveRemainingSeconds(10_000, 60, 10_999), 60);
  assert.equal(computeLiveRemainingSeconds(10_000, 60, 11_000), 59);
  assert.equal(computeLiveRemainingSeconds(10_000, 60, 80_000), 0);
  assert.equal(computeLiveRemainingSeconds(0, 45, 10_000), 45);

  const env = installTestEnv();
  try {
    const container = env.document.createElement('div');
    env.document.body.appendChild(container);
    const root = createRoot(container as unknown as Element);

    const startedAt = env.clock.nowMs;
    await act(async () => {
      root.render(
        <RoomCountdownBadge
          mode="live"
          startedAt={startedAt}
          durationSec={60}
          prefix="Còn "
          suffix="s"
        />,
      );
    });
    assert.equal(container.textContent, 'Còn 60s');
    assert.equal(env.clock.activeIntervalCount(), 1);

    await act(async () => {
      await env.clock.advance(5000);
    });
    assert.equal(container.textContent, 'Còn 55s');

    await act(async () => {
      root.unmount();
    });
    assert.equal(env.clock.activeIntervalCount(), 0, 'interval must clean up on unmount');
  } finally {
    env.cleanup();
  }
});

test('LobbyScreen: advancing fake timers by 5s during live round re-renders only countdown leaf (0 LobbyScreen re-renders) and skips TUTORIAL_DONE_KEY reads', async () => {
  const env = installTestEnv();
  try {
    const startedAt = env.clock.nowMs;
    const liveState = makeServerState({
      phase: 'live',
      durationSec: 60,
      startedAt,
      countdownEndsAt: 0,
    });

    env.setFetch((async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, state: structuredClone(liveState) }),
      }) as Response) as typeof fetch);

    createRoom({ id: 'host-1', name: 'Cô Lan', faculty: 'EN' });
    await flushMicrotasks();
    assert.equal(getRoomSnapshot()?.phase, 'live');

    const container = env.document.createElement('div');
    env.document.body.appendChild(container);
    const root = createRoot(container as unknown as Element);

    const mockRouter = {
      back: () => {},
      forward: () => {},
      refresh: () => {},
      push: () => {},
      replace: () => {},
      prefetch: () => {},
    } as unknown as AppRouterInstance;

    let lobbyRenders = 0;
    let subtreeCommits = 0;
    function TrackedLobbyScreen() {
      lobbyRenders += 1;
      return LobbyScreen({});
    }
    try {
      await act(async () => {
        root.render(
          <MotionConfig reducedMotion="always">
            <AppRouterContext.Provider value={mockRouter}>
              <Profiler
                id="LobbyScreen"
                onRender={() => {
                  subtreeCommits += 1;
                }}
              >
                <TrackedLobbyScreen />
              </Profiler>
            </AppRouterContext.Provider>
          </MotionConfig>,
        );
      });

      // Settle initial mount effects (e.g. telemetry timeout)
      await act(async () => {
        await env.clock.advance(200);
      });

      assert.ok(container.textContent.includes('Còn 60s'), `expected initial live badge, got: ${container.textContent.slice(0, 200)}`);
      assert.equal(
        env.localStorage.getItemCalls.includes('tohe_tutorial_done'),
        false,
        'LobbyScreen must not read TUTORIAL_DONE_KEY from localStorage during render',
      );

      lobbyRenders = 0;
      subtreeCommits = 0;
      await act(async () => {
        await env.clock.advance(5000);
      });

      assert.equal(lobbyRenders, 0, 'LobbyScreen must have 0 re-renders while countdown leaf ticks for 5s');
      assert.ok(subtreeCommits > 0, 'countdown leaf must commit updates during 5s advance');
      assert.ok(container.textContent.includes('Còn 55s'), 'countdown leaf must update to Còn 55s');
    } catch (err) {
      if (err instanceof AggregateError) {
        throw new Error(`AggregateError: ${err.errors.map((e) => (e instanceof Error ? e.stack : String(e))).join('\n---\n')}`);
      }
      throw err;
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  } finally {
    env.cleanup();
  }
});

test('RoomScreen: 0 parent re-renders across lobby, countdown, live, and ended phases while countdown leaves tick', async () => {
  const env = installTestEnv();
  try {
    let serverState = makeServerState({ phase: 'lobby' });
    env.setFetch((async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, state: structuredClone(serverState) }),
      }) as Response) as typeof fetch);

    createRoom({ id: 'host-1', name: 'Cô Lan', faculty: 'EN' });
    await flushMicrotasks();

    const container = env.document.createElement('div');
    env.document.body.appendChild(container);
    const root = createRoot(container as unknown as Element);

    let roomScreenRenders = 0;
    let roomSubtreeCommits = 0;
    function TrackedRoomScreen() {
      roomScreenRenders += 1;
      return RoomScreen({
        onClose: () => {},
        projectorMode: false,
        onToggleProjector: () => {},
      });
    }
    try {
      await act(async () => {
        root.render(
          <MotionConfig reducedMotion="always">
            <Profiler
              id="RoomScreen"
              onRender={() => {
                roomSubtreeCommits += 1;
              }}
            >
              <TrackedRoomScreen />
            </Profiler>
          </MotionConfig>,
        );
      });

      // 1. Lobby phase: 0 re-renders and 0 subtree commits over 5s
      roomScreenRenders = 0;
      roomSubtreeCommits = 0;
      await act(async () => {
        await env.clock.advance(5000);
      });
      assert.equal(roomScreenRenders, 0, 'RoomScreen must have 0 timer re-renders in lobby phase');
      assert.equal(roomSubtreeCommits, 0, 'RoomScreen must have 0 subtree commits in lobby phase');

      // 2. Countdown phase: transition once, then 0 parent re-renders while leaf counts down
      serverState = makeServerState({
        phase: 'countdown',
        countdownEndsAt: env.clock.nowMs + 5000,
      });
      await act(async () => {
        await env.clock.advance(1600);
      });
      assert.equal(getRoomSnapshot()?.phase, 'countdown');
      assert.equal(roomScreenRenders, 1, 'RoomScreen must re-render once on phase transition to countdown');

      roomScreenRenders = 0;
      roomSubtreeCommits = 0;
      await act(async () => {
        await env.clock.advance(1200);
      });
      assert.equal(roomScreenRenders, 0, 'RoomScreen must have 0 parent re-renders during countdown ticks');
      assert.ok(roomSubtreeCommits > 0, 'countdown leaf must commit updates during countdown');

      // 3. Live phase: transition once, then 0 parent re-renders over 5s while leaf ticks 60s -> 55s
      const liveStartedAt = env.clock.nowMs;
      serverState = makeServerState({
        phase: 'live',
        durationSec: 60,
        startedAt: liveStartedAt,
        countdownEndsAt: 0,
      });
      await act(async () => {
        await env.clock.advance(1600);
      });
      assert.equal(getRoomSnapshot()?.phase, 'live');
      assert.ok(container.textContent.includes('58s') || container.textContent.includes('59s') || container.textContent.includes('60s'));

      roomScreenRenders = 0;
      roomSubtreeCommits = 0;
      await act(async () => {
        await env.clock.advance(5000);
      });
      assert.equal(roomScreenRenders, 0, 'RoomScreen must have 0 parent re-renders during 5s of live ticks');
      assert.ok(roomSubtreeCommits > 0, 'live countdown leaf must commit updates over 5s');
      assert.ok(container.textContent.includes('53s') || container.textContent.includes('54s') || container.textContent.includes('55s'));

      // 4. Ended phase: transition once, then 0 re-renders and 0 subtree commits over 5s
      serverState = makeServerState({
        phase: 'ended',
        durationSec: 60,
        startedAt: liveStartedAt,
        countdownEndsAt: 0,
      });
      await act(async () => {
        await env.clock.advance(1600);
      });
      assert.equal(getRoomSnapshot()?.phase, 'ended');
      roomScreenRenders = 0;
      roomSubtreeCommits = 0;
      await act(async () => {
        await env.clock.advance(5000);
      });
      assert.equal(roomScreenRenders, 0, 'RoomScreen must have 0 timer re-renders in ended phase');
      assert.equal(roomSubtreeCommits, 0, 'RoomScreen must have 0 subtree commits in ended phase');
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  } finally {
    env.cleanup();
  }
});

test('RoomScreen: shows room-not-found for guest with 0 members after 4.5s and cancels timeout if members arrive earlier', async () => {
  const env = installTestEnv();
  try {
    // Relay fails so guest stays in local mode with 0 members
    env.setFetch((async () =>
      ({
        ok: false,
        status: 404,
        json: async () => ({ ok: false }),
      }) as Response) as typeof fetch);

    joinRoom('654321', { id: 'guest-1', name: 'An', faculty: 'EN' });
    await flushMicrotasks();

    const container = env.document.createElement('div');
    env.document.body.appendChild(container);
    const root = createRoot(container as unknown as Element);

    await act(async () => {
      root.render(
        <RoomScreen onClose={() => {}} projectorMode={false} onToggleProjector={() => {}} />,
      );
    });

    await act(async () => {
      await env.clock.advance(4400);
    });
    assert.equal(
      container.textContent.includes('Không tìm thấy phòng PIN 654321'),
      false,
      'must not show room-not-found before 4.5s',
    );

    await act(async () => {
      await env.clock.advance(200);
    });
    assert.equal(
      container.textContent.includes('Không tìm thấy phòng PIN 654321'),
      true,
      'must show room-not-found after 4.5s with 0 members',
    );

    await act(async () => {
      root.unmount();
    });
    leaveRoom();

    // Case 2: members arrive at 2s via BroadcastChannel roster -> cancels timeout
    joinRoom('112233', { id: 'guest-2', name: 'Bình', faculty: 'EN' });
    await flushMicrotasks();

    const container2 = env.document.createElement('div');
    env.document.body.appendChild(container2);
    const root2 = createRoot(container2 as unknown as Element);

    await act(async () => {
      root2.render(
        <RoomScreen onClose={() => {}} projectorMode={false} onToggleProjector={() => {}} />,
      );
    });

    await act(async () => {
      await env.clock.advance(2000);
    });

    // Simulate Host broadcasting roster on the room's BroadcastChannel
    const hostChannel = new FakeBroadcastChannel('tohe-room-112233');
    await act(async () => {
      hostChannel.postMessage({
        type: 'roster',
        members: [
          { id: 'host-9', name: 'Cô Hoa', faculty: 'EN', isHost: true },
          { id: 'guest-2', name: 'Bình', faculty: 'EN', isHost: false },
        ],
        scores: [],
        mistakes: [],
        phase: 'lobby',
        topic: 'Thang từ CEFR A2→C2',
        faculty: 'en',
        mode: 'ladder',
        puzzleId: 'ladder-04',
        durationSec: 60,
        startedAt: 0,
        countdownEndsAt: 0,
      });
    });
    hostChannel.close();

    await act(async () => {
      await env.clock.advance(5000);
    });
    assert.equal(
      container2.textContent.includes('Không tìm thấy phòng PIN 112233'),
      false,
      'timeout must be cancelled once members arrive',
    );

    await act(async () => {
      root2.unmount();
    });
  } finally {
    env.cleanup();
  }
});

test('static inspection: LobbyScreen removes roomNow, emptySubscribe, and tutorialEligible while preserving finishTutorial persistence', () => {
  const source = fs.readFileSync(
    path.join(process.cwd(), 'src', 'components', 'lobby', 'LobbyScreen.tsx'),
    'utf8',
  );
  assert.equal(/\broomNow\b/.test(source), false, 'LobbyScreen.tsx must not contain roomNow');
  assert.equal(/\bemptySubscribe\b/.test(source), false, 'LobbyScreen.tsx must not contain emptySubscribe');
  assert.equal(/\btutorialEligible\b/.test(source), false, 'LobbyScreen.tsx must not contain tutorialEligible');
  assert.equal(
    source.includes("window.localStorage.setItem(TUTORIAL_DONE_KEY, '1')"),
    true,
    'finishTutorial() must still persist TUTORIAL_DONE_KEY',
  );
});
