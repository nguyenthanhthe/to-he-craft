import type { Metadata } from 'next';
import { GameShell } from '@/components/GameShell';
import { DEFAULT_OG_IMAGE } from '@/lib/seo';
import { SITE_CONFIG } from '@/lib/siteConfig';

const title = `Phòng Học Thuật 6 Khoa Festival | ${SITE_CONFIG.name}`;
const description = `Thang sắc thái 5 bậc, ghép nhóm collocation 4×4, từ đa nghĩa 3 ngữ cảnh và phòng lớp học QR. ${SITE_CONFIG.trackLabel}.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/study',
  },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: '/study',
    siteName: SITE_CONFIG.name,
    title,
    description,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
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
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function StudyPage() {
  return <GameShell />;
}
