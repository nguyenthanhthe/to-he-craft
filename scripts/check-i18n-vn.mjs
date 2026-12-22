/**
 * CI i18n guard: fails if hardcoded Vietnamese UI strings remain in
 * route or component files under src/app/, src/atelier/components/, or src/components/.
 *
 * All user-facing copy must live in src/i18n/* or src/atelier/data/i18n.ts.
 * Brand & author proper nouns (Tò He, TÒ HE, Nguyễn Thanh Thế) are allowlisted.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SCAN_DIRS = [
  join(ROOT, 'src', 'app'),
  join(ROOT, 'src', 'atelier', 'components'),
  join(ROOT, 'src', 'components'),
];

// Vietnamese-specific diacritics (excludes Latin/French-only chars like é, è, ê, à, ô, ç)
const VN_DIACRITIC_RE =
  /[ăđơưĂĐƠƯảãạấầẩẫậắằẳẵặẻẽẹếềểễệỉĩịỏõọốồổỗộớờởỡợủũụứừửữựỷỹỵẢÃẠẤẦẨẪẬẮẰẲẴẶẺẼẸẾỀỂỄỆỈĨỊỎÕỌỐỒỔỖỘỚỜỞỠỢỦŨỤỨỪỬỮỰỶỸỴ]/;

const ALLOWLIST_PATTERNS = [
  /Tò He/gi,
  /TÒ HE/g,
  /Nguyễn Thanh Thế/g,
  /Tiếng Việt/g,
];

async function walkTsFiles(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkTsFiles(full)));
    } else if (entry.isFile() && (full.endsWith('.ts') || full.endsWith('.tsx'))) {
      files.push(full);
    }
  }
  return files;
}

/**
 * Strip JS/TS block and line comments while preserving line numbers.
 */
function stripCommentsPreserveLines(source) {
  let out = '';
  let i = 0;
  const len = source.length;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    if (inSingle) {
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i++;
      continue;
    }

    if (inDouble) {
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
      i++;
      continue;
    }

    if (inTemplate) {
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '`') inTemplate = false;
      i++;
      continue;
    }

    if (ch === '/' && next === '/') {
      while (i < len && source[i] !== '\n') i++;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n';
        i++;
      }
      i += 2;
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '`') inTemplate = true;

    out += ch;
    i++;
  }
  return out;
}

function scrubAllowlist(line) {
  let cleaned = line;
  for (const pat of ALLOWLIST_PATTERNS) {
    cleaned = cleaned.replace(pat, '');
  }
  return cleaned;
}

const violations = [];

for (const dir of SCAN_DIRS) {
  const files = await walkTsFiles(dir);
  for (const file of files) {
    const raw = await readFile(file, 'utf8');
    const stripped = stripCommentsPreserveLines(raw);
    const lines = stripped.split('\n');
    for (let idx = 0; idx < lines.length; idx++) {
      const cleaned = scrubAllowlist(lines[idx]);
      if (VN_DIACRITIC_RE.test(cleaned)) {
        violations.push({
          file: relative(ROOT, file),
          line: idx + 1,
          text: lines[idx].trim().slice(0, 120),
        });
      }
    }
  }
}

if (violations.length > 0) {
  console.error(`[check-i18n-vn] Found ${violations.length} hardcoded Vietnamese string(s) outside i18n dictionaries:`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line}  ${v.text}`);
  }
  process.exit(1);
}

console.log('[check-i18n-vn] OK — 0 hardcoded Vietnamese UI strings found in route/component files.');
