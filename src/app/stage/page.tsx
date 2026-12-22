import type { Metadata } from 'next';
import { StageWallView } from '@/atelier/components/StageWallView';
import {
  SEO_OG_IMAGE_HEIGHT,
  SEO_OG_IMAGE_WIDTH,
  SEO_RUSH_OG_IMAGE_PATH,
} from '@/lib/seoLocales';
import { SITE_CONFIG } from '@/lib/siteConfig';

const title = `Mẹt Tò He Hội Trường | ${SITE_CONFIG.name}`;
const description =
  'Live auditorium projector bamboo tray for Global Tò He Atelier — scan QR on phones, sculpt in 20 seconds, and plant figurines live.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/stage',
  },
  openGraph: {
    type: 'website',
    url: '/stage',
    siteName: SITE_CONFIG.name,
    title,
    description,
    images: [
      {
        url: SEO_RUSH_OG_IMAGE_PATH,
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
    images: [SEO_RUSH_OG_IMAGE_PATH],
  },
};

export default function StagePage() {
  return <StageWallView />;
}
