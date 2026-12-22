import type { Metadata } from 'next';
import { StageWallView } from '@/atelier/components/StageWallView';
import { RUSH_OG_IMAGE } from '@/lib/seo';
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
    locale: 'vi_VN',
    url: '/stage',
    siteName: SITE_CONFIG.name,
    title,
    description,
    images: [
      {
        url: RUSH_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [RUSH_OG_IMAGE],
  },
};

export default function StagePage() {
  return <StageWallView />;
}
