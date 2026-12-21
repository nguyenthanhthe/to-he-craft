/**
 * Privacy-safe, bounded 3D sculpt performance telemetry collector.
 *
 * Design invariants:
 *  - Pre-allocated Uint32Array fixed-bin histograms: zero per-frame heap allocations.
 *  - Zero PII: never collects or transmits player IDs, session IDs, anonCode, IP,
 *    raw user-agent strings, stroke coordinates, or free-text logs.
 *  - Explicit opt-in required for production beacon emission; flushes at most once
 *    per sculpt session (< 2 KB) via navigator.sendBeacon with fetch keepalive fallback.
 *  - Every exported summary carries an explicit provenance tag.
 */

export const SCULPT_TELEMETRY_SCHEMA_VERSION = 1 as const;
export const SCULPT_TELEMETRY_MAX_BYTES = 2048;
export const SCULPT_TELEMETRY_OPT_IN_KEY = 'tohe_sculpt_telemetry_opt_in';
export const SCULPT_TELEMETRY_ENDPOINT = '/api/telemetry';
export const MAX_BIN_COUNT = 1_000_000;
export const MAX_SLOW_FRAME_TRIGGERS = 100_000;
export const MAX_CONTEXT_EVENT_COUNT = 1_000;

/** Fixed upper bounds (ms) for canvas mount -> first RAF startup histogram (8 bins). */
export const STARTUP_BIN_EDGES: readonly number[] = [
  100,
  250,
  500,
  1000,
  1500,
  2500,
  5000,
  Number.POSITIVE_INFINITY,
];

/** Fixed upper bounds (ms) for RAF frame interval histogram (8 bins). */
export const RAF_BIN_EDGES: readonly number[] = [
  12,
  18,
  25,
  34,
  50,
  100,
  200,
  Number.POSITIVE_INFINITY,
];

/** Fixed upper bounds (ms) for active stroke pointer -> RAF latency histogram (8 bins). */
export const STROKE_BIN_EDGES: readonly number[] = [
  8,
  16,
  25,
  34,
  50,
  100,
  200,
  Number.POSITIVE_INFINITY,
];

export const SCULPT_PROVENANCES = [
  'actual_handset_field',
  'actual_handset_local',
  'simulated_mobile_playwright_swiftshader',
  'replayed_node_cpu',
] as const;
export type SculptProvenance = (typeof SCULPT_PROVENANCES)[number];

export const SCULPT_DEVICE_CLASSES = [
  'mobile_dpr1',
  'mobile_dpr2',
  'mobile_dpr3',
  'tablet',
  'desktop',
] as const;
export type SculptDeviceClass = (typeof SCULPT_DEVICE_CLASSES)[number];

export const SCULPT_MODES = [
  'classic_3d',
  'volumetric_sdf',
  'fallback_2d',
] as const;
export type SculptMode = (typeof SCULPT_MODES)[number];

export const SCULPT_QUALITY_TIERS = [
  'low',
  'balanced',
  'detailed',
  'high',
] as const;
export type SculptQualityTier = (typeof SCULPT_QUALITY_TIERS)[number];

export const SCULPT_PERF_ALLOWED_KEYS: readonly string[] = [
  'kind',
  'schemaVersion',
  'buildVersion',
  'sculptMode',
  'qualityTier',
  'deviceClass',
  'provenance',
  'startupBins',
  'rafBins',
  'strokeBins',
  'slowFrameTriggers',
  'contextLostCount',
  'contextRestoredCount',
];

const BUILD_VERSION_RE = /^[a-zA-Z0-9._-]{1,24}$/;

export interface SculptPerfPayload {
  kind: 'sculpt_perf';
  schemaVersion: typeof SCULPT_TELEMETRY_SCHEMA_VERSION;
  buildVersion: string;
  sculptMode: SculptMode;
  qualityTier: SculptQualityTier;
  deviceClass: SculptDeviceClass;
  provenance: SculptProvenance;
  startupBins: number[];
  rafBins: number[];
  strokeBins: number[];
  slowFrameTriggers: number;
  contextLostCount: number;
  contextRestoredCount: number;
}

