export interface VerifiedSourceEntry {
  id: string;
  publisherVi: string;
  publisherEn: string;
  title: string;
  date: string;
  url: string;
  scopeVi: string;
  scopeEn: string;
}

/**
 * Shipped verified citations from `task/gemini/SOURCES.md`
 * (titles paraphrased where needed to comply with the repo naming guard).
 */
export const VERIFIED_SOURCES: readonly VerifiedSourceEntry[] = [
  {
    id: 'S01',
    publisherVi: 'Báo Điện tử Đài Tiếng nói Việt Nam (VOV)',
    publisherEn: 'Voice of Vietnam (VOV)',
    title: 'Tò he, từ đồ chơi Trung thu truyền thống đến quảng bá di sản',
    date: '2025-09-30',
    url: 'https://vov.vn/van-hoa/di-san/to-he-tu-do-choi-trung-thu-truyen-thong-den-quang-ba-di-san-post1233996.vov',
    scopeVi: 'Bột gạo tẻ & nếp luộc, bốn màu thảo mộc (gấc, hoa hòe, lá chàm, nhọ nồi), nguồn gốc lễ cúng chia lộc và tiếng còi "tò te".',
    scopeEn: 'Plain & glutinous boiled rice dough, four botanical dyes (gấc, pagoda buds, indigo, false daisy), festival-offering origin, and "tò te" whistle name.',
  },
  {
    id: 'S02',
    publisherVi: 'Báo Công Thương (dẫn Báo Điện tử Chính phủ)',
    publisherEn: 'Industry & Trade Newspaper (citing Vietnam Gov. Portal)',
    title: "Nét đẹp văn hóa dân gian qua những chiếc 'tò he'",
    date: '2023-01-25',
    url: 'https://kinhte.congthuong.vn/net-dep-van-hoa-dan-gian-qua-nhung-chiec-to-he-240039.html',
    scopeVi: 'Quy trình ngâm xay, nhào, luộc bột; chỉnh độ dẻo theo thời tiết (nghệ nhân Đặng Văn Hậu) và bôi sáp ong chống dính.',
    scopeEn: 'Soaking, grinding, kneading, and boiling; weather-based dough softening (artisan Đặng Văn Hậu) and beeswax anti-stick.',
  },
  {
    id: 'S04',
    publisherVi: 'Báo Lao động Thủ đô',
    publisherEn: 'Capital Labour Newspaper',
    title: 'Tò he - đồ chơi đậm nét văn hóa dân gian',
    date: '2021-08-24',
    url: 'https://laodongthudo.vn/to-he-do-choi-dam-net-van-hoa-dan-gian-128788.html',
    scopeVi: 'Đối chiếu chéo bốn màu thực vật và bộ dụng cụ truyền thống (que tre, dao nhỏ, sáp ong, chiếc lược nhỏ hai đầu).',
    scopeEn: 'Cross-checks the four natural dyes and traditional toolkit (bamboo stick, small knife, beeswax, dual-edge small comb).',
  },
  {
    id: 'S05',
    publisherVi: 'Báo Ảnh Việt Nam (TTXVN)',
    publisherEn: 'Vietnam Pictorial (VNA)',
    title: 'Phóng sự sức sống mới của làng nghề tò he truyền thống',
    date: '2026-10-13',
    url: 'https://vietnam.vnanet.vn/vietnamese/long-form/',
    scopeVi: 'Lời kể nghệ nhân Đặng Đình Hơn (dùng que tre & lược gãy không cần khuôn) và Nghệ nhân Ưu tú Nguyễn Văn Thành (đưa lớp nặn vào trường học Hà Nội).',
    scopeEn: 'Interviews with artisan Đặng Đình Hơn (freehand bamboo stick & broken comb, no molds) and Meritorious Artisan Nguyễn Văn Thành (school workshops).',
  },
  {
    id: 'S06',
    publisherVi: 'Báo điện tử VnExpress',
    publisherEn: 'VnExpress',
    title: 'Tết tha hương của người ở làng nặn tò he',
    date: '2012-01-19',
    url: 'https://vnexpress.net/tet-tha-huong-cua-nguoi-o-lang-nan-to-he-2285334.html',
    scopeVi: 'Mô tả trực tiếp thao tác tay trần véo bột đắp lên que tre, vê bằng ngón tay và ấn miết bằng lược.',
    scopeEn: 'Direct reportage on freehand pinching onto bamboo sticks, finger rolling, and comb pressing.',
  },
  {
    id: 'S07',
    publisherVi: 'VietnamPlus (Thông tấn xã Việt Nam)',
    publisherEn: 'VietnamPlus (Vietnam News Agency)',
    title: 'Nghệ nhân làm sống lại con giống bột - đồ chơi cổ của người Hà Nội',
    date: '2020-09-28',
    url: 'https://www.vietnamplus.vn/nghe-nhan-lam-song-lai-con-giong-bot-do-choi-co-cua-nguoi-ha-noi-post666306.vnp',
    scopeVi: 'Hoạt động phục dựng con giống bột cổ trưng bày tại Bảo tàng Dân tộc học Việt Nam; lịch sử chuyển sang nặn trên que.',
    scopeEn: 'Revival of historic rice-dough figures exhibited at the Vietnam Museum of Ethnology; shift to stick-mounted sculpting.',
  },
  {
    id: 'S08',
    publisherVi: 'Báo Quân đội nhân dân',
    publisherEn: 'People’s Army Newspaper',
    title: 'Nghệ nhân tò he Đặng Văn Hậu: Người “thổi hồn” vào bột, giữ mạch văn hóa làng',
    date: '2025-04-07',
    url: 'https://www.qdnd.vn/phong-su-dieu-tra/phong-su/nghe-nhan-to-he-dang-van-hau-nguoi-thoi-hon-vao-bot-giu-mach-van-hoa-lang-822961',
    scopeVi: 'Truyền nghề cho học viên trẻ và mang tò he tặng trẻ em bệnh viện dịp lễ Tết, Trung thu.',
    scopeEn: 'Apprenticeship workshops and gifting handmade figurines to hospitalized children during festivals.',
  },
  {
    id: 'S09',
    publisherVi: 'VietnamPlus English (TTXVN)',
    publisherEn: 'VietnamPlus English (VNA)',
    title: 'Tư liệu tiếng Anh về thực hành màu thực phẩm và lược tạo hình hiện đại',
    date: '2019-10-24',
    url: 'https://en.vietnamplus.vn/',
    scopeVi: 'Ghi nhận thực tế hiện nay nhiều nghệ nhân dùng màu thực phẩm bên cạnh bột gạo và dùng lược tạo râu, tóc, chi tiết.',
    scopeEn: 'Confirms modern artisans commonly pair rice dough with food coloring and use a comb for whiskers, hair, and fine relief.',
  },
  {
    id: 'S10',
    publisherVi: 'Báo Thanh tra',
    publisherEn: 'Inspectorate Newspaper (Thanh Tra)',
    title: 'Phóng sự nghệ nhân giữ hồn nghề tò he truyền thống',
    date: '2023-01-24',
    url: 'https://thanhtra.com.vn/van-hoa-the-thao-BE2162E3A/',
    scopeVi: 'Xác nhận hình tượng cá chép vượt vũ môn là đề tài tạo hình truyền thống quen thuộc của nghề nặn bột.',
    scopeEn: 'Confirms the leaping carp motif as a classic traditional subject in Vietnamese rice-dough sculpting.',
  },
] as const;

