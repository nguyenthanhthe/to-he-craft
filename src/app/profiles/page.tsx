import type { Metadata } from 'next';
import { ProfilesClient } from './ProfilesClient';

export const metadata: Metadata = {
  title: 'Hồ Sơ Học Viên & Bảng Xếp Hạng',
  description:
    'Khám phá hồ sơ học viên 6 Khoa Ngôn ngữ, số lượng tượng Tò He đã nặn và điểm số nổi bật tại Festival.',
};

export default function ProfilesPage() {
  return <ProfilesClient />;
}
