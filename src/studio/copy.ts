import type { FolkBaseId, PolitenessTier } from '@/atelier/engine/figurineDna';
import type { ClayPartChannel } from '@/game/engine/tohe3d/clayMaterials';
import { EXTENDED_STUDIO_COPY } from './copyLocales';

export const STUDIO_LANGS = [
  'vi',
  'en',
  'ja',
  'ko',
  'zh',
  'zh-TW',
  'fr',
  'ru',
  'de',
  'ar',
  'es',
  'th',
  'id',
  'pt',
] as const;
export type StudioLang = (typeof STUDIO_LANGS)[number];

export interface StudioLangMeta {
  code: StudioLang;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const STUDIO_LANG_META: Record<StudioLang, StudioLangMeta> = {
  vi: { code: 'vi', nativeLabel: 'Tiếng Việt', dir: 'ltr' },
  en: { code: 'en', nativeLabel: 'English', dir: 'ltr' },
  ja: { code: 'ja', nativeLabel: '日本語', dir: 'ltr' },
  ko: { code: 'ko', nativeLabel: '한국어', dir: 'ltr' },
  zh: { code: 'zh', nativeLabel: '简体中文', dir: 'ltr' },
  'zh-TW': { code: 'zh-TW', nativeLabel: '繁體中文', dir: 'ltr' },
  fr: { code: 'fr', nativeLabel: 'Français', dir: 'ltr' },
  ru: { code: 'ru', nativeLabel: 'Русский', dir: 'ltr' },
  de: { code: 'de', nativeLabel: 'Deutsch', dir: 'ltr' },
  ar: { code: 'ar', nativeLabel: 'العربية', dir: 'rtl' },
  es: { code: 'es', nativeLabel: 'Español', dir: 'ltr' },
  th: { code: 'th', nativeLabel: 'ไทย', dir: 'ltr' },
  id: { code: 'id', nativeLabel: 'Bahasa Indonesia', dir: 'ltr' },
  pt: { code: 'pt', nativeLabel: 'Português', dir: 'ltr' },
};

export function isStudioLang(value: string): value is StudioLang {
  return (STUDIO_LANGS as readonly string[]).includes(value);
}

export function getStudioLangDir(lang: StudioLang): 'ltr' | 'rtl' {
  return STUDIO_LANG_META[lang].dir;
}

export interface StudioGreetingCard {
  tier: PolitenessTier;
  label: string;
}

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
  replayFilm: string;
  skipFilm: string;
  soundOn: string;
  soundOff: string;
  soundOnShort: string;
  soundOffShort: string;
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
  greetingCards: readonly [StudioGreetingCard, StudioGreetingCard, StudioGreetingCard];
  bench: {
    doughReadyHint: string;
    kneadSwirlCta: string;
    quickKneadBtn: string;
    dyePrompt: string;
    sculptPickMascotFirst: string;
    sculptStepProgress: (done: number, total: number) => string;
    sculptGestureHints: Record<FolkBaseId, string>;
    dropAccHere: string;
    flickUpHint: string;
  };
  webglUnavailableTitle: string;
  webglUnavailableBody: string;
  webglLostTitle: string;
  webglLostBody: string;
  webglRetry: string;
  paint: string;
  paintHint: string;
  paintMarbled: string;
  paintSolid: string;
  paintPartsTitle: string;
  paintPartChannels: Record<ClayPartChannel, string>;
  paintReset: string;
  saveKeepsake: string;
  keepsakeSaved: string;
  keepsakesTitle: string;
  deleteKeepsake: string;
  toggleToolsShow: string;
  toggleToolsHide: string;
  coinsLabel: string;
  streakLabel: (count: number) => string;
  shopButton: string;
  shopTitle: string;
  shopSubtitle: string;
  shopClose: string;
  shopTabs: {
    base: string;
    accessory: string;
    finish: string;
  };
  shopUnlock: (price: number) => string;
  shopEquip: string;
  shopEquipped: string;
  shopNotEnoughCoins: string;
  nextOrder: string;
  dailyMysteryBadge: string;
  dailyMysteryStart: string;
  dailyMysteryDone: string;
  orderNumber: (index: number, total: number) => string;
  rewardEarned: (coins: number) => string;
  rewardStreakBonus: (bonus: number) => string;
  rewardDailyBonus: (bonus: number) => string;
  keepsakeRewardToast: (coins: number) => string;
  lockedSuffix: (price: number) => string;
  reopenKeepsake: string;
  shareKeepsake: string;
  shareLinkCopied: string;
  shareLinkFailed: string;
  keepsakeStorageQuotaError: string;
  keepsakeStorageUnavailableError: string;
  keepsakeReopenedToast: string;
  modesKeepsakesTitle: string;
  sharedViewerBadge: string;
  sharedViewerTitle: string;
  sharedViewerHint: string;
  craftYourOwn: string;
  remixInStudio: string;
}