export interface SculptPerfSnapshot {
  buildVersion: string;
  sculptMode: SculptMode;
  qualityTier: SculptQualityTier;
  deviceClass: SculptDeviceClass;
  provenance: SculptProvenance;
  startupFirstRafMs: number | null;
  startupP50Ms: number | null;
  startupP95Ms: number | null;
  rafCount: number;
  rafP50Ms: number | null;
  rafP95Ms: number | null;
  strokeCount: number;
  strokeP50Ms: number | null;
  strokeP95Ms: number | null;
  slowFrameTriggers: number;
  contextLostCount: number;
  contextRestoredCount: number;
  beaconFlushed: boolean;
}

export interface SculptCollectorOptions {
  buildVersion?: string;
  sculptMode?: SculptMode;
  qualityTier?: SculptQualityTier;
  deviceClass?: SculptDeviceClass;
  provenance?: SculptProvenance;
  mountTs?: number;
}

export interface FlushBeaconDeps {
  optIn?: boolean;
  endpoint?: string;
  sendBeacon?: (url: string, data?: BodyInit | null) => boolean;
  fetchImpl?: (input: string, init?: RequestInit) => Promise<unknown>;
}

export interface FlushBeaconResult {
  sent: boolean;
  transport: 'sendBeacon' | 'fetch' | 'none';
  reason?: 'opt_out' | 'already_flushed' | 'empty' | 'oversize' | 'error';
  bytes?: number;
}

/** Map a non-negative millisecond value to a fixed histogram bin index (zero allocations). */
export function findBinIndex(valueMs: number, edges: readonly number[]): number {
  const clamped = Number.isFinite(valueMs) && valueMs >= 0 ? valueMs : 0;
  for (let i = 0; i < edges.length - 1; i += 1) {
    if (clamped <= edges[i]) return i;
  }
  return edges.length - 1;
}

/** Sum all counts in a fixed histogram bin array. */
export function sumHistogramBins(bins: ArrayLike<number>): number {
  let total = 0;
  for (let i = 0; i < bins.length; i += 1) {
    total += bins[i] || 0;
  }
  return total;
}

/**
 * Estimate a percentile (e.g., 0.5 for p50, 0.95 for p95) from fixed-bin histogram counts
 * using linear interpolation within the target bin.
 */
export function estimateHistogramPercentile(
  bins: ArrayLike<number>,
  edges: readonly number[],
  percentile: number,
): number | null {
  const total = sumHistogramBins(bins);
  if (total <= 0) return null;

  const p = Math.min(1, Math.max(0, percentile));
  const target = total * p;
  let cumulative = 0;

  for (let i = 0; i < bins.length && i < edges.length; i += 1) {
    const count = bins[i] || 0;
    if (count <= 0) continue;
    const nextCum = cumulative + count;
    if (nextCum >= target) {
      const lo = i === 0 ? 0 : edges[i - 1];
      const hi = edges[i];
      if (!Number.isFinite(hi)) {
        return Math.round(lo * 10) / 10;
      }
      const fraction = (target - cumulative) / count;
      const est = lo + Math.min(1, Math.max(0, fraction)) * (hi - lo);
      return Math.round(est * 10) / 10;
    }
    cumulative = nextCum;
  }

  const lastFinite = edges[edges.length - 2] ?? 0;
  return Math.round(lastFinite * 10) / 10;
}

export function sanitizeBuildVersion(raw?: string): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (BUILD_VERSION_RE.test(trimmed)) return trimmed;
  }
  return 'v6-main';
}

/**
 * Classify coarse device tier locally using viewport dimensions, DPR, and pointer coarseness.
 * Never reads or transmits raw navigator.userAgent strings.
 */
export function classifyDeviceClass(): SculptDeviceClass {
  if (typeof window === 'undefined') return 'desktop';
  const dpr = typeof window.devicePixelRatio === 'number' && Number.isFinite(window.devicePixelRatio)
    ? window.devicePixelRatio
    : 1;
  const minDim = Math.min(window.innerWidth || 1024, window.innerHeight || 768);
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  if (minDim <= 640 || (coarsePointer && minDim <= 768)) {
    if (dpr >= 2.5) return 'mobile_dpr3';
    if (dpr >= 1.5) return 'mobile_dpr2';
    return 'mobile_dpr1';
  }
  if (coarsePointer && minDim <= 1024) {
    return 'tablet';
  }
  return 'desktop';
}

function isLocalHostname(hostname: string): boolean {
  if (!hostname) return false;
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.startsWith('192.168.') ||
    hostname.startsWith('10.') ||
    hostname.endsWith('.local')
  );
}

