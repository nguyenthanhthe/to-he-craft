import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import {
  SUPPORTED_LANGS,
  HTML_LANG_MAP,
  LANG_META,
  SWITCHER_ARIA,
  type GameLangId,
} from '@/i18n/types';
import { ROUTE_TITLES, resolveSecondaryRouteKey } from '@/i18n/routeTitles';
import { getShellCopy } from '@/i18n/shell';
import { getAccountCopy } from '@/i18n/account';
import { getReviewCopy } from '@/i18n/review';
import { getPlayCopy } from '@/i18n/play';
import { getStudyCopy } from '@/i18n/study';
import { getRoomCopy } from '@/i18n/room';
import { getStudioModalCopy } from '@/i18n/studioModal';
import { ATELIER_COPY_BY_LANG, getAtelierCopy } from '@/atelier/data/i18n';

const VN_DIACRITIC_RE =
  /[ăđơưĂĐƠƯảãạấầẩẫậắằẳẵặẻẽẹếềểễệỉĩịỏõọốồổỗộớờởỡợủũụứừửữựỷỹỵẢÃẠẤẦẨẪẬẮẰẲẴẶẺẼẸẾỀỂỄỆỈĨỊỎÕỌỐỒỔỖỘỚỜỞỠỢỦŨỤỨỪỬỮỰỶỸỴ]/;

function collectStrings(value: unknown, path = ''): Array<{ path: string; text: string }> {
  if (typeof value === 'string') {
    return [{ path, text: value }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, idx) => collectStrings(item, `${path}[${idx}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) =>
      collectStrings(v, path ? `${path}.${k}` : k),
    );
  }
  return [];
}

function collectShapeKeys(value: unknown, prefix = ''): string[] {
  if (Array.isArray(value)) {
    return [`${prefix}:array(${value.length})`];
  }
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .flatMap((k) =>
        collectShapeKeys(
          (value as Record<string, unknown>)[k],
          prefix ? `${prefix}.${k}` : k,
        ),
      );
  }
  return [`${prefix}:${typeof value}`];
}

function scrubProperNouns(text: string): string {
  return text
    .replace(/Tò He/gi, '')
    .replace(/TÒ HE/g, '')
    .replace(/Nguyễn Thanh Thế/g, '')
    .replace(/Tiếng Việt/g, '');
}

test('SUPPORTED_LANGS covers all 7 languages with English first', () => {
  assert.deepEqual([...SUPPORTED_LANGS], ['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi']);
  for (const lang of SUPPORTED_LANGS) {
    assert.ok(HTML_LANG_MAP[lang], `HTML_LANG_MAP missing ${lang}`);
    assert.ok(LANG_META[lang], `LANG_META missing ${lang}`);
    assert.ok(SWITCHER_ARIA[lang], `SWITCHER_ARIA missing ${lang}`);
  }
});

test('ROUTE_TITLES covers all 6 secondary routes in all 7 languages with no VN leakage in non-vi', () => {
  const routes = ['stage', 'study', 'play', 'account', 'profiles', 'review'] as const;
  for (const route of routes) {
    assert.equal(resolveSecondaryRouteKey(`/${route}`), route);
    for (const lang of SUPPORTED_LANGS) {
      const title = ROUTE_TITLES[route][lang];
      assert.ok(typeof title === 'string' && title.length > 0, `Missing title for ${route}.${lang}`);
      if (lang !== 'vi') {
        assert.equal(
          VN_DIACRITIC_RE.test(scrubProperNouns(title)),
          false,
          `Vietnamese diacritic leaked in ROUTE_TITLES.${route}.${lang}: "${title}"`,
        );
      }
    }
  }
  assert.equal(resolveSecondaryRouteKey('/'), null);
  assert.equal(resolveSecondaryRouteKey('/play/en-ielts-debate'), 'play');
});

const DICTIONARIES: Array<{ name: string; getter: (lang: GameLangId) => unknown }> = [
  { name: 'atelier', getter: (l) => getAtelierCopy(l) },
  { name: 'shell', getter: (l) => getShellCopy(l) },
  { name: 'account', getter: (l) => getAccountCopy(l) },
  { name: 'review', getter: (l) => getReviewCopy(l) },
  { name: 'play', getter: (l) => getPlayCopy(l) },
  { name: 'study', getter: (l) => getStudyCopy(l) },
  { name: 'room', getter: (l) => getRoomCopy(l) },
  { name: 'studioModal', getter: (l) => getStudioModalCopy(l) },
];

for (const { name, getter } of DICTIONARIES) {
  test(`dictionary "${name}" has 7-language key parity and zero Vietnamese leakage in non-vi locales`, () => {
    const enCopy = getter('en');
    const enShape = collectShapeKeys(enCopy);

    for (const lang of SUPPORTED_LANGS) {
      const copy = getter(lang);
      const shape = collectShapeKeys(copy);
      assert.deepEqual(
        shape,
        enShape,
        `Key/shape mismatch between "${name}.en" and "${name}.${lang}"`,
      );

      const strings = collectStrings(copy);
      assert.ok(strings.length > 0, `Dictionary "${name}.${lang}" should have string entries`);
      for (const { path, text } of strings) {
        assert.ok(text.trim().length > 0, `Empty string in "${name}.${lang}.${path}"`);
        if (lang !== 'vi') {
          assert.equal(
            VN_DIACRITIC_RE.test(scrubProperNouns(text)),
            false,
            `Vietnamese diacritic leaked in "${name}.${lang}.${path}": "${text}"`,
          );
        }
      }
    }
  });
}

test('ATELIER_COPY_BY_LANG contains all 7 supported languages', () => {
  assert.deepEqual(
    Object.keys(ATELIER_COPY_BY_LANG).sort(),
    [...SUPPORTED_LANGS].sort(),
  );
});

test('atelier-store.ts has retired isolated locale state in favor of useToHeGameStore', async () => {
  const storeSource = await readFile(
    resolve(process.cwd(), 'src', 'atelier', 'store', 'atelier-store.ts'),
    'utf8',
  );
  assert.equal(
    /\bsetLocale\b|\btoggleLocale\b/.test(storeSource),
    false,
    'atelier-store.ts must not define isolated setLocale/toggleLocale state',
  );
});
