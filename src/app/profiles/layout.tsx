import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import {
  SEO_DEFAULT_OG_IMAGE_PATH,
  SEO_OG_IMAGE_HEIGHT,
  SEO_OG_IMAGE_WIDTH,
} from '@/lib/seoLocales';
import { SITE_CONFIG } from '@/lib/siteConfig';

const title = `Learner Profiles Directory | ${SITE_CONFIG.name}`;
const description =
  'Browse learner profiles by faculty and proficiency level with privacy-first anonymous codes and Cloudflare D1 sync.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/profiles',
  },
  openGraph: {
    type: 'website',
    url: '/profiles',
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

export default function ProfilesLayout({ children }: { children: ReactNode }) {
  return children;
}