/**
 * Determine explicit provenance enum. WebGL renderer string (if inspected) is used
 * strictly locally to detect SwiftShader and is NEVER stored or transmitted.
 */
export function detectProvenance(opts?: {
  search?: string;
  hostname?: string;
  webdriver?: boolean;
  isSwiftShader?: boolean;
  perfHudEnabled?: boolean;
}): SculptProvenance {
  const search =
    opts?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  if (search) {
    try {
      const params = new URLSearchParams(search);
      const explicit = params.get('perfProvenance');
      if (
        explicit &&
        (SCULPT_PROVENANCES as readonly string[]).includes(explicit)
      ) {
        return explicit as SculptProvenance;
      }
    } catch {
      // Ignore malformed search query
    }
  }

  const webdriver =
    opts?.webdriver ??
    (typeof navigator !== 'undefined' && navigator.webdriver === true);
  if (webdriver || opts?.isSwiftShader) {
    return 'simulated_mobile_playwright_swiftshader';
  }

  const perfHud = opts?.perfHudEnabled ?? isPerfHudEnabled(search);
  const hostname =
    opts?.hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  if (perfHud || isLocalHostname(hostname)) {
    return 'actual_handset_local';
  }

  return 'actual_handset_field';
}

/** Check whether the local read-only diagnostics HUD is enabled via `?perfHud=1`. */
export function isPerfHudEnabled(search?: string): boolean {
  const raw =
    search ?? (typeof window !== 'undefined' ? window.location.search : '');
  if (!raw) return false;
  try {
    const params = new URLSearchParams(raw);
    return params.get('perfHud') === '1';
  } catch {
    return false;
  }
}

/**
 * Check explicit opt-in flag for production sculpt performance beacons.
 * Disabled by default (`false`). Enabled via `?perfTelemetry=1` or explicit localStorage opt-in.
 */
export function isSculptTelemetryOptIn(search?: string): boolean {
  const raw =
    search ?? (typeof window !== 'undefined' ? window.location.search : '');
  if (raw) {
    try {
      const params = new URLSearchParams(raw);
      const q = params.get('perfTelemetry') ?? params.get('telemetryOptIn');
      if (q === '1' || q === 'true') return true;
      if (q === '0' || q === 'false') return false;
    } catch {
      // Ignore malformed search query
    }
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(SCULPT_TELEMETRY_OPT_IN_KEY) === '1';
    }
  } catch {
    // Storage unavailable (private browsing / sandbox)
  }
  return false;
}

/** Persist explicit local opt-in preference for sculpt telemetry beacons. */
export function setSculptTelemetryOptIn(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (enabled) {
        window.localStorage.setItem(SCULPT_TELEMETRY_OPT_IN_KEY, '1');
      } else {
        window.localStorage.removeItem(SCULPT_TELEMETRY_OPT_IN_KEY);
      }
    }
  } catch {
    // Fail silently if storage is blocked
  }
}

