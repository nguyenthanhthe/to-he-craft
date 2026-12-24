import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const stitchConfigPath = '.stitch.json';
const stitchConfig = existsSync(stitchConfigPath)
  ? JSON.parse(readFileSync(stitchConfigPath, 'utf8'))
  : {};
const workspace = stitchConfig.workspace ?? 'f2c6a00d-321c-47a8-bcfd-3ace16729bfa';
const qaContextId = stitchConfig.qaContextId ?? 'dc78f57b-be6f-42b5-9136-369e3f641ecf';
const i18nContextId = stitchConfig.i18nContextId ?? null;

const args = process.argv.slice(2);
const send = args.includes('--send');
const forceCreate = args.includes('--create');
const streamArg = args.find((a) => a.startsWith('--stream='))?.split('=')[1] ?? 'all';
if (!['qa', 'i18n', 'all'].includes(streamArg)) {
  throw new Error('Usage: node scripts/stitch-loop.mjs [--send] [--create] [--stream=qa|i18n|all]');
}
for (const arg of args) {
  if (!['--send', '--create'].includes(arg) && !arg.startsWith('--stream=')) {
    throw new Error(`Unknown argument: ${arg}`);
  }
}

const windows = process.platform === 'win32';
const cli = windows
  ? [process.execPath, join(process.env.APPDATA ?? '', 'npm/node_modules/@google/stitch/dist/stitch.js')]
  : ['stitch'];

function stitch(...params) {
  const output = execFileSync(cli[0], [...cli.slice(1), ...params], { encoding: 'utf8' });
  const result = JSON.parse(output);
  if (result.success === false) throw new Error(result.error?.message ?? 'Stitch CLI error');
  return result;
}

function runNodeCheck(name, scriptPath, extraArgs = []) {
  const result = spawnSync(process.execPath, [scriptPath, ...extraArgs], {
    stdio: 'ignore',
    timeout: 120000,
  });
  if (result.error || result.status === null) {
    return { name, script: scriptPath, exitCode: -1, error: result.error?.message ?? 'interrupted' };
  }
  return { name, script: scriptPath, exitCode: result.status };
}

function collectQaPayload() {
  const checks = [
    runNodeCheck('tests', 'scripts/run-atelier-tests.mjs'),
    runNodeCheck('tsc', 'node_modules/typescript/bin/tsc', ['--noEmit']),
    runNodeCheck('eslint', 'node_modules/eslint/bin/eslint.js', ['.']),
  ];

  const outIndexPath = 'out/index.html';
  const outIndexBytes = existsSync(outIndexPath) ? statSync(outIndexPath).size : 0;

  const chunksDir = 'out/_next/static/chunks';
  let chunkCount = 0;
  let chunkTotalBytes = 0;
  if (existsSync(chunksDir)) {
    const stack = [chunksDir];
    while (stack.length) {
      const dir = stack.pop();
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (entry.name.endsWith('.js')) {
          chunkCount += 1;
          chunkTotalBytes += statSync(full).size;
        }
      }
    }
  }

  const rootWebp = existsSync('public/game-art')
    ? readdirSync('public/game-art').filter((f) => f.endsWith('.webp')).length
    : 0;
  const thumbWebp = existsSync('public/game-art/thumbs')
    ? readdirSync('public/game-art/thumbs').filter((f) => f.endsWith('.webp')).length
    : 0;

  const swExists = existsSync('out/sw.js') || existsSync('public/sw.js');

  return {
    dataSource: 'tohe-studio-local-qa',
    description:
      'ULIS Innovation 2026 Finals QA gate exit codes (tests, tsc, eslint), hardened static export byte sizes, 3D WebP thumbnail counts, and offline Service Worker status.',
    data: {
      collectedAt: new Date().toISOString(),
      checks,
      allPassed: checks.every((c) => c.exitCode === 0),
      export: {
        outIndexBytes,
        chunkCount,
        chunkTotalBytes,
        hasServiceWorker: swExists,
      },
      assets: {
        rootWebpCount: rootWebp,
        thumbWebpCount: thumbWebp,
        totalGameArtWebp: rootWebp + thumbWebp,
      },
    },
  };
}