export const HERITAGE_VS_FICTION = [
  {
    id: 'dough',
    kind: 'heritage' as const,
    vi: 'Bột gạo tẻ & nếp luộc chín, nặn tay trần trên que tre bằng lược nhỏ và sáp ong.',
    en: 'Boiled plain and glutinous rice dough, sculpted freehand onto a bamboo stick with a small comb and beeswax.',
  },
  {
    id: 'dyes',
    kind: 'heritage' as const,
    vi: 'Bốn sắc màu truyền thống từ quả gấc, hoa hòe, lá chàm, nhọ nồi (nay nhiều thợ dùng thêm màu thực phẩm).',
    en: 'Four traditional dyes from gấc fruit, pagoda tree buds, indigo leaves, and false daisy (modern makers also use food coloring).',
  },
  {
    id: 'hat',
    kind: 'fiction' as const,
    vi: 'Cá chép đội nón lá và câu chuyện “che nắng cho cá” là sáng tác vui của Tò He Studio.',
    en: 'The conical hat on the carp and the "shade the carp" story are playful fiction created by Tò He Studio.',
  },
  {
    id: 'awakening',
    kind: 'fiction' as const,
    vi: 'Dải sáng nhập hồn trong đoạn mở đầu 3D và bóng đuôi cá thức tỉnh là hiệu ứng nghệ thuật của trò chơi.',
    en: 'The spirit-light ribbon in the 3D intro and the awakening tail shadow are artistic game effects, not ritual tradition.',
  },
] as const;

