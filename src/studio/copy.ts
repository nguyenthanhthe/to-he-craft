export const STUDIO_LANGS = ['vi', 'en'] as const;
export type StudioLang = (typeof STUDIO_LANGS)[number];

export interface StudioRecipeParts {
  first: string;
  second: string;
  blend: string;
  base: string;
  acc: string;
}

export type StudioLightKey = 'morning' | 'golden' | 'lantern';

export interface StudioCopy {
  title: string;
  studioBadge: string;
  tagline: string;
  languageLabel: string;
  challenge: string;
  challengeDesc: string;
  free: string;
  freeDesc: string;
  plaza: string;
  plazaDesc: (todayCount: number | null) => string;
  skipFilm: string;
  loadingWorkshop: string;
  backToModes: string;
  timerLabel: string;
  briefingTitle: string;
  briefingInstructions: (parts: StudioRecipeParts) => string;
  briefingDuration: (seconds: number) => string;
  ready: string;
  deliveredTitle: string;
  expiredTitle: string;
  stars: (count: number) => string;
  perfectMatch: string;
  partialMatch: (recipe: string, blend: string) => string;
  tryAgain: string;
  challengeBenchTitle: string;
  freeBenchTitle: string;
  pigmentLabel: (index: number) => string;
  pickPigments: (threshold: number) => string;
  shapeDough: string;
  shapeLabel: string;
  faceLabel: string;
  traceHint: string;
  strokeButton: (step: number) => string;
  accessoryLabel: string;
  lightLabel: string;
  lights: Record<StudioLightKey, string>;
  plumpnessLabel: string;
  carve: string;
  rotate: string;
  glaze: string;
  carveHint: (used: number, max: number) => string;
  rotateHint: string;
  undoCarve: string;
  handOver: string;
  greetingPrompt: string;
  greetingRetry: string;
  webglUnavailableTitle: string;
  webglUnavailableBody: string;
  webglLostTitle: string;
  webglLostBody: string;
  webglRetry: string;
}

