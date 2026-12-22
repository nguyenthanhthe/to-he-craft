import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const GLOBALS_CSS_PATH = path.join(ROOT, 'src', 'app', 'globals.css');
const UI_TSX_PATH = path.join(ROOT, 'src', 'components', 'ui.tsx');
const NUANCE_PANEL_PATH = path.join(ROOT, 'src', 'components', 'lobby', 'NuanceSculptorPanel.tsx');
const LOBBY_SCREEN_PATH = path.join(ROOT, 'src', 'components', 'lobby', 'LobbyScreen.tsx');
const AI_PARRY_PATH = path.join(ROOT, 'src', 'components', 'battle', 'AiParryPanel.tsx');
const RESULT_SCREEN_PATH = path.join(ROOT, 'src', 'components', 'result', 'ResultScreen.tsx');

const SURFACES = [
  { name: 'white surface', hex: '#FFFFFF' },
  { name: 'warm paper surface', hex: '#F7F5EE' },
  { name: 'craft tray surface', hex: '#FAF8F2' },
] as const;

function parseHexColor(hex: string): [number, number, number] {
  const normalized = hex.trim().replace(/^#/, '');
  assert.match(
    normalized,
    /^[0-9a-fA-F]{6}$/,
    `Expected 6-digit hex color, got "${hex}"`,
  );
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexColor(hex).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractCssToken(css: string, tokenName: string): string {
  const match = css.match(new RegExp(`${tokenName}\\s*:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  assert.ok(match, `Expected CSS token ${tokenName} with a 6-digit hex value in src/app/globals.css`);
  return match[1].toUpperCase();
}

test('semantic control contrast tokens meet WCAG 2.2 SC 1.4.11 (>= 3:1) and >= 4:1 target on all light surfaces', () => {
  const css = fs.readFileSync(GLOBALS_CSS_PATH, 'utf8');
  const borderControl = extractCssToken(css, '--border-control');
  const trackControl = extractCssToken(css, '--track-control');

  // Preserve decorative divider tokens unchanged
  assert.equal(extractCssToken(css, '--border-subtle'), '#E2DFD5');
  assert.equal(extractCssToken(css, '--border-strong'), '#CBD5E1');

  for (const [tokenName, tokenHex] of [
    ['--border-control', borderControl],
    ['--track-control', trackControl],
  ] as const) {
    for (const surface of SURFACES) {
      const ratio = contrastRatio(tokenHex, surface.hex);
      assert.ok(
        ratio >= 3.0,
        `${tokenName} (${tokenHex}) on ${surface.name} (${surface.hex}) has contrast ${ratio.toFixed(2)}:1, below WCAG 2.2 SC 1.4.11 minimum 3:1`,
      );
      assert.ok(
        ratio >= 4.0,
        `${tokenName} (${tokenHex}) on ${surface.name} (${surface.hex}) has contrast ${ratio.toFixed(2)}:1, below 4:1 design target`,
      );
    }
  }
});

test('range slider styles in globals.css use --track-control across base, WebKit, and Gecko tracks', () => {
  const css = fs.readFileSync(GLOBALS_CSS_PATH, 'utf8');

  assert.match(
    css,
    /\.eq-volume-range\s*\{[^}]*background-color:\s*var\(--track-control\)/,
    '.eq-volume-range base rule must use var(--track-control)',
  );
  assert.match(
    css,
    /\.eq-volume-range::-webkit-slider-runnable-track\s*\{[^}]*background-color:\s*var\(--track-control\)/,
    '.eq-volume-range::-webkit-slider-runnable-track must use var(--track-control)',
  );
  assert.match(
    css,
    /\.eq-volume-range::-moz-range-track\s*\{[^}]*background-color:\s*var\(--track-control\)/,
    '.eq-volume-range::-moz-range-track must use var(--track-control)',
  );
});

test('shared Input, Textarea, and Select primitives use --border-control and preserve focus styles', () => {
  const uiSource = fs.readFileSync(UI_TSX_PATH, 'utf8');

  for (const primitiveName of ['Input', 'Textarea', 'Select'] as const) {
    const startIdx = uiSource.indexOf(`export function ${primitiveName}(`);
    assert.ok(startIdx !== -1, `Could not find export function ${primitiveName} in src/components/ui.tsx`);
    const nextExportIdx = uiSource.indexOf('export function ', startIdx + 1);
    const block = nextExportIdx === -1 ? uiSource.slice(startIdx) : uiSource.slice(startIdx, nextExportIdx);

    assert.match(
      block,
      /border-\[var\(--border-control\)\]/,
      `${primitiveName} must use border-[var(--border-control)]`,
    );
    assert.doesNotMatch(
      block,
      /border-\[#CBD5E1\]/,
      `${primitiveName} must not revert to decorative border-[#CBD5E1]`,
    );
    assert.match(
      block,
      /focus:border-\[#1D4ED8\]/,
      `${primitiveName} must preserve focus:border-[#1D4ED8]`,
    );
    assert.match(
      block,
      /focus:ring-2/,
      `${primitiveName} must preserve focus:ring-2`,
    );
  }
});

test('custom inputs and Textarea overrides do not regress to #CBD5E1 borders or #E2DFD5 range tracks', () => {
  const nuanceSource = fs.readFileSync(NUANCE_PANEL_PATH, 'utf8');
  const lobbySource = fs.readFileSync(LOBBY_SCREEN_PATH, 'utf8');
  const aiParrySource = fs.readFileSync(AI_PARRY_PATH, 'utf8');
  const resultSource = fs.readFileSync(RESULT_SCREEN_PATH, 'utf8');

  // NuanceSculptorPanel sentence input and CEFR range slider
  assert.match(
    nuanceSource,
    /aria-label="Nhập câu muốn nặn sắc thái"[\s\S]{0,220}border-\[var\(--border-control\)\]/,
    'NuanceSculptorPanel sentence input must use border-[var(--border-control)]',
  );
  assert.match(
    nuanceSource,
    /aria-label="Kéo chọn mức độ trang trọng từ A2 đến C2"[\s\S]*?var\(--track-control\)[\s\S]*?\/>/,
    'NuanceSculptorPanel CEFR slider must use var(--track-control)',
  );
  assert.doesNotMatch(
    nuanceSource,
    /aria-label="Kéo chọn mức độ trang trọng từ A2 đến C2"[\s\S]{0,450}bg-\[#E2DFD5\]/,
    'NuanceSculptorPanel CEFR slider must not revert to bg-[#E2DFD5]',
  );

  // LobbyScreen inline feedback input
  assert.match(
    lobbySource,
    /aria-label="Góp ý 1 dòng"[\s\S]{0,220}border-\[var\(--border-control\)\]/,
    'LobbyScreen feedback input must use border-[var(--border-control)]',
  );

  // AiParryPanel and ResultScreen Textarea overrides
  assert.doesNotMatch(
    aiParrySource,
    /<Textarea[\s\S]{0,700}border-\[#CBD5E1\]/,
    'AiParryPanel Textarea must not override border with border-[#CBD5E1]',
  );
  assert.doesNotMatch(
    resultSource,
    /<Textarea[\s\S]{0,400}border-\[#CBD5E1\]/,
    'ResultScreen Textarea must not override border with border-[#CBD5E1]',
  );
});
