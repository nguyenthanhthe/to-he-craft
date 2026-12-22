import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DEFAULT_OG_IMAGE } from '@/lib/seo';
import { SITE_CONFIG } from '@/lib/siteConfig';

const title = `Hồ sơ cộng đồng học viên | ${SITE_CONFIG.name}`;
const description =
  'Khám phá bảng hồ sơ cộng đồng học viên và thành tích nặn Tò He từ các khoa ngôn ngữ.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/profiles',
  },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: '/profiles',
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

export default function ProfilesLayout({ children }: { children: ReactNode }) {
  return children;
}