function isValidBinArray(value: unknown, expectedLen: number): value is number[] {
  if (!Array.isArray(value) || value.length !== expectedLen) return false;
  for (let i = 0; i < value.length; i += 1) {
    const n = value[i];
    if (
      typeof n !== 'number' ||
      !Number.isInteger(n) ||
      n < 0 ||
      n > MAX_BIN_COUNT
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Strict zero-PII validator for `kind: 'sculpt_perf'` payloads.
 * Rejects unknown top-level keys, invalid enums, out-of-bounds counts, and payloads > 2 KB.
 */
export function validateSculptPerfPayload(
  raw: unknown,
): { ok: true; payload: SculptPerfPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'invalid_object' };
  }

  const obj = raw as Record<string, unknown>;
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i += 1) {
    if (!SCULPT_PERF_ALLOWED_KEYS.includes(keys[i])) {
      return { ok: false, error: `unknown_field:${keys[i]}` };
    }
  }

  if (obj.kind !== 'sculpt_perf') return { ok: false, error: 'invalid_kind' };
  if (obj.schemaVersion !== SCULPT_TELEMETRY_SCHEMA_VERSION) {
    return { ok: false, error: 'invalid_schema_version' };
  }
  if (typeof obj.buildVersion !== 'string' || !BUILD_VERSION_RE.test(obj.buildVersion)) {
    return { ok: false, error: 'invalid_build_version' };
  }
  if (
    typeof obj.sculptMode !== 'string' ||
    !(SCULPT_MODES as readonly string[]).includes(obj.sculptMode)
  ) {
    return { ok: false, error: 'invalid_sculpt_mode' };
  }
  if (
    typeof obj.qualityTier !== 'string' ||
    !(SCULPT_QUALITY_TIERS as readonly string[]).includes(obj.qualityTier)
  ) {
    return { ok: false, error: 'invalid_quality_tier' };
  }
  if (
    typeof obj.deviceClass !== 'string' ||
    !(SCULPT_DEVICE_CLASSES as readonly string[]).includes(obj.deviceClass)
  ) {
    return { ok: false, error: 'invalid_device_class' };
  }
  if (
    typeof obj.provenance !== 'string' ||
    !(SCULPT_PROVENANCES as readonly string[]).includes(obj.provenance)
  ) {
    return { ok: false, error: 'invalid_provenance' };
  }
  if (!isValidBinArray(obj.startupBins, STARTUP_BIN_EDGES.length)) {
    return { ok: false, error: 'invalid_startup_bins' };
  }
  if (!isValidBinArray(obj.rafBins, RAF_BIN_EDGES.length)) {
    return { ok: false, error: 'invalid_raf_bins' };
  }
  if (!isValidBinArray(obj.strokeBins, STROKE_BIN_EDGES.length)) {
    return { ok: false, error: 'invalid_stroke_bins' };
  }
  if (
    typeof obj.slowFrameTriggers !== 'number' ||
    !Number.isInteger(obj.slowFrameTriggers) ||
    obj.slowFrameTriggers < 0 ||
    obj.slowFrameTriggers > MAX_SLOW_FRAME_TRIGGERS
  ) {
    return { ok: false, error: 'invalid_slow_frame_triggers' };
  }
  if (
    typeof obj.contextLostCount !== 'number' ||
    !Number.isInteger(obj.contextLostCount) ||
    obj.contextLostCount < 0 ||
    obj.contextLostCount > MAX_CONTEXT_EVENT_COUNT
  ) {
    return { ok: false, error: 'invalid_context_lost_count' };
  }
  if (
    typeof obj.contextRestoredCount !== 'number' ||
    !Number.isInteger(obj.contextRestoredCount) ||
    obj.contextRestoredCount < 0 ||
    obj.contextRestoredCount > MAX_CONTEXT_EVENT_COUNT
  ) {
    return { ok: false, error: 'invalid_context_restored_count' };
  }

  const payload: SculptPerfPayload = {
    kind: 'sculpt_perf',
    schemaVersion: SCULPT_TELEMETRY_SCHEMA_VERSION,
    buildVersion: obj.buildVersion,
    sculptMode: obj.sculptMode as SculptMode,
    qualityTier: obj.qualityTier as SculptQualityTier,
    deviceClass: obj.deviceClass as SculptDeviceClass,
    provenance: obj.provenance as SculptProvenance,
    startupBins: [...obj.startupBins],
    rafBins: [...obj.rafBins],
    strokeBins: [...obj.strokeBins],
    slowFrameTriggers: obj.slowFrameTriggers,
    contextLostCount: obj.contextLostCount,
    contextRestoredCount: obj.contextRestoredCount,
  };

  const encodedBytes = new TextEncoder().encode(JSON.stringify(payload)).length;
  if (encodedBytes > SCULPT_TELEMETRY_MAX_BYTES) {
    return { ok: false, error: 'payload_too_large' };
  }

  return { ok: true, payload };
}

/**
 * Bounded in-memory collector backed by pre-allocated Uint32Array bins.
 * Recording methods perform zero heap allocations.
 */
export class SculptTelemetryCollector {
  private readonly startupBins = new Uint32Array(STARTUP_BIN_EDGES.length);
  private readonly rafBins = new Uint32Array(RAF_BIN_EDGES.length);
  private readonly strokeBins = new Uint32Array(STROKE_BIN_EDGES.length);

  private buildVersion: string;
  private sculptMode: SculptMode;
  private qualityTier: SculptQualityTier;
  private deviceClass: SculptDeviceClass;
  private provenance: SculptProvenance;

