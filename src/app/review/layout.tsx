import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import {
  SEO_DEFAULT_OG_IMAGE_PATH,
  SEO_OG_IMAGE_HEIGHT,
  SEO_OG_IMAGE_WIDTH,
} from '@/lib/seoLocales';
import { SITE_CONFIG } from '@/lib/siteConfig';

const title = `Curriculum Mentor Review Portal | ${SITE_CONFIG.name}`;
const description =
  'Review 6-faculty language curriculum items (nuance ladders, 4x4 collocation grids, and polysemy contexts) with Cloudflare D1 approval tracking.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/review',
  },
  openGraph: {
    type: 'website',
    url: '/review',
    siteName: SITE_CONFIG.name,
    title,
    description,
    images: [
      {
        url: SEO_DEFAULT_OG_IMAGE_PATH,
        width: SEO_OG_IMAGE_WIDTH,
        height: SEO_OG_IMAGE_HEIGHT,
        alt: title,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [SEO_DEFAULT_OG_IMAGE_PATH],
  },
};

export default function ReviewLayout({ children }: { children: ReactNode }) {
  return children;
}
