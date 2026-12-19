import type { Metadata } from 'next';
import { GameShell } from '@/components/GameShell';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `Phòng Học Thuật 6 Khoa Festival | ${SITE_CONFIG.name}`,
  description: `Thang sắc thái 5 bậc, ghép nhóm collocation 4×4, từ đa nghĩa 3 ngữ cảnh và phòng lớp học QR. ${SITE_CONFIG.trackLabel}.`,
};

export default function StudyPage() {
  return <GameShell />;
}