  private mountTs: number;
  private startupRecorded = false;
  private startupFirstRafMs: number | null = null;
  private slowFrameTriggers = 0;
  private contextLostCount = 0;
  private contextRestoredCount = 0;
  private flushed = false;

  constructor(options: SculptCollectorOptions = {}) {
    this.buildVersion = sanitizeBuildVersion(
      options.buildVersion ??
        (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_APP_BUILD : undefined),
    );
    this.sculptMode = options.sculptMode ?? 'classic_3d';
    this.qualityTier = options.qualityTier ?? 'balanced';
    this.deviceClass = options.deviceClass ?? classifyDeviceClass();
    this.provenance = options.provenance ?? detectProvenance();
    this.mountTs =
      options.mountTs ??
      (typeof performance !== 'undefined' ? performance.now() : 0);
  }

  setContext(patch: {
    sculptMode?: SculptMode;
    qualityTier?: SculptQualityTier;
    provenance?: SculptProvenance;
  }): void {
    if (patch.sculptMode) this.sculptMode = patch.sculptMode;
    if (patch.qualityTier) this.qualityTier = patch.qualityTier;
    if (patch.provenance) this.provenance = patch.provenance;
  }

  /** Record first RAF latency relative to mountTs (idempotent; only first RAF counts). */
  recordFirstRaf(nowTs: number): void {
    if (this.startupRecorded) return;
    this.startupRecorded = true;
    const elapsed = Math.max(0, nowTs - this.mountTs);
    this.startupFirstRafMs = Math.round(elapsed * 10) / 10;
    this.recordStartupMs(elapsed);
  }

  /** Record a startup timing sample (ms) directly into the pre-allocated Uint32Array. */
  recordStartupMs(durationMs: number): void {
    const idx = findBinIndex(durationMs, STARTUP_BIN_EDGES);
    if (this.startupBins[idx] < MAX_BIN_COUNT) {
      this.startupBins[idx] += 1;
    }
  }

  /** Record a RAF frame interval (ms) directly into the pre-allocated Uint32Array. */
  recordRafIntervalMs(intervalMs: number): void {
    if (!Number.isFinite(intervalMs) || intervalMs < 0) return;
    const idx = findBinIndex(intervalMs, RAF_BIN_EDGES);
    if (this.rafBins[idx] < MAX_BIN_COUNT) {
      this.rafBins[idx] += 1;
    }
  }

  /** Record an active stroke pointer-to-RAF latency (ms) directly into the pre-allocated Uint32Array. */
  recordStrokeToRafMs(latencyMs: number): void {
    if (!Number.isFinite(latencyMs) || latencyMs < 0) return;
    const idx = findBinIndex(latencyMs, STROKE_BIN_EDGES);
    if (this.strokeBins[idx] < MAX_BIN_COUNT) {
      this.strokeBins[idx] += 1;
    }
  }

  /** Record an `onVolumetricFrameSlow` trigger. */
  recordSlowFrameTrigger(): void {
    if (this.slowFrameTriggers < MAX_SLOW_FRAME_TRIGGERS) {
      this.slowFrameTriggers += 1;
    }
  }

  /** Record a `webglcontextlost` event. */
  recordContextLost(): void {
    if (this.contextLostCount < MAX_CONTEXT_EVENT_COUNT) {
      this.contextLostCount += 1;
    }
  }

  /** Record a `webglcontextrestored` event. */
  recordContextRestored(): void {
    if (this.contextRestoredCount < MAX_CONTEXT_EVENT_COUNT) {
      this.contextRestoredCount += 1;
    }
  }

  hasSamples(): boolean {
    return (
      sumHistogramBins(this.startupBins) > 0 ||
      sumHistogramBins(this.rafBins) > 0 ||
      sumHistogramBins(this.strokeBins) > 0 ||
      this.slowFrameTriggers > 0 ||
      this.contextLostCount > 0 ||
      this.contextRestoredCount > 0
    );
  }

  hasFlushed(): boolean {
    return this.flushed;
  }

  /** Direct read-only view of pre-allocated typed arrays (for memory-bound tests). */
  getBinArrays(): {
    startupBins: Uint32Array;
    rafBins: Uint32Array;
    strokeBins: Uint32Array;
  } {
    return {
      startupBins: this.startupBins,
      rafBins: this.rafBins,
      strokeBins: this.strokeBins,
    };
  }

