import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import {
  SEO_DEFAULT_OG_IMAGE_PATH,
  SEO_OG_IMAGE_HEIGHT,
  SEO_OG_IMAGE_WIDTH,
} from '@/lib/seoLocales';
import { SITE_CONFIG } from '@/lib/siteConfig';

const title = `Learner Account & D1 Sync | ${SITE_CONFIG.name}`;
const description =
  'Save personal progress locally and opt in to cross-device Cloudflare D1 sync with full anonymous or public visibility control.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/account',
  },
  openGraph: {
    type: 'website',
    url: '/account',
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

export default function AccountLayout({ children }: { children: ReactNode }) {
  return children;
}
