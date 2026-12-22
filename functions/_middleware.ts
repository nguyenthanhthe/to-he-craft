/**
 * Cloudflare Pages Functions Edge Middleware (`functions/_middleware.ts`).
 *
 * Intercepts HTML document requests for `/` and localized paths (`/en/`, `/ko/`,
 * `/ja/`, `/fr/`, `/zh/`, `/ru/`, `/vi/`) or `?lang=` share links, rewriting
 * `<html lang>`, `<title>`, `<meta name="description">`, Open Graph, Twitter Card,
 * canonical URL, reciprocal `hreflang` links, and `VideoGame` JSON-LD at the edge
 * via Cloudflare's `HTMLRewriter` API.
 *
 * Guardrails:
 *  - Never rewrites `/api/*`, static asset directories (`/_next/`, `/art/`,
 *    `/game-art/`, `/audio/`, `/og/`, `/stitch/`), or non-HTML responses.
 *  - Never cloaks based on `Accept-Language`.
 *  - Always fails open to the static HTML response if rewriting throws.
 */
import {
  SEO_SITE_URL,
  buildHeadSeoMarkup,
  resolveRequestLocale,
} from '../src/lib/seoLocales';

interface CfElement {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): CfElement;
  setInnerContent(content: string, options?: { html?: boolean }): CfElement;
  append(content: string, options?: { html?: boolean }): CfElement;
  remove(): CfElement;
}

interface CfElementHandler {
  element?(element: CfElement): void | Promise<void>;
}

interface CfHtmlRewriter {
  on(selector: string, handlers: CfElementHandler): CfHtmlRewriter;
  transform(response: Response): Response;
}

interface CfHtmlRewriterCtor {
  new (): CfHtmlRewriter;
}

interface CfFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface PagesMiddlewareEnv {
  ASSETS?: CfFetcher;
}

export interface PagesMiddlewareContext {
  request: Request;
  env: PagesMiddlewareEnv;
  next: (input?: Request | string, init?: RequestInit) => Promise<Response>;
}

const BYPASS_PREFIXES: readonly string[] = [
  '/api/',
  '/_next/',
  '/art/',
  '/game-art/',
  '/audio/',
  '/og/',
  '/stitch/',
];

const STATIC_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|json|xml|txt|webmanifest|ico|svg|png|jpe?g|webp|avif|gif|mp3|wav|ogg|woff2?|ttf|eot|wasm)$/i;

const MANAGED_META_NAMES = new Set([
  'description',
  'twitter:card',
  'twitter:title',
  'twitter:description',
  'twitter:image',
  'twitter:image:alt',
]);

const MANAGED_META_PROPERTIES = new Set([
  'og:type',
  'og:site_name',
  'og:locale',
  'og:locale:alternate',
  'og:url',
  'og:title',
  'og:description',
  'og:image',
  'og:image:width',
  'og:image:height',
  'og:image:alt',
]);

export function shouldBypassMiddleware(pathname: string, method: string): boolean {
  const upperMethod = method.toUpperCase();
  if (upperMethod !== 'GET' && upperMethod !== 'HEAD') {
    return true;
  }
  if (pathname === '/api') {
    return true;
  }
  for (const prefix of BYPASS_PREFIXES) {
    if (pathname.startsWith(prefix)) {
      return true;
    }
  }
  if (STATIC_EXT_RE.test(pathname)) {
    return true;
  }
  return false;
}

function getHtmlRewriterCtor(): CfHtmlRewriterCtor | null {
  const candidate = (globalThis as unknown as { HTMLRewriter?: CfHtmlRewriterCtor }).HTMLRewriter;
  return typeof candidate === 'function' ? candidate : null;
}

export async function onRequest(context: PagesMiddlewareContext): Promise<Response> {
  const { request, env, next } = context;
  const url = new URL(request.url);

  if (shouldBypassMiddleware(url.pathname, request.method)) {
    return next();
  }

  const resolved = resolveRequestLocale(url);
  const isRootPath = url.pathname === '/' || url.pathname === '/index.html';
  const shouldRewriteRoute = resolved.isLocalePath || isRootPath;

  let response: Response;
  if (resolved.isLocalePath && env?.ASSETS) {
    // Serve the single static out/index.html asset for localized paths (/en/, /ko/, ...).
    const rootRequest = new Request(new URL('/', url.origin), {
      method: request.method,
      headers: request.headers,
    });
    response = await env.ASSETS.fetch(rootRequest);
  } else {
    response = await next();
  }

  if (!shouldRewriteRoute || response.status !== 200) {
    return response;
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('text/html')) {
    return response;
  }

  const HtmlRewriterCtor = getHtmlRewriterCtor();
  if (!HtmlRewriterCtor) {
    return response;
  }

  try {
    const { entry, source } = resolved;
    const headMarkup = buildHeadSeoMarkup(entry, source, SEO_SITE_URL);

    const rewriter = new HtmlRewriterCtor()
      .on('html', {
        element(el) {
          el.setAttribute('lang', entry.htmlLang);
          el.setAttribute('data-tohe-lang', entry.gameLang);
        },
      })
      .on('title', {
        element(el) {
          el.setInnerContent(entry.title);
        },
      })
      .on('meta', {
        element(el) {
          const name = (el.getAttribute('name') ?? '').toLowerCase();
          const property = (el.getAttribute('property') ?? '').toLowerCase();
          if (MANAGED_META_NAMES.has(name) || MANAGED_META_PROPERTIES.has(property)) {
            el.remove();
          }
        },
      })
      .on('link', {
        element(el) {
          const rel = (el.getAttribute('rel') ?? '').toLowerCase();
          if (rel === 'canonical' || (rel === 'alternate' && el.getAttribute('hreflang'))) {
            el.remove();
          }
        },
      })
      .on('script[type="application/ld+json"]', {
        element(el) {
          el.remove();
        },
      })
      .on('head', {
        element(el) {
          el.append(`\n${headMarkup}\n`, { html: true });
        },
      });

    return rewriter.transform(response);
  } catch {
    // Fail open to the untouched static HTML response on any rewriter error.
    return response;
  }
}
