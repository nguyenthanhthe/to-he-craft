import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `Hồ sơ học viên | ${SITE_CONFIG.name}`,
  description:
    'Danh sách hồ sơ học viên và tiến trình luyện tập giao tiếp liên văn hóa.',
  alternates: {
    canonical: '/profiles',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function ProfilesLayout({ children }: LayoutProps<'/profiles'>) {
  return children;
}
