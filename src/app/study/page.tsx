import type { Metadata } from 'next';
import { GameShell } from '@/components/GameShell';
import { SITE_CONFIG } from '@/lib/siteConfig';

const studyTitle = `Phòng Học Thuật 6 Khoa Festival | ${SITE_CONFIG.name}`;
const studyDescription = `Thang sắc thái 5 bậc, ghép nhóm collocation 4×4, từ đa nghĩa 3 ngữ cảnh và phòng lớp học QR. ${SITE_CONFIG.trackLabel}.`;

export const metadata: Metadata = {
  title: studyTitle,
  description: studyDescription,
  alternates: {
    canonical: '/study',
  },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: 'Tò He Studio',
    url: `${SITE_CONFIG.url}/study`,
    title: studyTitle,
    description: studyDescription,
    images: [
      {
        url: '/og/rush-phoenix.jpg',
        width: 1200,
        height: 630,
        alt: studyTitle,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: studyTitle,
    description: studyDescription,
    images: ['/og/rush-phoenix.jpg'],
  },
};

export default function StudyPage() {
  return <GameShell />;
}
