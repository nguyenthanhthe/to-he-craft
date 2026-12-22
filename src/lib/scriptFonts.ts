/**
 * Self-hosted Cyrillic & CJK font resolution for HTML5 Canvas exports.
 *
 * `next/font/google` registers hashed `@font-face` family names inside CSS custom
 * properties on `<html>`. Canvas 2D `ctx.font` cannot evaluate `var(--font-*)`
 * directly, so this helper reads the computed custom properties and preloads the
 * script-specific unicode-range slices via `document.fonts.load`.
 */
import type { GameLangId } from '@/game/data/lexicon';

export interface CanvasFontStacks {
  sans: string;
  display: string;
  mono: string;
}

export interface ScriptFontVarConfig {
  sans: readonly string[];
  display: readonly string[];
  mono: readonly string[];
  sansFallback: string;
  displayFallback: string;
  monoFallback: string;
  sampleText: string;
}

const DEFAULT_SANS_FALLBACK = 'ui-sans-serif, system-ui, sans-serif';
const DEFAULT_DISPLAY_FALLBACK = 'Georgia, serif';
const DEFAULT_CJK_DISPLAY_FALLBACK = 'ui-sans-serif, system-ui, sans-serif';
const DEFAULT_MONO_FALLBACK = 'ui-monospace, monospace';

const LATIN_CONFIG: ScriptFontVarConfig = {
  sans: ['--font-latin-sans', '--font-sans'],
  display: ['--font-latin-display', '--font-display'],
  mono: ['--font-latin-mono', '--font-mono'],
  sansFallback: DEFAULT_SANS_FALLBACK,
  displayFallback: DEFAULT_DISPLAY_FALLBACK,
  monoFallback: DEFAULT_MONO_FALLBACK,
  sampleText: 'Tò He Craft 123',
};

const SCRIPT_FONT_VAR_MAP: Record<GameLangId, ScriptFontVarConfig> = {
  en: LATIN_CONFIG,
  fr: LATIN_CONFIG,
  vi: LATIN_CONFIG,
  ru: {
    sans: ['--font-cyrillic-sans', '--font-latin-sans', '--font-sans'],
    display: ['--font-cyrillic-display', '--font-latin-display', '--font-display'],
    mono: ['--font-latin-mono', '--font-mono'],
    sansFallback: DEFAULT_SANS_FALLBACK,
    displayFallback: DEFAULT_DISPLAY_FALLBACK,
    monoFallback: DEFAULT_MONO_FALLBACK,
    sampleText: 'Привет, мой Tò He ручной работы!',
  },
  kr: {
    sans: ['--font-kr', '--font-latin-sans', '--font-sans'],
    display: ['--font-kr', '--font-latin-display', '--font-display'],
    mono: ['--font-latin-mono', '--font-kr', '--font-mono'],
    sansFallback: DEFAULT_SANS_FALLBACK,
    displayFallback: DEFAULT_CJK_DISPLAY_FALLBACK,
    monoFallback: DEFAULT_MONO_FALLBACK,
    sampleText: '안녕하세요! 직접 빚은 또헤',
  },
  jp: {
    sans: ['--font-jp', '--font-latin-sans', '--font-sans'],
    display: ['--font-jp', '--font-latin-display', '--font-display'],
    mono: ['--font-latin-mono', '--font-jp', '--font-mono'],
    sansFallback: DEFAULT_SANS_FALLBACK,
    displayFallback: DEFAULT_CJK_DISPLAY_FALLBACK,
    monoFallback: DEFAULT_MONO_FALLBACK,
    sampleText: 'こんにちは！手作りトーヘ',
  },
  cn: {
    sans: ['--font-sc', '--font-latin-sans', '--font-sans'],
    display: ['--font-sc', '--font-latin-display', '--font-display'],
    mono: ['--font-latin-mono', '--font-sc', '--font-mono'],
    sansFallback: DEFAULT_SANS_FALLBACK,
    displayFallback: DEFAULT_CJK_DISPLAY_FALLBACK,
    monoFallback: DEFAULT_MONO_FALLBACK,
    sampleText: '你好！亲手捏的面人',
  },
};

