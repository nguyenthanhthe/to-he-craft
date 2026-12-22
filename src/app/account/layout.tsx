import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `Tài khoản học viên | ${SITE_CONFIG.name}`,
  description:
    'Lưu tiến trình cá nhân trên thiết bị và đồng bộ xuyên thiết bị qua Cloudflare D1.',
  alternates: {
    canonical: '/account',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AccountLayout({ children }: LayoutProps<'/account'>) {
  return children;
}
