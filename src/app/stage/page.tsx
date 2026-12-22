import type { Metadata } from 'next';
import { StageWallView } from '@/atelier/components/StageWallView';
import { SITE_CONFIG } from '@/lib/siteConfig';

const stageTitle = `Mẹt Tò He Hội Trường | ${SITE_CONFIG.name}`;
const stageDescription =
  'Live auditorium projector bamboo tray for Global Tò He Atelier — scan QR on phones, sculpt in 20 seconds, and plant figurines live.';

export const metadata: Metadata = {
  title: stageTitle,
  description: stageDescription,
  alternates: {
    canonical: '/stage',
  },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: 'Tò He Studio',
    url: `${SITE_CONFIG.url}/stage`,
    title: stageTitle,
    description: stageDescription,
    images: [
      {
        url: '/og/landing.jpg',
        width: 1200,
        height: 630,
        alt: stageTitle,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: stageTitle,
    description: stageDescription,
    images: ['/og/landing.jpg'],
  },
};

export default function StagePage() {
  return <StageWallView />;
}
