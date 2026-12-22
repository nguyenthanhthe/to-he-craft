/**
 * Tò He Craft — Zero-PII 5-Star Community Feedback -> Cloudflare D1 + GitHub Issues (/api/feedback).
 *
 * Inspired by tuvi-master / Vận Mệnh's proven feedback proxy:
 *  - Strict same-origin check, honeypot trap (`website`), and per-IP rate limiting (8 / 10 min).
 *  - Persists every valid submission durably in Cloudflare D1 (`env.ROOMS` -> `feedback_entries` table).
 *  - When `env.GITHUB_FEEDBACK_TOKEN` is provisioned, creates a structured GitHub Issue directly on
 *    `env.GITHUB_FEEDBACK_REPO || 'nguyenthanhthe/to-he-craft'` with auto-labels (`user-feedback`,
 *    `cat:<category>`, `rating:<1..5>`) and an AI-Agent readable JSON block.
 *  - When no token is configured yet, still returns `202` with `mode: 'd1-saved'` plus a pre-filled
 *    GitHub Issue URL fallback so zero feedback is ever lost!
 */

const DEFAULT_REPO = 'nguyenthanhthe/to-he-craft';
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 8;

const VALID_CATEGORIES = new Set(['bug', 'ux', 'audio', 'i18n', 'feature', 'praise']);
const VALID_LANGS = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi']);

const CATEGORY_TITLES = {
  bug: 'Bug Report',
  ux: 'UI / UX',
  audio: 'Audio & Voices',
  i18n: 'Languages & i18n',
  feature: 'Feature Idea',
  praise: 'Player Praise',
};

const ipBuckets = new Map();
const initializedDbs = new WeakSet();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function sanitizeMd(input, maxLen = 1200) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/```/g, "'''")
    .replace(/[<>]/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLen);
}

function sanitizeInline(input, maxLen = 64) {
  if (typeof input !== 'string') return '';
  return input.replace(/[`\r\n<>]/g, '').trim().slice(0, maxLen);
}

export function sanitizeFeedbackInput(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'invalid-body' };
  }
  const website = typeof raw.website === 'string' ? raw.website.trim() : '';
  if (website.length > 0) {
    return { ok: true, honeypot: true };
  }

  let rating = null;
  if (raw.rating !== null && raw.rating !== undefined) {
    const r = Number(raw.rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) {
      return { ok: false, error: 'invalid-rating' };
    }
    rating = r;
  }

  const category =
    typeof raw.category === 'string' && VALID_CATEGORIES.has(raw.category)
      ? raw.category
      : 'ux';
  const lang =
    typeof raw.lang === 'string' && VALID_LANGS.has(raw.lang) ? raw.lang : 'en';
  const message = sanitizeMd(raw.message, 1200);
  const pagePath = sanitizeInline(raw.pagePath || '/', 64);
  const viewport = sanitizeInline(raw.viewport || '', 32);

  if (rating === null && message.length < 3) {
    return { ok: false, error: 'empty-feedback' };
  }

  return {
    ok: true,
    honeypot: false,
    data: { rating, category, lang, message, pagePath, viewport },
  };
}

export function buildFeedbackIssue(data, repo = DEFAULT_REPO) {
  const submittedAt = new Date().toISOString();
  const referenceId = `th-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const ratingTag = data.rating !== null ? `[${data.rating}★]` : '[Feedback]';
  const snippet = (
    data.message || `${CATEGORY_TITLES[data.category]} (${data.rating ?? '-'} stars)`
  )
    .replace(/\s+/g, ' ')
    .slice(0, 68);
  const title = `[PlayerFeedback]${ratingTag}[${data.category}] ${snippet}`;

  const starsLine =
    data.rating !== null
      ? `${'★'.repeat(data.rating)}${'☆'.repeat(5 - data.rating)} (${data.rating}/5)`
      : 'Not rated';

  const structured = {
    schemaVersion: '1.0.0',
    referenceId,
    submittedAt,
    rating: data.rating,
    category: data.category,
    lang: data.lang,
    pagePath: data.pagePath,
    viewport: data.viewport,
    message: data.message,
  };

  const body = [
    `## Tò He Craft Player Feedback (${referenceId})`,
    '',
    `- **Rating:** ${starsLine}`,
    `- **Category:** ${CATEGORY_TITLES[data.category]} (\`${data.category}\`)`,
    `- **Language:** \`${data.lang}\``,
    `- **Timestamp:** ${submittedAt}`,
    ...(data.pagePath ? [`- **Page:** \`${data.pagePath}\``] : []),
    ...(data.viewport ? [`- **Viewport:** \`${data.viewport}\``] : []),
    '',
    '### Message',
    data.message || '_(Star rating only — no text note)_',
    '',
    '### Structured Payload (Zero-PII)',
    '```json',
    JSON.stringify(structured, null, 2).replace(/```/g, "'''"),
    '```',
  ].join('\n');

  const labels = [
    'user-feedback',
    `cat:${data.category}`,
    ...(data.rating !== null ? [`rating:${data.rating}`] : []),
  ];

  const prefillIssueUrl =
    `https://github.com/${repo}/issues/new?title=${encodeURIComponent(title)}` +
    `&body=${encodeURIComponent(body)}&labels=${encodeURIComponent(labels.join(','))}`;

  return { referenceId, submittedAt, title, body, labels, prefillIssueUrl };
}

