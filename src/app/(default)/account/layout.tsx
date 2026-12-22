import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `Tài khoản học viên | ${SITE_CONFIG.name}`,
  description:
    'Quản lý tài khoản học viên, mã ẩn danh và đồng bộ tiến trình học tập trên Tò He Craft.',
  alternates: {
    canonical: '/account',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AccountLayout({ children }: { children: ReactNode }) {
  return children;
}
