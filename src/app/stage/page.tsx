import type { Metadata } from 'next';
import { StageWallView } from '@/atelier/components/StageWallView';

export const metadata: Metadata = {
  title: 'Mẹt Tò He Hội Trường',
  description:
    'Live auditorium projector bamboo tray for Global Tò He Atelier — scan QR on phones, sculpt in 20 seconds, and plant figurines live.',
};

export default function StagePage() {
  return <StageWallView />;
}