function isSameOrigin(request) {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite !== null && secFetchSite.trim().toLowerCase() !== 'same-origin') {
    return false;
  }
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const reqUrl = new URL(request.url);
    const origUrl = new URL(origin);
    return origUrl.origin === reqUrl.origin && origUrl.origin !== 'null';
  } catch {
    return false;
  }
}

function isJsonContentType(request) {
  const contentType = request.headers.get('content-type');
  if (!contentType) return false;
  const mediaType = contentType.split(';', 1)[0].trim().toLowerCase();
  return mediaType === 'application/json';
}

function checkRateLimit(request) {
  const ip =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local';
  const now = Date.now();
  const bucket = ipBuckets.get(ip) || [];
  const fresh = bucket.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (fresh.length >= RATE_LIMIT_MAX) {
    ipBuckets.set(ip, fresh);
    return false;
  }
  fresh.push(now);
  ipBuckets.set(ip, fresh);
  if (ipBuckets.size > 500) {
    const firstKey = ipBuckets.keys().next().value;
    if (firstKey) ipBuckets.delete(firstKey);
  }
  return true;
}

async function ensureFeedbackTable(db) {
  if (!db || initializedDbs.has(db)) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS feedback_entries (
        id TEXT PRIMARY KEY,
        rating INTEGER,
        category TEXT NOT NULL,
        lang TEXT NOT NULL,
        message TEXT NOT NULL,
        page_path TEXT,
        viewport TEXT,
        issue_number INTEGER,
        created_at INTEGER NOT NULL
      )`,
    )
    .run();
  initializedDbs.add(db);
}

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!isSameOrigin(request)) {
    return json({ ok: false, error: 'forbidden-origin' }, 403);
  }
  if (!isJsonContentType(request)) {
    return json({ ok: false, error: 'unsupported-media-type' }, 415);
  }
  if (!checkRateLimit(request)) {
    return json({ ok: false, error: 'rate-limited' }, 429);
  }

  let raw;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid-json' }, 400);
  }

  const parsed = sanitizeFeedbackInput(raw);
  if (!parsed.ok) {
    return json({ ok: false, error: parsed.error }, 400);
  }
  if (parsed.honeypot) {
    return json({ ok: true, delivered: false, mode: 'accepted', referenceId: 'th-ok' }, 202);
  }

  const repo = (env?.GITHUB_FEEDBACK_REPO || DEFAULT_REPO).trim();
  const token = (env?.GITHUB_FEEDBACK_TOKEN || '').trim();
  const issue = buildFeedbackIssue(parsed.data, repo);

  let issueNumber = null;
  let issueUrl = null;
  let delivered = false;

  if (token) {
    try {
      const ghRes = await fetch(`https://api.github.com/repos/${repo}/issues`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'to-he-craft-feedback/1.0',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify({
          title: issue.title,
          body: issue.body,
          labels: issue.labels,
        }),
      });
      if (ghRes.ok) {
        const created = await ghRes.json();
        issueNumber = typeof created?.number === 'number' ? created.number : null;
        issueUrl = typeof created?.html_url === 'string' ? created.html_url : null;
        delivered = true;
      }
    } catch {
      // Fall through cleanly to D1 persistence + pre-filled GitHub fallback
    }
  }

  if (env?.ROOMS) {
    try {
      await ensureFeedbackTable(env.ROOMS);
      await env.ROOMS.prepare(
        `INSERT OR REPLACE INTO feedback_entries
         (id, rating, category, lang, message, page_path, viewport, issue_number, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
      )
        .bind(
          issue.referenceId,
          parsed.data.rating,
          parsed.data.category,
          parsed.data.lang,
          parsed.data.message,
          parsed.data.pagePath,
          parsed.data.viewport,
          issueNumber,
          Date.now(),
        )
        .run();
    } catch {
      // Do not fail user submission if D1 is unavailable locally
    }
  }

  return json(
    {
      ok: true,
      delivered,
      mode: delivered ? 'github-issue' : 'd1-saved',
      referenceId: issue.referenceId,
      issueNumber,
      issueUrl: issueUrl || issue.prefillIssueUrl,
      prefillIssueUrl: issue.prefillIssueUrl,
    },
    delivered ? 200 : 202,
  );
}