export const STUDIO_COPY: Record<StudioLang, StudioCopy> = {
  vi: {
    title: 'Tò He',
    studioBadge: 'Studio',
    tagline: 'Nặn Tò He bột gạo Việt Nam',
    languageLabel: 'Ngôn ngữ',
    challenge: 'Thử thách',
    challengeDesc: 'Hoàn thành một đơn hàng trong 60 giây.',
    free: 'Tự do',
    freeDesc: 'Sáng tạo theo nhịp của riêng bạn.',
    plaza: 'Quảng trường Toàn cầu',
    plazaDesc: (todayCount) =>
      todayCount !== null && todayCount > 0
        ? `${todayCount} lượt Thử thách Ngày hôm nay · Tác phẩm & Bảng xếp hạng 60s.`
        : 'Xem Tò He cộng đồng, đếm Thử thách Ngày & bảng xếp hạng 60s.',
    skipFilm: 'Bỏ qua đoạn mở đầu',
    loadingWorkshop: 'Đang mở xưởng…',
    backToModes: 'Chế độ',
    timerLabel: 'Thời gian còn lại',
    briefingTitle: 'Món quà cho một người bạn',
    briefingInstructions: (p) =>
      `Nhào ${p.first} và ${p.second} thành ${p.blend}. Nặn ${p.base}, thêm ${p.acc} và chọn lời chào thân thiện.`,
    briefingDuration: (seconds) => `Bạn sẽ có ${seconds} giây kể từ khi bấm Sẵn sàng.`,
    ready: 'Sẵn sàng',
    deliveredTitle: 'Đã giao đơn hàng',
    expiredTitle: 'Hết giờ',
    stars: (count) => `${count} / 3 sao`,
    perfectMatch: 'Khớp hoàn hảo!',
    partialMatch: (recipe, blend) => `Đơn hàng là ${recipe} với màu ${blend}.`,
    tryAgain: 'Thử lại',
    challengeBenchTitle: 'Thử thách',
    freeBenchTitle: 'Tự do',
    pigmentLabel: (index) => `Màu ${index}`,
    pickPigments: (threshold) =>
      `Chọn hai màu. Xoa đất hoặc bấm Nhào nhanh để đạt ${threshold}%.`,
    shapeDough: 'Nặn hình',
    shapeLabel: 'Hình dáng',
    faceLabel: 'Khuôn mặt',
    traceHint: 'Đồ theo hai nét hướng dẫn trên đất hoặc chạm để nặn từng nét.',
    strokeButton: (step) => `Nét ${step} / 2`,
    accessoryLabel: 'Phụ kiện',
    lightLabel: 'Ánh sáng',
    lights: {
      morning: 'Buổi sáng',
      golden: 'Giờ vàng',
      lantern: 'Đêm đèn lồng',
    },
    plumpnessLabel: 'Độ tròn',
    carve: 'Chạm khắc',
    rotate: 'Xoay',
    glaze: 'Phủ men',
    carveHint: (used, max) => `Kéo để chạm khắc · ${used}/${max}`,
    rotateHint: 'Kéo hình để xoay.',
    undoCarve: 'Hoàn tác nét khắc',
    handOver: 'Trao tặng',
    greetingPrompt: 'Bạn sẽ nói gì với người bạn?',
    greetingRetry: 'Hãy thử lời chào ấm áp hơn cho một người bạn.',
    webglUnavailableTitle: 'Không thể mở xưởng 3D',
    webglUnavailableBody:
      'Studio cần WebGL/Three.js thật để nặn Tò He. Hãy bật tăng tốc phần cứng hoặc dùng trình duyệt hỗ trợ WebGL rồi thử lại.',
    webglLostTitle: 'Mất kết nối đồ họa 3D',
    webglLostBody:
      'Xưởng 3D tạm dừng khi trình duyệt thu hồi ngữ cảnh WebGL. Đồng hồ đã dừng; xưởng sẽ tự tiếp tục khi khôi phục hoặc bạn có thể thử lại ngay.',
    webglRetry: 'Thử lại 3D',
  },
  en: {
    title: 'Tò He',
    studioBadge: 'Studio',
    tagline: 'Vietnamese rice dough craft',
    languageLabel: 'Language',
    challenge: 'Challenge',
    challengeDesc: 'Fill an order in 60 seconds.',
    free: 'Free',
    freeDesc: 'Create at your own pace.',
    plaza: 'Global Plaza',
    plazaDesc: (todayCount) =>
      todayCount !== null && todayCount > 0
        ? `${todayCount} Daily Crafts today · Community gallery & 60s Rush ranks.`
        : 'Browse community figurines, Daily Craft count & 60s Rush ranks.',
    skipFilm: 'Skip opening',
    loadingWorkshop: 'Opening the workshop…',
    backToModes: 'Modes',
    timerLabel: 'Time left',
    briefingTitle: 'A gift for a friend',
    briefingInstructions: (p) =>
      `Knead ${p.first} and ${p.second} into ${p.blend}. Shape the ${p.base}, add the ${p.acc} and choose a friendly greeting.`,
    briefingDuration: (seconds) => `You’ll have ${seconds} seconds once you’re ready.`,
    ready: 'Ready',
    deliveredTitle: 'Order delivered',
    expiredTitle: 'Time’s up',
    stars: (count) => `${count} / 3 stars`,
    perfectMatch: 'A perfect match!',
    partialMatch: (recipe, blend) => `The order was ${recipe} in ${blend}.`,
    tryAgain: 'Try again',
    challengeBenchTitle: 'Challenge',
    freeBenchTitle: 'Free',
    pigmentLabel: (index) => `Pigment ${index}`,
    pickPigments: (threshold) =>
      `Pick two pigments. Rub the dough or tap Quick Knead to reach ${threshold}%.`,
    shapeDough: 'Shape the dough',
    shapeLabel: 'Shape',
    faceLabel: 'Face',
    traceHint: 'Trace the two guides on the clay or tap to shape each stroke.',
    strokeButton: (step) => `Shape stroke ${step} of 2`,
    accessoryLabel: 'Accessory',
    lightLabel: 'Light',
    lights: {
      morning: 'Morning',
      golden: 'Golden hour',
      lantern: 'Lantern night',
    },
    plumpnessLabel: 'Plumpness',
    carve: 'Carve',
    rotate: 'Rotate',
    glaze: 'Glaze',
    carveHint: (used, max) => `Drag to carve · ${used}/${max}`,
    rotateHint: 'Drag the figurine to turn it.',
    undoCarve: 'Undo carve',
    handOver: 'Hand over',
    greetingPrompt: 'What will you say to your friend?',
    greetingRetry: 'Try a warmer greeting for a friend.',
    webglUnavailableTitle: '3D workshop unavailable',
    webglUnavailableBody:
      'Studio needs real WebGL/Three.js to shape Tò He. Enable hardware acceleration or use a WebGL-capable browser, then try again.',
    webglLostTitle: '3D graphics interrupted',
    webglLostBody:
      'The 3D workshop paused while the browser reclaimed its WebGL context. The clock is paused; it resumes automatically when restored, or retry now.',
    webglRetry: 'Retry 3D',
  },
};
