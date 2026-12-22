import type { Metadata } from 'next';
import { GameShell } from '@/components/GameShell';
import {
  SEO_DEFAULT_OG_IMAGE_PATH,
  SEO_OG_IMAGE_HEIGHT,
  SEO_OG_IMAGE_WIDTH,
} from '@/lib/seoLocales';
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

export default function StudyPage() {
  return <GameShell />;
}
