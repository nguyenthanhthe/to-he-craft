import type { MetadataRoute } from 'next';
import { SEO_SITE_URL } from '@/lib/seoLocales';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  const base = SEO_SITE_URL.replace(/\/+$/, '');
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/qa/', '/api/'],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
