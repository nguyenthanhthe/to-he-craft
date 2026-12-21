import type { Metadata } from 'next';
import { ReviewClient } from './ReviewClient';

export const metadata: Metadata = {
  title: 'Cổng Thẩm Định Mentor Festival',
  description:
    'Kiểm duyệt học liệu 6 Khoa Ngôn ngữ (Thang sắc thái, 4×4 Collocation, Từ đa nghĩa) và đồng bộ trạng thái thẩm định qua Cloudflare D1.',
};

export default function ReviewPage() {
  return <ReviewClient />;
}