export const STUDIO_COPY: Record<StudioLang, StudioCopy> = {
  vi: {
    title: 'Tò He',
    studioBadge: 'Studio',
    tagline: 'Từ bột gạo, nặn nên tuổi thơ',
    languageLabel: 'Ngôn ngữ',
    challenge: 'Thử thách',
    challengeDesc: 'Hoàn thành một đơn hàng trong 60 giây.',
    free: 'Tự do',
    freeDesc: 'Chọn màu, vê bột, nặn theo ý\u00A0thích.',
    replayFilm: 'Xem lại phim',
    skipFilm: 'Bỏ qua đoạn mở đầu',
    soundOn: 'Tắt nhạc nền và âm thanh',
    soundOff: 'Bật nhạc nền và âm thanh',
    soundOnShort: 'Nhạc',
    soundOffShort: 'Tắt tiếng',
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
      `Chọn hai màu. Xoa bột hoặc bấm Nhào nhanh để đạt ${threshold}%.`,
    shapeDough: 'Nặn hình',
    shapeLabel: 'Hình dáng',
    faceLabel: 'Khuôn mặt',
    traceHint: 'Đồ theo hai nét hướng dẫn trên bột hoặc chạm để nặn từng nét.',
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
    greetingCards: [
      { tier: 'blunt', label: 'Cầm lấy đi!' },
      { tier: 'friendly', label: 'Của bạn đây! Chúc bạn thật nhiều may mắn nhé!' },
      { tier: 'respectful', label: 'Cháu kính biếu que Tò He thủ công ạ!' },
    ],
    bench: {
      doughReadyHint: 'Bột mịn rồi!',
      kneadSwirlCta: 'Xoay nhào bột',
      quickKneadBtn: 'Nhào nhanh',
      dyePrompt: 'Chạm 2 viên bột thảo mộc để pha màu:',
      sculptPickMascotFirst: 'Chọn một linh vật bên dưới trước khi bắt đầu nặn nhé!',
      sculptStepProgress: (done, total) => `Nét ${done}/${total}`,
      sculptGestureHints: {
        carp: 'Vuốt đuôi chẻ cong mềm, rồi uốn cong vây lưng cá chép',
        lotus: 'Tách nhẹ cánh sen trái, rồi mở rộng cánh sen phải',
        dragon: 'Vẽ đường cổ chữ S uyển chuyển, rồi dựng mào rồng',
        cat: 'Véo nhọn tai trái, rồi nặn tiếp tai phải chú mèo',
        dragonfly: 'Kéo rộng cánh trái mảnh mai, rồi cân xứng cánh phải',
        rabbit: 'Vuốt cao đôi tai dài mềm mại của chú Thỏ Ngọc',
        phoenix: 'Quét dài đuôi phượng rực rỡ, rồi dựng mào vương miện',
        buffalo: 'Uốn cong sừng trái ra ngoài, rồi vuốt cân sừng phải',
        teu: 'Vê tròn đôi má hóm hỉnh, rồi dựng chỏm tóc Chú Tễu',
        monkey: 'Nặn vòng kim cô vàng óng, rồi uốn gậy như ý mây bay',
      },
      dropAccHere: 'Thả vào đây để gắn!',
      flickUpHint: 'Vuốt lên để cắm vào Mẹt!',
    },
    webglUnavailableTitle: 'Không thể mở xưởng 3D',
    webglUnavailableBody:
      'Studio cần WebGL/Three.js thật để nặn Tò He. Hãy bật tăng tốc phần cứng hoặc dùng trình duyệt hỗ trợ WebGL rồi thử lại.',
    webglLostTitle: 'Mất kết nối đồ họa 3D',
    webglLostBody:
      'Xưởng 3D tạm dừng khi trình duyệt thu hồi ngữ cảnh WebGL. Đồng hồ đã dừng; xưởng sẽ tự tiếp tục khi khôi phục hoặc bạn có thể thử lại ngay.',
    webglRetry: 'Thử lại 3D',
    paint: 'Tô 3D',
    paintHint: 'Chạm trực tiếp lên từng phần đất 3D để tô màu · Kéo để xoay.',
    paintMarbled: 'Giữ vân bột',
    paintSolid: 'Phủ đặc',
    paintPartsTitle: 'Tô từng phần đất nặn',
    paintPartChannels: {
      primary: 'Thân chính',
      accent: 'Chi tiết',
      cream: 'Bột kem',
      blush: 'Má hồng',
      crimson: 'Sắc đỏ',
      jade: 'Sắc ngọc',
      navy: 'Chàm lam',
      charcoal: 'Than mực',
    },
    paintReset: 'Mặc định',
    saveKeepsake: 'Lưu kỷ niệm 3D',
    keepsakeSaved: 'Đã lưu vào kệ!',
    keepsakesTitle: 'Kệ kỷ niệm của bạn',
    deleteKeepsake: 'Xóa kỷ niệm',
    toggleToolsShow: 'Mở bảng công cụ',
    toggleToolsHide: 'Thu gọn công cụ',
    coinsLabel: 'Xu xưởng',
    streakLabel: (count) => `Chuỗi ${count}`,
    shopButton: 'Cửa hàng',
    shopTitle: 'Cửa hàng Tò He',
    shopSubtitle: 'Dùng xu thưởng để mở khóa linh vật thế giới, mũ nón văn hóa và lớp men đặc biệt.',
    shopClose: 'Đóng cửa hàng',
    shopTabs: {
      base: 'Linh vật thế giới',
      accessory: 'Mũ nón văn hóa',
      finish: 'Men đặc biệt',
    },
    shopUnlock: (price) => `Mở khóa · ${price} xu`,
    shopEquip: 'Trang bị',
    shopEquipped: 'Đang dùng',
    shopNotEnoughCoins: 'Chưa đủ xu',
    nextOrder: 'Đơn tiếp theo',
    dailyMysteryBadge: 'Đơn bí ẩn hôm nay (+35 xu)',
    dailyMysteryStart: 'Thử đơn bí ẩn hôm nay (+35 xu)',
    dailyMysteryDone: 'Đã nhận thưởng đơn bí ẩn hôm nay',
    orderNumber: (index, total) => `Đơn #${index} / ${total}`,
    rewardEarned: (coins) => `+${coins} xu`,
    rewardStreakBonus: (bonus) => `Thưởng chuỗi +${bonus} xu`,
    rewardDailyBonus: (bonus) => `Thưởng đơn bí ẩn +${bonus} xu`,
    keepsakeRewardToast: (coins) => `Đã lưu kệ! +${coins} xu`,
    lockedSuffix: (price) => `🔒 ${price} xu`,
    reopenKeepsake: 'Mở lại 3D',
    shareKeepsake: 'Sao chép liên kết 3D',
    shareLinkCopied: 'Đã sao chép liên kết 3D!',
    shareLinkFailed: 'Không thể sao chép tự động — hãy thử lại.',
    keepsakeStorageQuotaError: 'Bộ nhớ trình duyệt đã đầy — hãy xóa bớt kỷ niệm cũ rồi lưu lại.',
    keepsakeStorageUnavailableError: 'Trình duyệt đang chặn bộ nhớ cục bộ — kỷ niệm chỉ giữ trong phiên này.',
    keepsakeReopenedToast: 'Đã mở lại tượng trên bàn xoay 3D!',
    modesKeepsakesTitle: 'Kệ kỷ niệm đã lưu',
    sharedViewerBadge: 'Quà tặng Tò He 3D',
    sharedViewerTitle: 'Tượng Tò He được chia sẻ',
    sharedViewerHint: 'Kéo để xoay và ngắm tượng 3D ở mọi góc độ.',
    craftYourOwn: 'Tự nặn Tò He của bạn',
    remixInStudio: 'Chỉnh sửa trên bàn xoay',
  },
  en: {
    title: 'Tò He',
    studioBadge: 'Studio',
    tagline: 'Vietnamese rice-dough craft, shaped by hand',
    languageLabel: 'Language',
    challenge: 'Challenge',
    challengeDesc: 'Fill an order in 60 seconds.',
    free: 'Free',
    freeDesc: 'Create at your own pace.',
    replayFilm: 'Replay intro',
    skipFilm: 'Skip opening',
    soundOn: 'Mute music and sound effects',
    soundOff: 'Enable music and sound effects',
    soundOnShort: 'Sound',
    soundOffShort: 'Muted',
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
      `Pick two plant dyes. Knead the dough or tap Quick Knead to reach ${threshold}%.`,
    shapeDough: 'Shape the dough',
    shapeLabel: 'Shape',
    faceLabel: 'Face',
    traceHint: 'Trace the two guides on the rice dough or tap to shape each stroke.',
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
    greetingCards: [
      { tier: 'blunt', label: 'Take it. Next!' },
      { tier: 'friendly', label: 'Here you go! Enjoy your lucky Tò He!' },
      { tier: 'respectful', label: 'Please accept this handmade Tò He with my warm respects.' },
    ],
    bench: {
      doughReadyHint: 'Silky dough ready!',
      kneadSwirlCta: 'Swirl to Knead',
      quickKneadBtn: 'Quick Knead',
      dyePrompt: 'Tap 2 natural dyes to blend:',
      sculptPickMascotFirst: 'Pick a mascot silhouette first to begin sculpting!',
      sculptStepProgress: (done, total) => `Stroke ${done}/${total}`,
      sculptGestureHints: {
        carp: 'Pull the forked tail out, then arch the dorsal fin',
        lotus: 'Spread the left petal, then sweep the right petal open',
        dragon: 'Trace the S-curved neck, then lift the dragon crest',
        cat: 'Pinch up the left ear, then shape the right pointed ear',
        dragonfly: 'Stretch the left wing wide, then balance the right wing',
        rabbit: 'Pull both long moon-rabbit ears gracefully upward',
        phoenix: 'Sweep the flowing tail plumes, then lift the royal crest',
        buffalo: 'Curve the left horn outward, then sweep the right horn',
        teu: 'Round out the jolly cheeks, then raise the playful topknot',
        monkey: 'Shape the golden headband, then swirl the cloud staff',
      },
      dropAccHere: 'Drop here to snap!',
      flickUpHint: 'Flick up to plant on tray!',
    },
    webglUnavailableTitle: '3D workshop unavailable',
    webglUnavailableBody:
      'Studio needs real WebGL/Three.js to shape Tò He. Enable hardware acceleration or use a WebGL-capable browser, then try again.',
    webglLostTitle: '3D graphics interrupted',
    webglLostBody:
      'The 3D workshop paused while the browser reclaimed its WebGL context. The clock is paused; it resumes automatically when restored, or retry now.',
    webglRetry: 'Retry 3D',
    paint: 'Paint 3D',
    paintHint: 'Tap any 3D dough part to tint it · Drag to rotate.',
    paintMarbled: 'Marbled',
    paintSolid: 'Solid coat',
    paintPartsTitle: 'Color dough parts',
    paintPartChannels: {
      primary: 'Main body',
      accent: 'Trim',
      cream: 'Cream',
      blush: 'Blush',
      crimson: 'Crimson',
      jade: 'Jade',
      navy: 'Indigo',
      charcoal: 'Charcoal',
    },
    paintReset: 'Reset',
    saveKeepsake: 'Save 3D keepsake',
    keepsakeSaved: 'Saved to shelf!',
    keepsakesTitle: 'Your keepsake shelf',
    deleteKeepsake: 'Remove keepsake',
    toggleToolsShow: 'Show tools',
    toggleToolsHide: 'Hide tools',
    coinsLabel: 'Studio coins',
    streakLabel: (count) => `Streak ${count}`,
    shopButton: 'Shop',
    shopTitle: 'Tò He Studio Shop',
    shopSubtitle: 'Spend earned coins to unlock world figurines, cultural headwear, and special studio finishes.',
    shopClose: 'Close shop',
    shopTabs: {
      base: 'World Figurines',
      accessory: 'Cultural Headwear',
      finish: 'Special Finishes',
    },
    shopUnlock: (price) => `Unlock · ${price} coins`,
    shopEquip: 'Equip',
    shopEquipped: 'Equipped',
    shopNotEnoughCoins: 'Not enough coins',
    nextOrder: 'Next order',
    dailyMysteryBadge: 'Daily Mystery (+35 coins)',
    dailyMysteryStart: 'Try Daily Mystery (+35 coins)',
    dailyMysteryDone: 'Daily Mystery bonus claimed today',
    orderNumber: (index, total) => `Order #${index} / ${total}`,
    rewardEarned: (coins) => `+${coins} coins`,
    rewardStreakBonus: (bonus) => `Streak bonus +${bonus} coins`,
    rewardDailyBonus: (bonus) => `Daily Mystery +${bonus} coins`,
    keepsakeRewardToast: (coins) => `Saved to shelf! +${coins} coins`,
    lockedSuffix: (price) => `🔒 ${price}`,
    reopenKeepsake: 'Reopen in 3D',
    shareKeepsake: 'Copy 3D link',
    shareLinkCopied: '3D link copied!',
    shareLinkFailed: 'Could not copy automatically — please try again.',
    keepsakeStorageQuotaError: 'Browser storage is full — remove an older keepsake and try again.',
    keepsakeStorageUnavailableError: 'Local storage is unavailable — kept for this session only.',
    keepsakeReopenedToast: 'Reopened on the 3D bench!',
    modesKeepsakesTitle: 'Saved keepsakes',
    sharedViewerBadge: 'Shared 3D Tò He',
    sharedViewerTitle: 'A Handmade Tò He Gift',
    sharedViewerHint: 'Drag to orbit and inspect this 3D rice-dough figurine from every angle.',
    craftYourOwn: 'Craft your own Tò He',
    remixInStudio: 'Remix on 3D bench',
  },
  ...EXTENDED_STUDIO_COPY,
};
