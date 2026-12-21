import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

import {
  SR_CONTEXT_SEPARATOR,
  computeAccessibleLabel,
  isLabelInName,
  normalizeAccessibleText,
} from '@/lib/a11yLabels';
import { GAME_LANG_ORDER, GAME_LANG_PROFILES } from '@/game/data/lexicon';

const ROOT_DIR = process.cwd();

function walkTsxFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsxFiles(full));
    } else if (entry.isFile() && full.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

function hasAriaAttribute(
  attrs: ts.NodeArray<ts.JsxAttributeLike>,
  name: string,
): boolean {
  return attrs.some(
    (attr) => ts.isJsxAttribute(attr) && attr.name.getText() === name,
  );
}

test('test_a11y_label_helper_preserves_visible_label_in_accessible_name', () => {
  // All 7 language codes must appear at the start of their computed accessible name.
  for (const langId of GAME_LANG_ORDER) {
    const profile = GAME_LANG_PROFILES[langId];
    const name = computeAccessibleLabel(profile.code, profile.nameNative);
    assert.ok(
      name.startsWith(profile.code),
      `Expected accessible name "${name}" to start with visible code "${profile.code}"`,
    );
    assert.ok(
      name.includes(SR_CONTEXT_SEPARATOR),
      `Expected separator between visible code and native name in "${name}"`,
    );
    assert.ok(
      isLabelInName(profile.code, name),
      `Expected WCAG 2.5.3 Label in Name match for "${profile.code}" in "${name}"`,
    );
  }

  // Locale toggle and HUD counter examples
  const localeName = computeAccessibleLabel('VI | EN', 'Switch to English');
  assert.equal(localeName, 'VI | EN — Switch to English');
  assert.ok(isLabelInName('VI | EN', localeName));
  assert.equal(isLabelInName('VI | EN', 'Switch to English'), false);

  // Deduplicates when srContext matches visibleLabel
  assert.equal(computeAccessibleLabel('Phrasebook', 'Phrasebook'), 'Phrasebook');
  assert.equal(computeAccessibleLabel('360°'), '360°');
  assert.equal(normalizeAccessibleText('  VI  |  EN  '), 'vi | en');
});

test('test_labeled_control_typescript_contract_forbids_mismatched_aria_label', () => {
  const virtualFile = path.join(ROOT_DIR, 'src', '__labeled_control_contract_check__.tsx');
  const sourceCode = [
    "import { LabeledControl } from '@/components/ui';",
    '',
    'export function ValidUsages() {',
    '  return (',
    '    <>',
    '      <LabeledControl visibleLabel="VI | EN" srContext="Switch to English" />',
    '      <LabeledControl visibleLabel="360°" />',
    '      <LabeledControl iconOnly aria-label="Close modal" />',
    '    </>',
    '  );',
    '}',
    '',
    'export function InvalidVisibleWithAriaLabel() {',
    '  return (',
    '    <LabeledControl visibleLabel="VI | EN" aria-label="Switch to English" />',
    '  );',
    '}',
    '',
    'export function InvalidIconOnlyWithoutAriaLabel() {',
    '  return <LabeledControl iconOnly />;',
    '}',
    '',
  ].join('\n');

  const compilerOptions: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    esModuleInterop: true,
    baseUrl: ROOT_DIR,
    paths: {
      '@/*': ['src/*'],
    },
  };

  const baseHost = ts.createCompilerHost(compilerOptions);
  const host: ts.CompilerHost = {
    ...baseHost,
    fileExists: (fileName) =>
      path.resolve(fileName) === virtualFile || baseHost.fileExists(fileName),
    readFile: (fileName) =>
      path.resolve(fileName) === virtualFile ? sourceCode : baseHost.readFile(fileName),
    getSourceFile: (fileName, languageVersion, onError, shouldCreateNewSourceFile) => {
      if (path.resolve(fileName) === virtualFile) {
        return ts.createSourceFile(fileName, sourceCode, languageVersion, true, ts.ScriptKind.TSX);
      }
      return baseHost.getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile);
    },
  };

  const program = ts.createProgram([virtualFile], compilerOptions, host);
  const diagnostics = ts
    .getPreEmitDiagnostics(program, program.getSourceFile(virtualFile))
    .filter((d) => d.category === ts.DiagnosticCategory.Error);

  const errorLines = diagnostics.map((d) =>
    d.file
      ? d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1
      : -1,
  );

  // Lines 1-11 (ValidUsages) must have zero TypeScript errors.
  const validErrors = diagnostics.filter((d) => {
    const line = d.file
      ? d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1
      : -1;
    return line <= 11;
  });
  assert.equal(
    validErrors.length,
    0,
    `Expected ValidUsages to type-check cleanly, got: ${validErrors.map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' ')).join('; ')}`,
  );

  // Line 15 (InvalidVisibleWithAriaLabel) must fail TypeScript compilation.
  assert.ok(
    errorLines.includes(15),
    `Expected TS error on line 15 when combining visibleLabel and aria-label; got errors on lines: ${errorLines.join(', ')}`,
  );

  // Line 20 (InvalidIconOnlyWithoutAriaLabel) must fail TypeScript compilation.
  assert.ok(
    errorLines.includes(20),
    `Expected TS error on line 20 when iconOnly omits aria-label; got errors on lines: ${errorLines.join(', ')}`,
  );
});