function collectI18nPayload() {
  const i18nSrc = readFileSync('src/studio/studioI18n.ts', 'utf8');
  const visibleMatch = i18nSrc.match(/export const VISIBLE_STUDIO_LANGS = \[([\s\S]*?)\] as const;/);
  const visibleLangs = visibleMatch
    ? [...visibleMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
    : [];

  const voiceDirs = existsSync('public/audio/voice')
    ? readdirSync('public/audio/voice', { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => ({
          dir: d.name,
          mp3Count: readdirSync(join('public/audio/voice', d.name)).filter((f) => f.endsWith('.mp3')).length,
        }))
    : [];

  const voiceMap = {
    vi: 'vi',
    en: 'en',
    ja: 'jp',
    ko: 'kr',
    zh: 'cn',
    'zh-TW': 'cn',
    fr: 'fr',
    ru: 'ru',
  };
  const voiceCoverage = visibleLangs.map((lang) => {
    const dir = voiceMap[lang] ?? null;
    const found = dir ? voiceDirs.find((v) => v.dir === dir) : null;
    return {
      lang,
      mode: found ? 'mp3' : 'tts-fallback',
      voiceDir: dir,
      mp3Count: found?.mp3Count ?? 0,
      rtl: lang === 'ar',
    };
  });

  const figSrc = existsSync('src/studio/worldCatalogI18n.ts')
    ? readFileSync('src/studio/worldCatalogI18n.ts', 'utf8')
    : '';
  const accSrc = existsSync('src/studio/worldCatalogAccI18n.ts')
    ? readFileSync('src/studio/worldCatalogAccI18n.ts', 'utf8')
    : '';

  const extLangs = visibleLangs.filter((l) => l !== 'vi' && l !== 'en');
  const figEntriesPerLang = extLangs.map((lang) => {
    const re = new RegExp(`(?:'${lang}'|\\b${lang}):\\s*\\{([\\s\\S]*?)\\n  \\},`);
    const body = figSrc.match(re)?.[1] ?? '';
    return { lang, count: [...body.matchAll(/:\s*\[/g)].length };
  });
  const accEntriesPerLang = extLangs.map((lang) => {
    const re = new RegExp(`(?:'${lang}'|\\b${lang}):\\s*\\{([\\s\\S]*?)\\n  \\},`);
    const body = accSrc.match(re)?.[1] ?? '';
    return { lang, count: [...body.matchAll(/:\s*\[/g)].length };
  });

  const figurinesComplete = figEntriesPerLang.every((e) => e.count === 22);
  const accessoriesComplete = accEntriesPerLang.every((e) => e.count === 21);

  return {
    dataSource: 'tohe-studio-i18n-audit',
    description:
      '14-language localization coverage audit (incl. Simplified zh, Traditional zh-TW, Russian ru, German de, Arabic ar RTL) across studio UI, 22 figurines, 21 accessories, and voice MP3 vs TTS fallback.',
    data: {
      collectedAt: new Date().toISOString(),
      visibleLangCount: visibleLangs.length,
      visibleLangs,
      rtlLangs: ['ar'],
      mp3LangCount: voiceCoverage.filter((v) => v.mode === 'mp3').length,
      ttsFallbackLangCount: voiceCoverage.filter((v) => v.mode === 'tts-fallback').length,
      voiceCoverage,
      catalogCoverage: {
        expectedFigurines: 22,
        expectedAccessories: 21,
        figurinesComplete,
        accessoriesComplete,
        figEntriesPerLang,
        accEntriesPerLang,
      },
    },
  };
}

function extractContextId(result) {
  const raw =
    result.data?.id ??
    result.data?.context?.id ??
    result.id ??
    result.data?.name ??
    result.name ??
    null;
  if (typeof raw === 'string' && raw.includes('/')) return raw.split('/').pop();
  return typeof raw === 'string' ? raw : null;
}

function pushStream(label, payload, existingId, persistKey) {
  const useCreate = forceCreate || !existingId;
  const schema = stitch(useCreate ? 'create' : 'edit', 'context', '--schema');
  if (!schema.properties?.body) throw new Error(`Unexpected context schema for ${label}`);
  const command = [
    ...(useCreate ? ['create', 'context'] : ['edit', 'context', existingId]),
    '--workspace',
    workspace,
    '--json',
    JSON.stringify(payload),
    '--format=json',
  ];
  stitch(...command, '--dry-run');
  console.log(`[${label}] Dry run OK (${useCreate ? 'create' : `edit ${existingId}`})`);
  console.log(JSON.stringify(payload, null, 2));
  if (send) {
    const result = stitch(...command);
    const id = extractContextId(result);
    console.log(`[${label}] Sent context:`, id ?? Object.keys(result));
    if (useCreate && persistKey && id) {
      stitchConfig[persistKey] = id;
      writeFileSync(stitchConfigPath, `${JSON.stringify(stitchConfig, null, 2)}\n`, 'utf8');
      console.log(`[${label}] Saved ${persistKey}=${id} to ${stitchConfigPath}`);
    }
  }
}

let anyFailure = false;

if (streamArg === 'qa' || streamArg === 'all') {
  const qaPayload = collectQaPayload();
  if (!qaPayload.data.allPassed) anyFailure = true;
  pushStream('qa', qaPayload, qaContextId, 'qaContextId');
}

if (streamArg === 'i18n' || streamArg === 'all') {
  const i18nPayload = collectI18nPayload();
  if (!i18nPayload.data.catalogCoverage.figurinesComplete || !i18nPayload.data.catalogCoverage.accessoriesComplete) {
    anyFailure = true;
  }
  pushStream('i18n', i18nPayload, i18nContextId, 'i18nContextId');
}

if (anyFailure) process.exitCode = 1;
