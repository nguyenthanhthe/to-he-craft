/**
 * Cloudflare Pages Edge Middleware (`functions/_middleware.ts`)
 *
 * Intercepts requests to the unprefixed root `/` and redirects visitors (`302`)
 * to their matching pre-rendered localized path (`/en/`, `/ko/`, `/ja/`, `/fr/`,
 * `/zh/`, `/ru/`, `/vi/`), prioritizing:
 *   1. Explicit `?lang=` query override on `/`
 *   2. Explicit user preference cookie (`tohe_locale`)
 *   3. `Accept-Language` request header negotiation
 *
 * Bypasses (passes straight through to `next()`):
 *   - Non-GET/HEAD requests
 *   - Any path other than `/` (already-prefixed `/ko/`, `/stage`, `/api/*`,
 *     `/manifest.webmanifest`, static assets under `/_next/*`, `/audio/*`, `/game-art/*`)
 *   - Auditorium & classroom QR handoffs (`/?wall=...`, `/?pin=...`)
 *   - Explicit bypass cookie (`tohe_no_redirect=1`)
 */
import {
  hasRedirectBypassCookie,
  parseAcceptLanguage,
  parseLocaleCookie,
  parseLocaleInput,
  type LocaleSlug,
} from '../src/lib/locale';

export interface PagesMiddlewareContext {
  request: Request;
  next: () => Promise<Response>;
}

function appendVaryHeader(existing: string | null, value: string): string {
  if (!existing) return value;
  const tokens = existing
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const toAdd = value
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !tokens.includes(t.toLowerCase()));
  if (toAdd.length === 0) return existing;
  return `${existing}, ${toAdd.join(', ')}`;
}

/**
 * Pure, unit-testable handler for Cloudflare Pages locale negotiation.
 */
export async function handleLocaleMiddleware(
  request: Request,
  next: () => Promise<Response>,
): Promise<Response> {
  // Only negotiate on GET / HEAD document requests
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return next();
  }

  const url = new URL(request.url);

  // Bypass every non-root path: localized prefixes (/ko/, /ja/, ...), /stage, /study,
  // /api/*, /manifest.webmanifest, /_next/*, /audio/*, /game-art/*, etc.
  if (url.pathname !== '/') {
    return next();
  }

  // Preserve auditorium QR (`/?wall=CODE`) and legacy classroom QR (`/?pin=123456`) handoffs
  if (url.searchParams.has('wall') || url.searchParams.has('pin')) {
    return next();
  }

  const cookieHeader = request.headers.get('Cookie');

  // Prevent redirect loops when an explicit bypass cookie is set
  if (hasRedirectBypassCookie(cookieHeader)) {
    return next();
  }

  // 1. Explicit `?lang=` query parameter on `/`
  let targetLocale: LocaleSlug | null = null;
  let stripLangParam = false;
  const queryLang = url.searchParams.get('lang');
  if (queryLang) {
    targetLocale = parseLocaleInput(queryLang);
    if (targetLocale) {
      stripLangParam = true;
    }
  }

  // 2. Explicit user locale preference cookie (`tohe_locale`)
  if (!targetLocale) {
    targetLocale = parseLocaleCookie(cookieHeader);
  }

  // 3. Browser `Accept-Language` header negotiation
  if (!targetLocale) {
    targetLocale = parseAcceptLanguage(request.headers.get('Accept-Language'));
  }

  if (targetLocale) {
    const redirectUrl = new URL(url.toString());
    redirectUrl.pathname = `/${targetLocale}/`;
    if (stripLangParam) {
      redirectUrl.searchParams.delete('lang');
    }
    const location = `${redirectUrl.pathname}${redirectUrl.search}`;
    return new Response(null, {
      status: 302,
      headers: {
        Location: location,
        Vary: 'Accept-Language, Cookie',
        'Cache-Control': 'private, no-store',
      },
    });
  }

  // No cookie and no supported Accept-Language match: serve default `/` with Vary header
  const response = await next();
  const headers = new Headers(response.headers);
  headers.set('Vary', appendVaryHeader(headers.get('Vary'), 'Accept-Language'));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function onRequest(context: PagesMiddlewareContext): Promise<Response> {
  return handleLocaleMiddleware(context.request, context.next);
}
