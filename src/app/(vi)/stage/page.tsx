import type { Metadata } from 'next';
import { StageWallView } from '@/atelier/components/StageWallView';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `Mẹt Tò He Hội Trường | ${SITE_CONFIG.name}`,
  description:
    'Live auditorium projector bamboo tray for Global Tò He Atelier — scan QR on phones, sculpt in 20 seconds, and plant figurines live.',
};

export default function StagePage() {
  return <StageWallView />;
}
