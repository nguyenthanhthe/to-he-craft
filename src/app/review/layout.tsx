import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `Duyệt học liệu & Phản hồi | ${SITE_CONFIG.name}`,
  description:
    'Bảng rà soát học liệu đa ngữ và ghi nhận phản hồi chuyên môn từ giảng viên cố vấn.',
  alternates: {
    canonical: '/review',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function ReviewLayout({ children }: LayoutProps<'/review'>) {
  return children;
}