  /** Build the compact, zero-PII wire payload for beacon or JSON export. */
  buildPayload(): SculptPerfPayload {
    return {
      kind: 'sculpt_perf',
      schemaVersion: SCULPT_TELEMETRY_SCHEMA_VERSION,
      buildVersion: this.buildVersion,
      sculptMode: this.sculptMode,
      qualityTier: this.qualityTier,
      deviceClass: this.deviceClass,
      provenance: this.provenance,
      startupBins: Array.from(this.startupBins),
      rafBins: Array.from(this.rafBins),
      strokeBins: Array.from(this.strokeBins),
      slowFrameTriggers: this.slowFrameTriggers,
      contextLostCount: this.contextLostCount,
      contextRestoredCount: this.contextRestoredCount,
    };
  }

  /** Build a live snapshot with p50/p95 estimates for the local `?perfHud=1` overlay. */
  buildSnapshot(): SculptPerfSnapshot {
    return {
      buildVersion: this.buildVersion,
      sculptMode: this.sculptMode,
      qualityTier: this.qualityTier,
      deviceClass: this.deviceClass,
      provenance: this.provenance,
      startupFirstRafMs: this.startupFirstRafMs,
      startupP50Ms: estimateHistogramPercentile(this.startupBins, STARTUP_BIN_EDGES, 0.5),
      startupP95Ms: estimateHistogramPercentile(this.startupBins, STARTUP_BIN_EDGES, 0.95),
      rafCount: sumHistogramBins(this.rafBins),
      rafP50Ms: estimateHistogramPercentile(this.rafBins, RAF_BIN_EDGES, 0.5),
      rafP95Ms: estimateHistogramPercentile(this.rafBins, RAF_BIN_EDGES, 0.95),
      strokeCount: sumHistogramBins(this.strokeBins),
      strokeP50Ms: estimateHistogramPercentile(this.strokeBins, STROKE_BIN_EDGES, 0.5),
      strokeP95Ms: estimateHistogramPercentile(this.strokeBins, STROKE_BIN_EDGES, 0.95),
      slowFrameTriggers: this.slowFrameTriggers,
      contextLostCount: this.contextLostCount,
      contextRestoredCount: this.contextRestoredCount,
      beaconFlushed: this.flushed,
    };
  }

  /**
   * Flush at most one compact (< 2 KB) JSON summary per sculpt session when opt-in is enabled.
   * Uses `navigator.sendBeacon` with a `fetch(..., { keepalive: true })` fallback.
   * Always fails silently — never throws or blocks sculpting.
   */
  flushBeacon(deps: FlushBeaconDeps = {}): FlushBeaconResult {
    const optIn = deps.optIn ?? isSculptTelemetryOptIn();
    if (!optIn) {
      return { sent: false, transport: 'none', reason: 'opt_out' };
    }
    if (this.flushed) {
      return { sent: false, transport: 'none', reason: 'already_flushed' };
    }
    if (!this.hasSamples()) {
      return { sent: false, transport: 'none', reason: 'empty' };
    }

    const payload = this.buildPayload();
    const body = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(body).length;
    if (bytes > SCULPT_TELEMETRY_MAX_BYTES) {
      return { sent: false, transport: 'none', reason: 'oversize', bytes };
    }

    const endpoint = deps.endpoint ?? SCULPT_TELEMETRY_ENDPOINT;
    this.flushed = true;

    try {
      const sendBeaconFn =
        deps.sendBeacon ??
        (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function'
          ? navigator.sendBeacon.bind(navigator)
          : undefined);

      if (sendBeaconFn) {
        const blob =
          typeof Blob !== 'undefined'
            ? new Blob([body], { type: 'application/json' })
            : body;
        const ok = sendBeaconFn(endpoint, blob);
        if (ok) {
          return { sent: true, transport: 'sendBeacon', bytes };
        }
      }

      const fetchFn =
        deps.fetchImpl ??
        (typeof fetch === 'function' ? fetch : undefined);
      if (fetchFn) {
        void Promise.resolve(
          fetchFn(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: true,
          }),
        ).catch(() => {
          // Fail silently
        });
        return { sent: true, transport: 'fetch', bytes };
      }
    } catch {
      // Fail silently
      return { sent: false, transport: 'none', reason: 'error', bytes };
    }

    return { sent: false, transport: 'none', reason: 'error', bytes };
  }
}
