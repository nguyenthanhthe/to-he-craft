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
const testEntries = [
  resolve(root, 'tests', 'atelier-engine.test.ts'),
  resolve(root, 'tests', 'studio-world.test.ts'),
  resolve(root, 'tests', 'studio-economy.test.ts'),
  resolve(root, 'tests', 'studio-keepsakes.test.ts'),
  resolve(root, 'tests', 'studio-codex.test.ts'),
  resolve(root, 'tests', 'studio-invariants.test.ts'),
  resolve(root, 'tests', 'studio-challenges.test.ts'),
  resolve(root, 'tests', 'studio-sculpt-brushes.test.ts'),
  resolve(root, 'tests', 'carp-awakening.test.ts'),
  resolve(root, 'tests', 'carp-gift.test.ts'),
  resolve(root, 'tests', 'intro-3d.test.ts'),
  resolve(root, 'tests', 'transparency-feedback.test.ts'),
  resolve(root, 'tests', 'sound-and-i18n.test.ts'),
];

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
    let rewritten = original;
    if (rewritten.includes('.css')) {
      rewritten = rewritten.replace(
        /require\((['"])[^'"]+\.css\1\)/g,
        '({ __esModule: true, default: {} })',
      );
    }
    if (rewritten.includes('@/')) {
      const fileDir = dirname(file);
      rewritten = rewritten.replace(
        /require\((['"])@\/([^'"]+)\1\)/g,
        (_match, quote, subPath) => {
          const target = join(srcRoot, subPath);
          return `require(${quote}${toPosixRelative(fileDir, target)}${quote})`;
        },
      );
    }
    if (rewritten !== original) {
      await writeFile(file, rewritten, 'utf8');
    }
  }
}

const workDir = await mkdtemp(join(tmpdir(), 'tohe-atelier-tests-'));

try {
  const cssDts = join(workDir, 'css-modules.d.ts');
  await writeFile(
    cssDts,
    "declare module '*.module.css' { const styles: Record<string, string>; export default styles; }\ndeclare module '*.css';\n",
    'utf8',
  );
  const rootFiles = [...testEntries, cssDts];

  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    moduleResolution: ts.ModuleResolutionKind.Node10,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
    allowJs: true,
    resolveJsonModule: true,
    skipLibCheck: true,
    strict: true,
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
    const compiledTests = testEntries.map((entry) =>
      join(workDir, relative(root, entry).replace(/\.tsx?$/, '.js')),
    );
    const result = spawnSync(process.execPath, ['--test', ...compiledTests], {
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
