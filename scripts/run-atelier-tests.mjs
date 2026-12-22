/**
 * Zero-dependency TypeScript test runner for Global Tò He Atelier pure engines & contracts.
 * Compiles `tests/atelier-engine.test.ts` + imported TS/JS modules into `os.tmpdir()`,
 * rewrites `@/` path aliases to relative emitted paths, runs `node --test`, and cleans up.
 */
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import ts from 'typescript';

const root = process.cwd();
const testEntry = resolve(root, 'tests', 'atelier-engine.test.ts');
const wallApiFile = resolve(root, 'functions', 'api', 'wall.js');
const ttsApiFile = resolve(root, 'functions', 'api', 'tts.js');
const telemetryApiFile = resolve(root, 'functions', 'api', 'telemetry.js');
const plazaSharedFile = resolve(root, 'functions', '_lib', 'plazaShared.js');
const plazaApiFile = resolve(root, 'functions', 'api', 'plaza.js');
const plazaReactApiFile = resolve(root, 'functions', 'api', 'plaza', 'react.js');
const plazaRushApiFile = resolve(root, 'functions', 'api', 'plaza', 'rush.js');
const plazaDailyApiFile = resolve(root, 'functions', 'api', 'plaza', 'daily.js');

async function walkFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walkFiles(full)));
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
  const files = await walkFiles(outRoot);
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

const workDir = await mkdtemp(join(tmpdir(), 'tohe-atelier-tests-'));

try {
  const rootFiles = [testEntry];
  for (const apiFile of [
    wallApiFile,
    ttsApiFile,
    telemetryApiFile,
    plazaSharedFile,
    plazaApiFile,
    plazaReactApiFile,
    plazaRushApiFile,
    plazaDailyApiFile,
  ]) {
    try {
      await readFile(apiFile, 'utf8');
      rootFiles.push(apiFile);
    } catch {
      // Optional API file
    }
  }

  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    moduleResolution: ts.ModuleResolutionKind.Node10,
    esModuleInterop: true,
    allowJs: true,
    resolveJsonModule: true,
    skipLibCheck: true,
    strict: true,
    rootDir: root,
    outDir: workDir,
    baseUrl: root,
    paths: {
      '@/*': ['src/*'],
    },
  };

  const program = ts.createProgram(rootFiles, options);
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
      console.error(`[test-compile] ${loc}: ${msg}`);
    }
    process.exitCode = 1;
  } else {
    await rewritePathAliases(workDir);
    const compiledTest = join(workDir, 'tests', 'atelier-engine.test.js');
    const result = spawnSync(process.execPath, ['--test', compiledTest], {
      cwd: root,
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_PATH: join(root, 'node_modules'),
      },
    });
    process.exitCode = result.status ?? 1;
  }
} finally {
  await rm(workDir, { recursive: true, force: true });
}
