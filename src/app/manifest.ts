import type { MetadataRoute } from 'next';
import { DEFAULT_SEO_LOCALE } from '@/lib/seoLocales';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    short_name: SITE_CONFIG.shortName,
    description: SITE_CONFIG.productType,
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#F7F5EE',
    theme_color: '#1D4ED8',
    categories: ['education'],
    lang: DEFAULT_SEO_LOCALE.htmlLang,
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/favicon.ico',
        sizes: '48x48 32x32 16x16',
        type: 'image/x-icon',
      },
    ],
  };
}