export type CssVarReader = (varName: string) => string;

function readDocumentCssVar(varName: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') return '';
  if (typeof window.getComputedStyle !== 'function' || !document.documentElement) return '';
  try {
    return window.getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  } catch {
    return '';
  }
}

export function getScriptFontVariables(lang?: GameLangId): ScriptFontVarConfig {
  if (!lang) return LATIN_CONFIG;
  return SCRIPT_FONT_VAR_MAP[lang] ?? LATIN_CONFIG;
}

function splitFontList(raw: string): string[] {
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !part.startsWith('var('));
}

function buildFontStack(
  varNames: readonly string[],
  fallback: string,
  readVar: CssVarReader,
): string {
  const seen = new Set<string>();
  const families: string[] = [];

  for (const varName of varNames) {
    const raw = readVar(varName);
    if (!raw) continue;
    for (const family of splitFontList(raw)) {
      const key = family.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        families.push(family);
      }
    }
  }

  for (const fb of splitFontList(fallback)) {
    const key = fb.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      families.push(fb);
    }
  }

  return families.join(', ');
}

/**
 * Resolve concrete Canvas-ready font-family stacks for a given language by reading
 * the computed `next/font/google` CSS variables on `document.documentElement`.
 * Falls back cleanly to standard generic stacks when `getComputedStyle` is unavailable.
 */
export function resolveCanvasFontStacks(
  lang?: GameLangId,
  readVar: CssVarReader = readDocumentCssVar,
): CanvasFontStacks {
  const cfg = getScriptFontVariables(lang);
  return {
    sans: buildFontStack(cfg.sans, cfg.sansFallback, readVar),
    display: buildFontStack(cfg.display, cfg.displayFallback, readVar),
    mono: buildFontStack(cfg.mono, cfg.monoFallback, readVar),
  };
}

export function formatCanvasFont(
  weight: number | string,
  sizePx: number,
  familyStack: string,
): string {
  return `${weight} ${sizePx}px ${familyStack}`;
}

/**
 * Trigger loading of self-hosted script fonts (including CJK unicode-range slices)
 * before Canvas 2D draws, bounded by `timeoutMs` (default 1200ms) so offline or
 * slow environments never stall export.
 */
export async function ensureCanvasFontsReady(
  lang?: GameLangId,
  timeoutMs = 1200,
  sampleText?: string,
): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts) {
    return;
  }

  const cfg = getScriptFontVariables(lang);
  const stacks = resolveCanvasFontStacks(lang);
  const text = [cfg.sampleText, sampleText?.trim() ?? ''].filter(Boolean).join(' ');

  const pending: Promise<unknown>[] = [];

  if (typeof document.fonts.load === 'function') {
    const specs = [
      formatCanvasFont(500, 24, stacks.sans),
      formatCanvasFont(600, 24, stacks.sans),
      formatCanvasFont(700, 40, stacks.sans),
      formatCanvasFont(700, 46, stacks.display),
      formatCanvasFont(600, 22, stacks.mono),
      formatCanvasFont(700, 22, stacks.mono),
    ];
    for (const spec of specs) {
      try {
        pending.push(document.fonts.load(spec, text).catch(() => undefined));
      } catch {
        // Ignore invalid/unsupported font load calls in restricted environments.
      }
    }
  }

  if (document.fonts.ready) {
    pending.push(document.fonts.ready.catch(() => undefined));
  }

  if (pending.length === 0) return;

  const boundedTimeout = Math.max(0, timeoutMs);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      Promise.allSettled(pending),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, boundedTimeout);
      }),
    ]);
  } catch {
    // Never fail Canvas export because of Font Loading API quirks.
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