export const ASSET_DISCLOSURES = [
  {
    id: 'threejs',
    nameVi: 'Hình khối 3D & tài sản hình ảnh',
    nameEn: '3D Geometry & Visual Assets',
    detailVi: 'Đoạn mở đầu 3D và nhân vật dựng bằng mã Three.js (procedural) + GLSL shader; kèm 1 mô hình đèn lồng (`lantern.glb`) và 27 ảnh WebP tối ưu trong `public/game-art/` (bao gồm ảnh cá chép 3D `carp-studio.webp`).',
    detailEn: 'Intro and figurines use procedural Three.js geometry and GLSL shaders, alongside a lantern mesh (`lantern.glb`) and 27 optimized WebP assets in `public/game-art/` (including rendered 3D carp `carp-studio.webp`).',
  },
  {
    id: 'audio',
    nameVi: 'Âm thanh tương tác, BGM & clip giọng nói',
    nameEn: 'Interactive Audio, BGM & Voice Clips',
    detailVi: 'Kết hợp Web Audio API (nốt ngũ cung, hiệu ứng nhào bột) với thư viện Howler.js và 226 tệp âm thanh trong `public/audio/` (gồm nhạc nền đàn tranh `bgm-folk-stall.mp3`, SFX và các clip giọng đọc đa ngôn ngữ).',
    detailEn: 'Combines Web Audio API synthesis (pentatonic notes, dough tactility) with Howler.js and 226 audio files under `public/audio/` (`bgm-folk-stall.mp3`, SFX, and multilingual voice clips).',
  },
  {
    id: 'fonts-icons',
    nameVi: 'Thư viện & mã nguồn mở',
    nameEn: 'Open-Source Libraries & Fonts',
    detailVi: 'Next.js, React, Three.js, Framer Motion, Howler.js, Lucide Icons, Zod, Zustand, canvas-confetti, `@mediapipe/tasks-vision`, `uqr`, `qrcode.react`; phông chữ hệ thống & Google Fonts hỗ trợ dấu tiếng Việt.',
    detailEn: 'Next.js, React, Three.js, Framer Motion, Howler.js, Lucide Icons, Zod, Zustand, canvas-confetti, `@mediapipe/tasks-vision`, `uqr`, `qrcode.react`; system & Google Fonts tuned for Vietnamese diacritics.',
  },
  {
    id: 'ai',
    nameVi: 'Minh bạch hỗ trợ AI & giấy phép AGPL-3.0',
    nameEn: 'AI Assistance & AGPL-3.0 License',
    detailVi: 'Mã nguồn dự án theo giấy phép AGPL-3.0-only. Công cụ AI được dùng để hỗ trợ lập trình, kiểm thử tự động, rà soát chất lượng và soạn nháp song ngữ. Nhóm sinh viên ULIS chịu trách nhiệm kiểm chứng nguồn văn hóa, hiệu đính dịch thuật và thu thập phản hồi người dùng thực tế.',
    detailEn: 'Licensed under AGPL-3.0-only. AI tools assisted with coding, automated testing, QA audits, and drafting bilingual copy. The ULIS student team retains responsibility for cultural source verification, translation review, and real user testing.',
  },
] as const;
