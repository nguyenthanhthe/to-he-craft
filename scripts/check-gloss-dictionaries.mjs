/**
 * Build-time completeness check for all 7 editorial gloss dictionaries.
 * Verifies every `src/game/data/glossDictionaries/{lang}.ts` contains:
 *  - All 31 canonical `audioKey` entries from `lexicon.ts` (non-empty strings)
 *  - All 7 target languages × 3 politeness tiers (`blunt`, `friendly`, `respectful`) handover notes (non-empty strings)
 */
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import ts from 'typescript';

const root = process.cwd();
const dictDir = resolve(root, 'src', 'game', 'data', 'glossDictionaries');
const LANGS = ['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi'];
const TIERS = ['blunt', 'friendly', 'respectful'];

async function walkJsFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walkJsFiles(full)));
    } else if (entry.isFile() && full.endsWith('.js')) {
      results.push(full);
    }
  }
  return results;
}

function toPosixRelative(fromDir, targetPath) {
  let rel = relative(fromDir, targetPath).replace(/\\/g, '/');
  if (!rel.startsWith('.')) rel = `./${rel}`;
  return rel;
}

async function rewritePathAliases(outRoot) {
  const files = await walkJsFiles(outRoot);
  const srcRoot = join(outRoot, 'src');
  for (const file of files) {
    const original = await readFile(file, 'utf8');
    if (!original.includes('@/')) continue;
    const fileDir = dirname(file);
    const rewritten = original.replace(
      /require\((['"])@\/([^'"]+)\1\)/g,
      (_match, quote, subPath) => {
        const target = join(srcRoot, subPath);
        return `require(${quote}${toPosixRelative(fileDir, target)}${quote})`;
      },
    );
    if (rewritten !== original) {
      await writeFile(file, rewritten, 'utf8');
    }
  }
}

const workDir = await mkdtemp(join(tmpdir(), 'tohe-gloss-check-'));
try {
  const entryFiles = [
    resolve(dictDir, 'types.ts'),
    resolve(root, 'src', 'game', 'data', 'lexicon.ts'),
    ...LANGS.map((l) => resolve(dictDir, `${l}.ts`)),
  ];

  const program = ts.createProgram(entryFiles, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    moduleResolution: ts.ModuleResolutionKind.Node10,
    esModuleInterop: true,
    skipLibCheck: true,
    strict: true,
    rootDir: root,
    outDir: workDir,
    baseUrl: root,
    paths: { '@/*': ['src/*'] },
  });

  const emitResult = program.emit();
  const diagnostics = ts
    .getPreEmitDiagnostics(program)
    .concat(emitResult.diagnostics)
    .filter((d) => d.category === ts.DiagnosticCategory.Error);

  if (diagnostics.length > 0) {
    for (const d of diagnostics) {
      const msg = ts.flattenDiagnosticMessageText(d.messageText, '\n');
      const loc = d.file
        ? `${relative(root, d.file.fileName)}:${d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1}`
        : 'ts';
      console.error(`[check-gloss] ${loc}: ${msg}`);
    }
    process.exit(1);
  }

  await rewritePathAliases(workDir);
  const req = createRequire(import.meta.url);
  const { CANONICAL_AUDIO_KEYS } = req(
    join(workDir, 'src', 'game', 'data', 'glossDictionaries', 'types.js'),
  );
  const { GAME_LANG_PROFILES } = req(
    join(workDir, 'src', 'game', 'data', 'lexicon.js'),
  );

  // Verify CANONICAL_AUDIO_KEYS matches all 31 keys in lexicon.ts
  const enProf = GAME_LANG_PROFILES.en;
  const lexiconKeys = [
    enProf.orderGreeting.audioKey,
    enProf.cheerLine.audioKey,
    ...enProf.handoverCards.map((c) => c.audioKey),
    ...Object.values(enProf.dyes).map((w) => w.audioKey),
    ...Object.values(enProf.mixes).map((w) => w.audioKey),
    ...Object.values(enProf.bases).map((w) => w.audioKey),
    ...Object.values(enProf.accessories).map((w) => w.audioKey),
  ];
  const uniqueLexKeys = [...new Set(lexiconKeys)];
  if (uniqueLexKeys.length !== 31) {
    console.error(`[check-gloss] Expected 31 canonical lexicon keys, found ${uniqueLexKeys.length}`);
    process.exit(1);
  }
  for (const key of uniqueLexKeys) {
    if (!CANONICAL_AUDIO_KEYS.includes(key)) {
      console.error(`[check-gloss] Missing key in CANONICAL_AUDIO_KEYS: ${key}`);
      process.exit(1);
    }
  }

  const errors = [];
  for (const lang of LANGS) {
    const mod = req(join(workDir, 'src', 'game', 'data', 'glossDictionaries', `${lang}.js`));
    const dict = mod.default;
    if (!dict || dict.lang !== lang) {
      errors.push(`${lang}.ts: missing default export or mismatched lang`);
      continue;
    }
    for (const key of uniqueLexKeys) {
      const val = dict.entries?.[key];
      if (typeof val !== 'string' || val.trim().length === 0) {
        errors.push(`${lang}.ts: missing or empty entry for "${key}"`);
      }
    }
    for (const targetLang of LANGS) {
      for (const tier of TIERS) {
        const note = dict.handoverNotes?.[targetLang]?.[tier];
        if (typeof note !== 'string' || note.trim().length === 0) {
          errors.push(`${lang}.ts: missing or empty handoverNote for ${targetLang}.${tier}`);
        }
      }
    }
  }

  if (errors.length > 0) {
    for (const err of errors) console.error(`[check-gloss] ${err}`);
    process.exit(1);
  }

  console.log(
    `[check-gloss] Verified all ${LANGS.length} gloss dictionaries (${uniqueLexKeys.length} audioKeys + ${LANGS.length}x${TIERS.length} handover notes each).`,
  );
} finally {
  await rm(workDir, { recursive: true, force: true });
}
