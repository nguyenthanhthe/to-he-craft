import type { Metadata } from 'next';
import { GameShell } from '@/components/GameShell';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `6-Faculty Language Study Lab | ${SITE_CONFIG.name}`,
  description: `5-step nuance ladders, 4×4 collocation grids, 3-context polysemy puzzles, and live QR classroom rooms. ${SITE_CONFIG.trackLabel}.`,
};

export default function StudyPage() {
  return <GameShell />;
}
