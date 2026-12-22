import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `Cổng Thẩm Định Học Thuật | ${SITE_CONFIG.name}`,
  description:
    'Công cụ thẩm định nội dung văn hóa và ngôn ngữ dành cho giảng viên và cố vấn học thuật.',
  alternates: {
    canonical: '/review',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function ReviewLayout({ children }: { children: ReactNode }) {
  return children;
}
