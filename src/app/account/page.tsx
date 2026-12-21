import type { Metadata } from 'next';
import { AccountClient } from './AccountClient';

export const metadata: Metadata = {
  title: 'Tài Khoản Học Viên',
  description:
    'Lưu tiến trình học viên trên thiết bị và đồng bộ xuyên thiết bị qua Cloudflare D1 với tùy chọn ẩn danh hoặc công khai.',
};

export default function AccountPage() {
  return <AccountClient />;
}