test('test_migrated_components_use_labeled_control_and_zero_button_aria_label_mismatches', () => {
  const expectedMigratedFiles = [
    {
      relPath: 'src/game/components/GameStallScreen.tsx',
      tokens: ['LabeledControl', 'LanguageToggleGroup'],
    },
    {
      relPath: 'src/atelier/components/StageWallView.tsx',
      tokens: ['LabeledControl'],
    },
    {
      relPath: 'src/game/components/LandingScreen.tsx',
      tokens: ['LabeledControl', 'LanguageToggleGroup'],
    },
    {
      relPath: 'src/game/components/PhrasebookModal.tsx',
      tokens: ['LanguageToggleGroup'],
    },
    {
      relPath: 'src/atelier/components/AtelierApp.tsx',
      tokens: ['LabeledControl'],
    },
  ];

  for (const { relPath, tokens } of expectedMigratedFiles) {
    const content = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
    for (const token of tokens) {
      assert.ok(
        content.includes(token),
        `Expected ${relPath} to use ${token}`,
      );
    }
  }

  // Scan every TSX file under src/ for raw <button aria-label=...> with visible text children.
  const violations: string[] = [];
  for (const filePath of walkTsxFiles(path.join(ROOT_DIR, 'src'))) {
    // LabeledControl itself implements the iconOnly primitive in src/components/ui.tsx.
    if (path.relative(ROOT_DIR, filePath) === path.join('src', 'components', 'ui.tsx')) {
      continue;
    }
    const sourceText = fs.readFileSync(filePath, 'utf8');
    const sf = ts.createSourceFile(
      filePath,
      sourceText,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );

    const visit = (node: ts.Node) => {
      if (
        ts.isJsxElement(node) &&
        node.openingElement.tagName.getText(sf) === 'button' &&
        hasAriaAttribute(node.openingElement.attributes.properties, 'aria-label')
      ) {
        for (const child of node.children) {
          if (ts.isJsxText(child) && child.getText(sf).trim().length > 0) {
            const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
            violations.push(`${path.relative(ROOT_DIR, filePath)}:${line} (JSXText)`);
          } else if (
            ts.isJsxElement(child) &&
            /^(span|p|strong|em|b|i|small|code|kbd|div)$/.test(
              child.openingElement.tagName.getText(sf),
            ) &&
            !hasAriaAttribute(
              child.openingElement.attributes.properties,
              'aria-hidden',
            )
          ) {
            const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
            violations.push(`${path.relative(ROOT_DIR, filePath)}:${line} (<${child.openingElement.tagName.getText(sf)}>)`);
          } else if (
            ts.isJsxExpression(child) &&
            child.expression &&
            (ts.isIdentifier(child.expression) ||
              ts.isPropertyAccessExpression(child.expression) ||
              ts.isStringLiteral(child.expression) ||
              ts.isNumericLiteral(child.expression) ||
              ts.isTemplateExpression(child.expression) ||
              ts.isNoSubstitutionTemplateLiteral(child.expression))
          ) {
            const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
            violations.push(`${path.relative(ROOT_DIR, filePath)}:${line} (JSXExpression)`);
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }

  assert.deepEqual(
    violations,
    [],
    `Found <button> elements combining aria-label with visible text children:\n${violations.join('\n')}`,
  );
});

test('test_eslint_rule_rejects_conflicting_aria_label_on_visible_text_button', () => {
  const eslintBin = path.join(ROOT_DIR, 'node_modules', '.bin', 'eslint');
  const badSnippet = [
    'export function BadButton() {',
    '  return (',
    '    <button type="button" aria-label="Switch to English">',
    '      <span>VI | EN</span>',
    '    </button>',
    '  );',
    '}',
  ].join('\n');

  const res = spawnSync(
    eslintBin,
    ['--stdin', '--stdin-filename', path.join(ROOT_DIR, 'src', '__eslint_label_check__.tsx')],
    {
      cwd: ROOT_DIR,
      input: badSnippet,
      encoding: 'utf8',
    },
  );

  assert.notEqual(
    res.status,
    0,
    'Expected ESLint to reject a <button> combining aria-label with visible text children',
  );
  const combinedOutput = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
  assert.match(
    combinedOutput,
    /WCAG 2\.5\.3 Label in Name/,
    `Expected ESLint output to mention WCAG 2.5.3 Label in Name, got:\n${combinedOutput}`,
  );
});
