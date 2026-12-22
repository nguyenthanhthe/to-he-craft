/**
 * Per-language script web font loader & Canvas font-stack resolver.
 *
 * - Latin (`en`, `fr`, `vi`) uses the preloaded Next.js Google Fonts (`Plus Jakarta Sans`,
 *   `Fraunces`, `JetBrains Mono`) with zero extra network requests.
 * - Cyrillic (`ru`) chains Next.js `Manrope` / `Lora` (`preload: false`) plus `JetBrains Mono`
 *   Cyrillic subset so Latin users never download Cyrillic WOFF2 files.
 * - CJK (`kr`, `jp`, `cn`) lazily injects one idempotent Google Fonts CSS2 `<link>` per language
 *   keyed by `data-tohe-font-lang` and awaits `document.fonts.load` with a bounded timeout cap so
 *   offline or blocked networks never stall UI or 1080x1350 Canvas exports.
 */
import type { GameLangId } from '@/game/data/lexicon';

export type CanvasFontRole = 'sans' | 'display' | 'mono';
export type CjkLangId = 'kr' | 'jp' | 'cn';

interface CjkFontConfig {
  readonly stylesheetUrl: string;
  readonly sansFamily: string;
  readonly serifFamily: string;
  readonly sampleText: string;
}

const CJK_FONT_CONFIGS: Readonly<Record<CjkLangId, CjkFontConfig>> = {
  kr: {
    stylesheetUrl:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@500;600;700&family=Noto+Serif+KR:wght@500;600;700&display=swap',
    sansFamily: '"Noto Sans KR"',
    serifFamily: '"Noto Serif KR"',
    sampleText: '안녕하세요',
  },
  jp: {
    stylesheetUrl:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500;600;700&family=Noto+Serif+JP:wght@500;600;700&display=swap',
    sansFamily: '"Noto Sans JP"',
    serifFamily: '"Noto Serif JP"',
    sampleText: 'こんにちは',
  },
  cn: {
    stylesheetUrl:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@500;600;700&family=Noto+Serif+SC:wght@500;600;700&display=swap',
    sansFamily: '"Noto Sans SC"',
    serifFamily: '"Noto Serif SC"',
    sampleText: '你好',
  },
};

export const CJK_FONT_STYLESHEETS: Readonly<Record<CjkLangId, string>> = {
  kr: CJK_FONT_CONFIGS.kr.stylesheetUrl,
  jp: CJK_FONT_CONFIGS.jp.stylesheetUrl,
  cn: CJK_FONT_CONFIGS.cn.stylesheetUrl,
};

function isCjkLang(lang: GameLangId): lang is CjkLangId {
  return lang === 'kr' || lang === 'jp' || lang === 'cn';
}

export function getCjkStylesheetUrl(lang: GameLangId): string | null {
  return isCjkLang(lang) ? CJK_FONT_CONFIGS[lang].stylesheetUrl : null;
}

function readRootCssFontVar(varName: string, fallback: string): string {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !document.documentElement ||
    typeof window.getComputedStyle !== 'function'
  ) {
    return fallback;
  }
  try {
    const raw = window.getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    return raw.length > 0 ? raw : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Resolves a Canvas 2D `ctx.font` family list for the given language and typographic role,
 * reading computed Next.js CSS font variables when running in the browser and chaining
 * Cyrillic or CJK script families cleanly after the base Latin brand fonts.
 */
export function getCanvasFontStack(lang: GameLangId, role: CanvasFontRole): string {
  const latinSans = readRootCssFontVar('--font-sans', '"Plus Jakarta Sans"');
  const latinDisplay = readRootCssFontVar('--font-display', '"Fraunces"');
  const latinMono = readRootCssFontVar('--font-mono', '"JetBrains Mono"');

  if (lang === 'ru') {
    if (role === 'display') {
      const cyrillicDisplay = readRootCssFontVar('--font-cyrillic-display', '"Lora"');
      return `${latinDisplay}, ${cyrillicDisplay}, Georgia, serif`;
    }
    if (role === 'mono') {
      return `${latinMono}, ui-monospace, monospace`;
    }
    const cyrillicSans = readRootCssFontVar('--font-cyrillic-sans', '"Manrope"');
    return `${latinSans}, ${cyrillicSans}, system-ui, sans-serif`;
  }

  if (isCjkLang(lang)) {
    const cfg = CJK_FONT_CONFIGS[lang];
    if (role === 'display') {
      return `${latinDisplay}, ${cfg.serifFamily}, ${cfg.sansFamily}, Georgia, serif`;
    }
    if (role === 'mono') {
      return `${latinMono}, ${cfg.sansFamily}, ui-monospace, monospace`;
    }
    return `${latinSans}, ${cfg.sansFamily}, system-ui, sans-serif`;
  }

  if (role === 'display') {
    return `${latinDisplay}, Georgia, serif`;
  }
  if (role === 'mono') {
    return `${latinMono}, ui-monospace, monospace`;
  }
  return `${latinSans}, system-ui, sans-serif`;
}

function raceWithTimeout(work: Promise<unknown>, timeoutMs: number): Promise<void> {
  const boundedMs = Math.max(0, timeoutMs);
  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      globalThis.clearTimeout(timer);
      resolve();
    };
    const timer = globalThis.setTimeout(finish, boundedMs);
    work.then(finish, finish);
  });
}

function injectCjkStylesheet(lang: CjkLangId): Promise<void> {
  if (typeof document === 'undefined' || !document.head) {
    return Promise.resolve();
  }
  const selector = `link[data-tohe-font-lang="${lang}"]`;
  const existing = document.head.querySelector(selector);
  if (existing) {
    return Promise.resolve();
  }

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = CJK_FONT_CONFIGS[lang].stylesheetUrl;
  link.setAttribute('data-tohe-font-lang', lang);

  const loadPromise = new Promise<void>((resolve) => {
    const done = () => resolve();
    if (typeof link.addEventListener === 'function') {
      link.addEventListener('load', done, { once: true });
      link.addEventListener('error', done, { once: true });
    } else {
      resolve();
    }
  });

  document.head.appendChild(link);
  return loadPromise;
}

/**
 * Ensures web fonts for the active game language are requested and awaited up to `timeoutMs`
 * (default 1200ms). Safe to call during SSR, offline, or in headless environments.
 */
export async function ensureScriptFontsLoaded(
  lang: GameLangId,
  timeoutMs = 1200,
): Promise<void> {
  if (typeof document === 'undefined') {
    return;
  }

  const work = (async () => {
    const fontSet = document.fonts;

    if (isCjkLang(lang)) {
      const cfg = CJK_FONT_CONFIGS[lang];
      await injectCjkStylesheet(lang);

      if (fontSet && typeof fontSet.load === 'function') {
        const loads: Array<Promise<unknown>> = [
          fontSet.load(`500 24px ${cfg.sansFamily}`, cfg.sampleText),
          fontSet.load(`600 24px ${cfg.sansFamily}`, cfg.sampleText),
          fontSet.load(`700 40px ${cfg.sansFamily}`, cfg.sampleText),
          fontSet.load(`600 32px ${cfg.serifFamily}`, cfg.sampleText),
          fontSet.load(`700 46px ${cfg.serifFamily}`, cfg.sampleText),
        ];
        if (fontSet.ready) {
          loads.push(fontSet.ready);
        }
        await Promise.allSettled(loads);
      } else if (fontSet?.ready) {
        await fontSet.ready;
      }
      return;
    }

    if (lang === 'ru' && fontSet && typeof fontSet.load === 'function') {
      const cyrillicSans = readRootCssFontVar('--font-cyrillic-sans', '"Manrope"');
      const cyrillicDisplay = readRootCssFontVar('--font-cyrillic-display', '"Lora"');
      const mono = readRootCssFontVar('--font-mono', '"JetBrains Mono"');
      const sample = 'Привет';
      const loads: Array<Promise<unknown>> = [
        fontSet.load(`500 24px ${cyrillicSans}`, sample),
        fontSet.load(`600 24px ${cyrillicSans}`, sample),
        fontSet.load(`700 40px ${cyrillicSans}`, sample),
        fontSet.load(`700 46px ${cyrillicDisplay}`, sample),
        fontSet.load(`700 22px ${mono}`, sample),
      ];
      if (fontSet.ready) {
        loads.push(fontSet.ready);
      }
      await Promise.allSettled(loads);
      return;
    }

    if (fontSet?.ready) {
      await fontSet.ready;
    }
  })();

  await raceWithTimeout(work, timeoutMs);
}
