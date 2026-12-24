import type { StudioLang } from './copy';
import type { StudioFestivalId } from './culturalCodex';
import { AR_UI, DE_UI, RU_UI, ZH_TW_UI } from './studioI18nExtendedA';
import { ES_UI, ID_UI, PT_UI, TH_UI } from './studioI18nExtendedB';

/**
 * All 14 languages exposed in the UI switcher (ULIS core + Traditional/Simplified Chinese,
 * Russian, German, Arabic RTL, Spanish, Thai, Indonesian, Portuguese).
 * 8 locales have matching pre-baked MP3 voice packs under `public/audio/voice/{vi,en,jp,kr,cn,fr,ru}/`
 * (`zh-TW` shares Mandarin `cn/`); the other 6 fall back cleanly to Web Speech TTS.
 */
export const VISIBLE_STUDIO_LANGS = [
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
export type UiLang = (typeof VISIBLE_STUDIO_LANGS)[number];

export const VOICE_DIR_MAP: Partial<Record<UiLang, string>> = {
  vi: 'vi',
  en: 'en',
  ja: 'jp',
  ko: 'kr',
  zh: 'cn',
  'zh-TW': 'cn',
  fr: 'fr',
  ru: 'ru',
};

export const TTS_LOCALE_MAP: Record<UiLang, string> = {
  vi: 'vi-VN',
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
  'zh-TW': 'zh-TW',
  fr: 'fr-FR',
  ru: 'ru-RU',
  de: 'de-DE',
  ar: 'ar-SA',
  es: 'es-ES',
  th: 'th-TH',
  id: 'id-ID',
  pt: 'pt-BR',
};

export function resolveUiLang(lang: StudioLang | string): UiLang {
  if ((VISIBLE_STUDIO_LANGS as readonly string[]).includes(lang)) {
    return lang as UiLang;
  }
  return 'en';
}

export function isVisibleStudioLang(lang: string): lang is UiLang {
  return (VISIBLE_STUDIO_LANGS as readonly string[]).includes(lang);
}

export interface StudioUiBundle {
  topBar: {
    present: string;
    sources: string;
    sourcesAria: string;
    settings: string;
    heritage: string;
    replayIntro: string;
  };
  booth: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaChallenge: string;
    ctaChallengeDesc: string;
    ctaFree: string;
    ctaOrders: string;
    collectionEmpty: string;
    close: string;
    labels: {
      book: string;
      shelf: string;
      radioOn: string;
      radioOff: string;
      globe: string;
      orders: string;
      tray: string;
      chest: string;
    };
    hints: {
      tray: string;
      book: string;
      shelf: string;
      chest: string;
      orders: string;
      globe: string;
      radio: string;
    };
  };
  carp: {
    headerTitle: string;
    back: string;
    fairMode: string;
    stepOf: (cur: number, total: number) => string;
    titles: [string, string, string, string, string];
    prompts: [string, string, string, string, string];
    pickColor: string;
    dyes: { gac: string; hoe: string; cham: string; nhonoi: string };
    doughRecipe: string;
    progressLabel: string;
    undo: string;
    reset: string;
    next: string;
    finish: string;
    toolsLabel: string;
    kneadHint: string;
    kneadReady: string;
    sculptHint: string;
    sculptMissed: string;
    hatAdded: string;
    storyQuote: string;
    fictionCue: string;
    saved: string;
    saveError: string;
    craftNotes: [string, string, string, string, string];
    feedbackLink: string;
    sourcesLink: string;
    keepsakeLabel: string;
    emptyRecipient: string;
    giftCardTitle: string;
    retake: string;
    download: string;
    openImage: string;
    recipientLabel: string;
    recipientPlaceholder: string;
    wishLabel: string;
    wishes: [string, string, string, string];
    formatRecipient: (name: string) => string;
    privacyNote: string;
    cardError: string;
    altPreview: string;
    downloadFilename: string;
  };
  fair: {
    returnVillage: string;
    eyebrow: string;
    title: string;
    body: string;
    start: string;
    invite: string;
    qrTitle: string;
    qrLocalNote: string;
    myCarp: string;
    collectionTitle: string;
    carpItem: string;
    scales: string;
    close: string;
  };
  transparency: {
    eyebrow: string;
    title: string;
    closeAria: string;
    tabs: [string, string, string, string];
    heritageHeading: string;
    heritageBadge: string;
    fictionBadge: string;
    sourcesHeading: string;
    glossaryHeading: string;
    assetsHeading: string;
    licenseHeading: string;
    localPrivacyNote: string;
  };
  feedback: {
    eyebrow: string;
    title: string;
    closeAria: string;
    roleLegend: string;
    roles: { international: string; ulis: string; visitor: string };
    q1: string;
    q1Placeholder: string;
    q2: string;
    q2Placeholder: string;
    recallLabel: string;
    savedMsg: string;
    emptyMsg: string;
    errorMsg: string;
    saveBtn: string;
    exportBtn: (count: number) => string;
    privacyNote: string;
  };
  workshop: {
    elderBriefing: string;
    peerBriefing: string;
    elderServePrompt: string;
    peerServePrompt: string;
    elderRetryHint: string;
    peerRetryHint: string;
    hearInVi: string;
    hearName: string;
    ordersOnlyNotice: string;
    paintHint: string;
    kneadAction: string;
    marblingLabel: string;
    swirlLabel: string;
    saveKeepsakeCoinOnce: string;
    saveKeepsakeDuplicate: string;
    saveKeepsakeError: string;
    orderComplete: string;
    secondsSuffix: string;
  };
  wardrobe: {
    heading: string;
    tabs: {
      shapes: string;
      faces: string;
      dyes: string;
      accessories: string;
      lighting: string;
      finishes: string;
    };
    filters: {
      all: string;
      vietnam: string;
      world: string;
      unlocked: string;
    };
    selected: string;
    lockedCoins: (coins: number) => string;
    noneOption: string;
    lights: { morning: string; golden: string; lantern: string };
    finishDefault: string;
    dyeHint: string;
  };
  settings: {
    title: string;
    closeAria: string;
    volumeHeading: string;
    bgmVolume: string;
    sfxVolume: string;
    voiceVolume: string;
    graphics: string;
    graphicsAuto: string;
    graphicsHigh: string;
    graphicsLow: string;
    reducedMotion: string;
    resetOnboarding: string;
    savedNote: string;
  };
  onboarding: {
    skip: string;
    next: string;
    done: string;
    steps: [
      { title: string; body: string },
      { title: string; body: string },
      { title: string; body: string },
    ];
  };
  loader: {
    label: string;
    sublabel: string;
  };
  errorBoundary: {
    title: string;
    body: string;
    reload: string;
    reset: string;
  };
  festivals: Record<StudioFestivalId, string>;
}

const VI: StudioUiBundle = {
  topBar: {
    present: 'Trình chiếu',
    sources: 'Minh bạch',
    sourcesAria: 'Nguồn tư liệu & Minh bạch',
    settings: 'Cài đặt',
    heritage: 'Di sản',
    replayIntro: 'Xem lại phim',
  },
  booth: {
    eyebrow: 'Nghề nặn bột dân gian Việt Nam',
    title: 'Gánh Tò He',
    subtitle: 'Chạm vào món đồ 3D trên quầy để khám phá hội làng',
    ctaChallenge: 'Thử thách Cá chép',
    ctaChallengeDesc: 'Nặn cá chép nón lá · 60–90\u00A0giây',
    ctaFree: 'Nặn tự do',
    ctaOrders: 'Đơn hàng tính giờ',
    collectionEmpty: 'Hãy nặn và lưu món tò he đầu tiên để đặt lên giá trưng bày.',
    close: 'Đóng',
    labels: {
      book: 'Sách di sản',
      shelf: 'Giá trưng bày',
      radioOn: 'Tắt tiếng',
      radioOff: 'Bật âm',
      globe: 'Ngôn ngữ',
      orders: 'Sổ đơn',
      tray: 'Mẹt bột',
      chest: 'Hòm đồ',
    },
    hints: {
      tray: 'Vê bột, vuốt đuôi rồi đội nón cho chú cá chép',
      book: 'Lật sách khám phá câu chuyện phía sau con giống',
      shelf: 'Ngắm lại và nặn tiếp các món quà đã lưu',
      chest: 'Mở tủ mẫu, phụ kiện và sắc men lễ hội',
      orders: 'Nhận đơn hàng từ khách đi hội (ông bà & bạn bè)',
      globe: 'Chuyển đổi 14 ngôn ngữ (gồm Giản/Phồn thể, Ả Rập RTL)',
      radio: 'Bật, tắt nhạc đàn tranh và âm thanh hội làng',
    },
  },
  carp: {
    headerTitle: 'Cá chép đội nón lá',
    back: 'Về gánh hàng',
    fairMode: 'Chế độ hội trường',
    stepOf: (c, t) => `Bước ${c} / ${t}`,
    titles: ['Chọn màu bột', 'Vê tròn thân cá', 'Dùng lược tạo vảy', 'Đội nón lá', 'Tặng quà hội làng'],
    prompts: [
      'Chạm vào một nắm bột thảo mộc để nghe tên và bắt đầu nặn.',
      'Xoay tròn tay trên mẹt tre để vê dẻo nắm bột gạo.',
      'Dùng đầu lược vạch hai nét nhẹ tạo dáng vây và vảy cá.',
      'Chú cá đã thức giấc! Chọn lời chúc để gửi tặng.',
      'Lưu tấm thiệp hoặc mở tủ đồ nặn tiếp theo ý thích.',
    ],
    pickColor: 'Chọn sắc màu thảo mộc',
    dyes: { gac: 'Đỏ gấc', hoe: 'Vàng hoa hòe', cham: 'Xanh lá chàm', nhonoi: 'Đen nhọ nồi' },
    doughRecipe: 'Bột gạo tẻ & nếp luộc chín, nhuộm màu tự nhiên từ cây cỏ.',
    progressLabel: 'Độ mịn bột',
    undo: 'Lùi nét',
    reset: 'Làm lại',
    next: 'Bước tiếp',
    finish: 'Hoàn thành',
    toolsLabel: 'Bàn nặn tò he',
    kneadHint: 'Kéo vòng tròn trên mẹt tre để nhào mịn bột',
    kneadReady: 'Bột đã mịn dẻo! Bấm Bước tiếp để tạo hình cá nhé.',
    sculptHint: 'Vuốt dọc thân cá để tạo hai đường vảy',
    sculptMissed: 'Hãy vuốt nhẹ dọc theo sống thân cá nhé!',
    hatAdded: 'Đã đội nón lá cho cá chép!',
    storyQuote: 'Xưa kia đồ chơi tò he bắt nguồn từ lễ cúng hội làng, chia lộc cho trẻ nhỏ vui chơi dịp lễ Tết.',
    fictionCue: 'Lưu ý: Cá chép đội nón lá và bóng quẫy thức tỉnh là sáng tác vui của Tò He Studio.',
    saved: 'Đã lưu trên máy',
    saveError: 'Không lưu được vào bộ nhớ trình duyệt.',
    craftNotes: [
      'Bột gồm gạo tẻ và gạo nếp ngâm, xay, nhào kỹ rồi luộc chín.',
      'Bốn màu cổ truyền: đỏ gấc, vàng hoa hòe, xanh lá chàm, đen nhọ nồi.',
      'Thợ vê bột trực tiếp bằng tay trần và tạo vân bằng chiếc lược nhỏ.',
      'Đắp thẳng lên que tre, không dùng khuôn đúc công nghiệp.',
      'Con giống mang niềm vui gắn kết cộng đồng qua các dịp hội làng.',
    ],
    feedbackLink: 'Gửi cảm nhận (2 câu hỏi)',
    sourcesLink: 'Nguồn & Minh bạch',
    keepsakeLabel: 'Quà hội làng',
    emptyRecipient: 'Tặng bạn',
    giftCardTitle: 'Tạo thiệp tặng quà',
    retake: 'Chụp góc khác',
    download: 'Tải thiệp PNG',
    openImage: 'Mở ảnh',
    recipientLabel: 'Tên người nhận (tùy chọn)',
    recipientPlaceholder: 'Ví dụ: Bà, Minh, Anna…',
    wishLabel: 'Chọn lời chúc',
    wishes: [
      'Gửi bạn chú cá chép bột gạo mang niềm vui hội làng.',
      'Chúc bình an, rực rỡ như sắc gấc mùa lễ hội.',
      'Một món quà nhỏ giữ trọn nét đẹp thủ công Việt Nam.',
      'Chúc luôn dẻo dai, sáng tạo và nhiều niềm vui mới.',
    ],
    formatRecipient: (name) => `Thân gửi ${name},`,
    privacyNote: 'Tên người nhận chỉ tạo ảnh trực tiếp trên máy bạn, không gửi ra mạng.',
    cardError: 'Không tạo được ảnh thiệp. Vui lòng thử lại.',
    altPreview: 'Xem trước thiệp quà cá chép tò he',
    downloadFilename: 'to-he-ca-chep.png',
  },
  fair: {
    returnVillage: 'Về gánh hàng',
    eyebrow: 'TÒ HE · VIỆT NAM',
    title: 'Cá chép đội nón',
    body: 'Nặn bột gạo, đội nón lá cho cá rồi làm thiệp tặng bạn.',
    start: 'Bắt đầu nặn',
    invite: 'Mời chơi',
    qrTitle: 'Quét mã để nặn cá',
    qrLocalNote: 'Bản xem trước cục bộ',
    myCarp: 'Cá đã nặn',
    collectionTitle: 'Cá đã nặn trên máy này',
    carpItem: 'Cá',
    scales: 'vảy',
    close: 'Đóng',
  },
  transparency: {
    eyebrow: 'Tò He Studio · ULIS Innovation 2026',
    title: 'Nguồn tư liệu & Minh bạch',
    closeAria: 'Đóng bảng minh bạch',
    tabs: ['Nguồn văn hóa', 'Từ điển nghĩa', 'Tài sản & Mã', 'Giấy phép & AI'],
    heritageHeading: 'Phân định kiến thức nghề & sáng tác',
    heritageBadge: 'Kiến thức có nguồn',
    fictionBadge: 'Sáng tác trò chơi',
    sourcesHeading: 'Nguồn báo chí & tư liệu đã đối chiếu',
    glossaryHeading: 'Giải thích ý nghĩa văn hóa (không dịch từng chữ)',
    assetsHeading: 'Tài sản & Công nghệ sử dụng',
    licenseHeading: 'Giấy phép mở & Minh bạch AI',
    localPrivacyNote: 'Tên trên thiệp và phiếu cảm nhận chỉ lưu cục bộ (localStorage), không gửi lên máy chủ.',
  },
  feedback: {
    eyebrow: 'Phản hồi tự nguyện · Không chấm điểm',
    title: 'Chia sẻ cảm nhận (2 câu hỏi)',
    closeAria: 'Đóng phiếu cảm nhận',
    roleLegend: 'Bạn là… (tùy chọn)',
    roles: { international: 'Sinh viên quốc tế', ulis: 'Sinh viên ULIS', visitor: 'Khách tham quan' },
    q1: 'Chi tiết nào về tò he khiến bạn bất ngờ nhất?',
    q1Placeholder: 'Ví dụ: Bột làm từ gạo luộc và màu từ thảo mộc…',
    q2: 'Nếu mang 1 món quà nhỏ về nước, bạn muốn nặn con giống nào?',
    q2Placeholder: 'Ví dụ: Cá chép hoặc hoa sen tặng bạn cùng lớp…',
    recallLabel: 'Sau lượt chơi, mình nhớ được ít nhất 2 chi tiết về cách làm tò he.',
    savedMsg: 'Cảm ơn bạn! Phản hồi đã được lưu cục bộ trên máy này.',
    emptyMsg: 'Hãy viết vài chữ cho ít nhất một câu hỏi trước khi lưu.',
    errorMsg: 'Không thể lưu cục bộ. Kiểm tra bộ nhớ trình duyệt rồi thử lại.',
    saveBtn: 'Lưu cảm nhận',
    exportBtn: (n) => `Xuất JSON (${n})`,
    privacyNote: 'Vui lòng không nhập tên cá nhân. Dữ liệu chỉ lưu trên trình duyệt này (localStorage) để xuất JSON ẩn danh.',
  },
  workshop: {
    elderBriefing: 'Quà biếu người lớn / ông bà — hãy chọn lời chào kính trọng khi trao quà!',
    peerBriefing: 'Quà tặng bạn đồng trang lứa — hãy chọn lời chào thân mật khi trao quà!',
    elderServePrompt: 'Khách là người lớn tuổi — chọn lời chào kính trọng:',
    peerServePrompt: 'Khách là bạn bè — chọn lời chào thân mật:',
    elderRetryHint: 'Đây là quà biếu người lớn tuổi — hãy thử lời chào kính trọng nhé!',
    peerRetryHint: 'Đây là quà tặng bạn bè — hãy thử lời chào thân mật hơn nhé!',
    hearInVi: 'Nghe tiếng Việt',
    hearName: 'Nghe phát âm',
    ordersOnlyNotice: 'Vật phẩm mở khóa dùng trong chế độ Nặn tự do',
    paintHint: 'Chọn màu rồi chạm trực tiếp lên từng bộ phận 3D để tô.',
    kneadAction: 'Nhào trộn bột màu',
    marblingLabel: 'Vân trộn hai màu',
    swirlLabel: 'Góc xoáy vân bột',
    saveKeepsakeCoinOnce: 'Đã lưu kỷ niệm! +15 xu',
    saveKeepsakeDuplicate: 'Đã cập nhật kỷ niệm (xu chỉ thưởng 1 lần mỗi mẫu mới).',
    saveKeepsakeError: 'Chưa chụp được ảnh 3D — thử xoay nhẹ rồi lưu lại.',
    orderComplete: 'Hoàn thành đơn hàng!',
    secondsSuffix: ' giây',
  },
  wardrobe: {
    heading: 'Tủ đồ nghệ nhân',
    tabs: {
      shapes: 'Hình dáng',
      faces: 'Khuôn mặt',
      dyes: 'Màu bột',
      accessories: 'Phụ kiện',
      lighting: 'Ánh sáng',
      finishes: 'Hoàn thiện',
    },
    filters: { all: 'Tất cả', vietnam: 'Việt Nam', world: 'Thế giới', unlocked: 'Đã mở khóa' },
    selected: 'Đang dùng',
    lockedCoins: (c) => `${c} xu`,
    noneOption: 'Không đội',
    lights: { morning: 'Sáng sớm', golden: 'Nắng chiều', lantern: 'Đêm hội đèn lồng' },
    finishDefault: 'Bột gạo tự nhiên',
    dyeHint: 'Chạm màu để pha · bấm loa để nghe tên thảo mộc',
  },
  settings: {
    title: 'Cài đặt Studio',
    closeAria: 'Đóng cài đặt',
    volumeHeading: 'Âm lượng',
    bgmVolume: 'Nhạc nền (Đàn tranh)',
    sfxVolume: 'Hiệu ứng & Còi tò te',
    voiceVolume: 'Giọng đọc',
    graphics: 'Chất lượng đồ họa 3D',
    graphicsAuto: 'Tự động',
    graphicsHigh: 'Cao (đẹp nhất)',
    graphicsLow: 'Tiết kiệm pin',
    reducedMotion: 'Giảm chuyển động',
    resetOnboarding: 'Xem lại hướng dẫn 3 bước',
    savedNote: 'Cài đặt tự động lưu trên trình duyệt này.',
  },
  onboarding: {
    skip: 'Bỏ qua',
    next: 'Tiếp',
    done: 'Bắt đầu ngay',
    steps: [
      { title: '1. Chọn món đồ trên Gánh Tò He', body: 'Bấm vào Mẹt bột để nặn Cá chép 60–90 giây hoặc chọn Nặn tự do để mở trọn tủ đồ 3D.' },
      { title: '2. Vê bột, tạo hình & nghe giọng bản địa', body: 'Mọi màu thảo mộc và 22 con giống đều có phát âm bản địa + nút nghe tiếng Việt gốc.' },
      { title: '3. Đội nón lá & gửi thiệp hội làng', body: 'Hoàn thành để nghe tiếng còi "tò te", tải thiệp tặng bạn hoặc gửi cảm nhận 2 câu hỏi.' },
    ],
  },
  loader: {
    label: 'Đang bày gánh tò he…',
    sublabel: 'Chuẩn bị mẹt bột gạo & âm thanh hội làng',
  },
  errorBoundary: {
    title: 'Gánh hàng tạm nghỉ một chút',
    body: 'Có lỗi hiển thị vừa xảy ra. Bạn có thể tải lại trang hoặc làm mới bộ nhớ tạm an toàn.',
    reload: 'Tải lại gánh hàng',
    reset: 'Đặt lại dữ liệu tạm',
  },
  festivals: {
    default: 'Hội làng thường ngày',
    tet: 'Tết Nguyên Đán',
    trungthu: 'Tết Trung Thu',
    village: 'Đình làng mùa xuân',
  },
};

const EN: StudioUiBundle = {
  topBar: {
    present: 'Present',
    sources: 'Sources',
    sourcesAria: 'Sources & Transparency',
    settings: 'Settings',
    heritage: 'Heritage',
    replayIntro: 'Replay intro',
  },
  booth: {
    eyebrow: 'Vietnamese Folk Rice-Dough Craft',
    title: 'Tò He Stall',
    subtitle: 'Tap any 3D object on the counter to explore the village fair',
    ctaChallenge: 'Carp Challenge',
    ctaChallengeDesc: 'Shape a carp in a conical hat · 60–90 sec',
    ctaFree: 'Free Sculpt',
    ctaOrders: 'Timed orders',
    collectionEmpty: 'Shape and save your first tò he figurine to display it here.',
    close: 'Close',
    labels: {
      book: 'Heritage book',
      shelf: 'Collection',
      radioOn: 'Mute',
      radioOff: 'Unmute',
      globe: 'Language',
      orders: 'Orders',
      tray: 'Dough tray',
      chest: 'Wardrobe',
    },
    hints: {
      tray: 'Roll dough, carve scales, and crown your carp with a nón lá',
      book: 'Flip through verified craft stories behind each figurine',
      shelf: 'View and reshape your saved keepsakes',
      chest: 'Browse 22 figurines, headwear, and festival glazes',
      orders: 'Take timed orders from friends and elders at the fair',
      globe: 'Switch between 14 languages (incl. zh/zh-TW, RU, DE, AR RTL)',
      radio: 'Toggle the đàn tranh music and fairground sounds',
    },
  },
  carp: {
    headerTitle: 'Carp in a Conical Hat',
    back: 'Back to stall',
    fairMode: 'Stage mode',
    stepOf: (c, t) => `Step ${c} of ${t}`,
    titles: ['Pick dough color', 'Roll the body', 'Carve the scales', 'Add the conical hat', 'Gift from the fair'],
    prompts: [
      'Tap a botanical dough ball to hear its name and begin.',
      'Draw circles on the woven bamboo tray to knead the rice dough.',
      'Draw two gentle strokes with the comb edge for fins and scales.',
      'Your carp is awake! Choose a wish to send along with it.',
      'Save your gift card or open the wardrobe to sculpt freely.',
    ],
    pickColor: 'Choose a botanical dye',
    dyes: { gac: 'Gấc red', hoe: 'Pagoda gold', cham: 'Indigo green', nhonoi: 'False daisy black' },
    doughRecipe: 'Boiled plain & glutinous rice dough, dyed with natural plants.',
    progressLabel: 'Dough smoothness',
    undo: 'Undo',
    reset: 'Start over',
    next: 'Next step',
    finish: 'Finish',
    toolsLabel: 'Tò he workbench',
    kneadHint: 'Trace circles on the tray to knead the dough smooth',
    kneadReady: 'The dough is smooth and ready! Tap Next step to shape the carp.',
    sculptHint: 'Swipe along the body to carve two gentle scale grooves',
    sculptMissed: 'Try stroking gently along the carp’s curved body!',
    hatAdded: 'Conical hat placed on the carp!',
    storyQuote: 'Tò he began as edible rice-dough offerings shared with children after village festival ceremonies.',
    fictionCue: 'Note: The conical hat on the carp and the awakening shadow are playful game fiction by Tò He Studio.',
    saved: 'Saved on this device',
    saveError: 'Could not save to browser storage.',
    craftNotes: [
      'Made from soaked, ground, kneaded, and boiled plain + glutinous rice.',
      'Four classic dyes: gấc fruit, pagoda tree buds, indigo leaf, false daisy.',
      'Shaped freehand with a tiny comb instead of factory molds.',
      'Built directly on a thin bamboo skewer so children can hold it.',
      'Shared at village fairs and festivals as a gift of joy.',
    ],
    feedbackLink: 'Share feedback (2 questions)',
    sourcesLink: 'Sources & Transparency',
    keepsakeLabel: 'Fair gift',
    emptyRecipient: 'For you',
    giftCardTitle: 'Create a gift card',
    retake: 'Change angle',
    download: 'Download PNG',
    openImage: 'Open image',
    recipientLabel: 'Recipient name (optional)',
    recipientPlaceholder: 'e.g., Grandma, Minh, Anna…',
    wishLabel: 'Choose a greeting',
    wishes: [
      'A rice-dough carp from the village fair to bring you joy.',
      'Wishing you peace as bright as festive gấc red.',
      'A small handmade gift carrying Vietnamese folk craft.',
      'May every season bring creativity and warm smiles.',
    ],
    formatRecipient: (name) => `For ${name},`,
    privacyNote: 'Recipient names stay strictly on your device and are never uploaded.',
    cardError: 'Could not render the gift card. Please try again.',
    altPreview: 'Preview of your tò he carp gift card',
    downloadFilename: 'to-he-carp-gift.png',
  },
  fair: {
    returnVillage: 'Back to stall',
    eyebrow: 'TÒ HE · VIETNAM',
    title: 'A carp in a conical hat',
    body: 'Shape rice dough, add a palm-leaf hat, and craft a card for a friend.',
    start: 'Start shaping',
    invite: 'Invite',
    qrTitle: 'Scan to shape a carp',
    qrLocalNote: 'Local preview mode',
    myCarp: 'My carp',
    collectionTitle: 'Carp saved on this device',
    carpItem: 'Carp',
    scales: 'scales',
    close: 'Close',
  },
  transparency: {
    eyebrow: 'Tò He Studio · ULIS Innovation 2026',
    title: 'Sources & Transparency',
    closeAria: 'Close transparency panel',
    tabs: ['Sources', 'Glossary', 'Assets', 'License & AI'],
    heritageHeading: 'Verified Craft vs. Game Fiction',
    heritageBadge: 'Sourced heritage',
    fictionBadge: 'Game fiction',
    sourcesHeading: 'Verified Press & Cultural Sources',
    glossaryHeading: 'Cultural Meaning Guide (not literal translation)',
    assetsHeading: 'Assets & Technology Stack',
    licenseHeading: 'Open License & AI Disclosure',
    localPrivacyNote: 'Gift card names and feedback stay strictly in localStorage on this device.',
  },
  feedback: {
    eyebrow: 'Optional Reflection · Ungraded',
    title: 'Share Your Reflection (2 Questions)',
    closeAria: 'Close feedback panel',
    roleLegend: 'You are… (optional)',
    roles: { international: 'International student', ulis: 'ULIS student', visitor: 'Festival visitor' },
    q1: 'What surprised you most about how tò he is made?',
    q1Placeholder: 'e.g., It’s boiled rice dough dyed with natural plants…',
    q2: 'If you brought one tiny figurine home, which would you shape?',
    q2Placeholder: 'e.g., A carp or lotus for a classmate back home…',
    recallLabel: 'After playing, I can recall at least 2 real details about how tò he is made.',
    savedMsg: 'Thank you! Your reflection was saved locally on this device.',
    emptyMsg: 'Please jot a few words in at least one box before saving.',
    errorMsg: 'Could not save locally. Check browser storage and try again.',
    saveBtn: 'Save reflection',
    exportBtn: (n) => `Export JSON (${n})`,
    privacyNote: 'Please do not enter personal names. Responses stay only in this browser (localStorage) for anonymized JSON export.',
  },
  workshop: {
    elderBriefing: 'Gift for an elder — choose a respectful greeting when delivering!',
    peerBriefing: 'Gift for a friend — choose a warm, friendly greeting when delivering!',
    elderServePrompt: 'Your guest is an elder — pick a respectful greeting:',
    peerServePrompt: 'Your guest is a peer — pick a friendly greeting:',
    elderRetryHint: 'This order is for an elder — try a respectful greeting!',
    peerRetryHint: 'This order is for a friend — try a warmer friendly greeting!',
    hearInVi: 'Hear in Vietnamese',
    hearName: 'Pronounce',
    ordersOnlyNotice: 'Unlocked items can be equipped in Free Sculpt mode',
    paintHint: 'Pick a dye below, then tap directly on any 3D part to paint.',
    kneadAction: 'Knead & blend dough',
    marblingLabel: 'Two-dye marbling',
    swirlLabel: 'Swirl twist angle',
    saveKeepsakeCoinOnce: 'Keepsake saved! +15 coins',
    saveKeepsakeDuplicate: 'Keepsake updated (coins award once per new design).',
    saveKeepsakeError: 'Could not capture the 3D preview — nudge the camera and retry.',
    orderComplete: 'Order delivered!',
    secondsSuffix: 's',
  },
  wardrobe: {
    heading: 'Artisan Wardrobe',
    tabs: {
      shapes: 'Shapes',
      faces: 'Faces',
      dyes: 'Rice dyes',
      accessories: 'Accessories',
      lighting: 'Lighting',
      finishes: 'Finishes',
    },
    filters: { all: 'All', vietnam: 'Vietnam', world: 'World', unlocked: 'Unlocked' },
    selected: 'Equipped',
    lockedCoins: (c) => `${c} coins`,
    noneOption: 'None',
    lights: { morning: 'Morning sun', golden: 'Golden dusk', lantern: 'Lantern night' },
    finishDefault: 'Natural rice dough',
    dyeHint: 'Tap a dye to blend · tap speaker to hear its botanical name',
  },
  settings: {
    title: 'Studio Settings',
    closeAria: 'Close settings',
    volumeHeading: 'Volume',
    bgmVolume: 'Music (Đàn tranh)',
    sfxVolume: 'SFX & Tò te whistle',
    voiceVolume: 'Voiceover',
    graphics: '3D Graphics Quality',
    graphicsAuto: 'Auto',
    graphicsHigh: 'High',
    graphicsLow: 'Battery saver',
    reducedMotion: 'Reduce motion',
    resetOnboarding: 'Replay 3-step guide',
    savedNote: 'Settings save automatically in this browser.',
  },
  onboarding: {
    skip: 'Skip',
    next: 'Next',
    done: 'Let’s craft',
    steps: [
      { title: '1. Tap a prop on the 3D Stall', body: 'Tap the Dough Tray for the 60–90s Carp Challenge, or Free Sculpt to open the full wardrobe.' },
      { title: '2. Knead, sculpt & listen', body: 'All 4 botanical dyes and 22 figurines include native pronunciation plus original Vietnamese.' },
      { title: '3. Crown & gift your Tò He', body: 'Finish to hear the "tò te" whistle, save a gift card, or share a 2-question reflection.' },
    ],
  },
  loader: {
    label: 'Setting up the Tò He stall…',
    sublabel: 'Preparing rice dough trays & fairground chimes',
  },
  errorBoundary: {
    title: 'The stall paused for a moment',
    body: 'A display error interrupted play. Reload the stall or safely reset local cache.',
    reload: 'Reload stall',
    reset: 'Reset local cache',
  },
  festivals: {
    default: 'Village Fair',
    tet: 'Lunar New Year',
    trungthu: 'Mid-Autumn',
    village: 'Spring Pavilion',
  },
};

const JA: StudioUiBundle = {
  topBar: {
    present: '発表モード',
    sources: '出典・透明性',
    sourcesAria: '資料出典と透明性',
    settings: '設定',
    heritage: '伝統物語',
    replayIntro: '導入をもう一度見る',
  },
  booth: {
    eyebrow: 'ベトナム伝統の米粉細工',
    title: 'トーヘ屋台',
    subtitle: '3Dの小物をタップして村祭りの屋台を探検しよう',
    ctaChallenge: '鯉づくり挑戦',
    ctaChallengeDesc: '笠をかぶった鯉づくり · 60〜90秒',
    ctaFree: '自由に作る',
    ctaOrders: '制限時間注文',
    collectionEmpty: '最初のトーヘを作って保存すると、ここに飾られます。',
    close: '閉じる',
    labels: {
      book: '伝統の本',
      shelf: '作品棚',
      radioOn: '消音',
      radioOff: '音をオン',
      globe: '言語',
      orders: '注文帳',
      tray: '生地盆',
      chest: '道具箱',
    },
    hints: {
      tray: '生地を丸めてうろこを刻み、笠をかぶせよう',
      book: '各人形の出典つきストーリーを読む',
      shelf: '保存した作品を眺めて手直しする',
      chest: '22種の形・飾り・祭りの釉薬を選ぶ',
      orders: '村祭りのお客さんからの注文を受ける',
      globe: '14言語（簡体字・繁体字・RTL含む）を切り替え',
      radio: '伝統琴ダンチャインと効果音を切り替え',
    },
  },
  carp: {
    headerTitle: '笠をかぶった鯉',
    back: '屋台へ戻る',
    fairMode: 'ステージ表示',
    stepOf: (c, t) => `ステップ ${c} / ${t}`,
    titles: ['色を選ぶ', '体を丸める', 'うろこを刻む', '笠をのせる', 'お祭りの贈り物'],
    prompts: [
      '植物由来の生地玉をタップして名前を聞いてみましょう。',
      '竹盆の上で円を描くようにこねて滑らかにします。',
      'くしの端で2回なぞり、ひれとうろこの筋をつけます。',
      '鯉が目を覚ましました！贈る言葉を添えましょう。',
      'カードを保存するか、道具箱から自由に作りましょう。',
    ],
    pickColor: '植物の色素を選ぶ',
    dyes: { gac: 'ガック赤', hoe: 'エンジュ黄', cham: '藍の緑', nhonoi: 'タカサブロウ黒' },
    doughRecipe: 'うるち米ともち米を茹でた生地に、天然植物の色を練り込みます。',
    progressLabel: '生地のなめらかさ',
    undo: '戻す',
    reset: 'やり直す',
    next: '次へ',
    finish: '完成',
    toolsLabel: 'トーヘ作業台',
    kneadHint: '竹盆の上を丸くなぞってこねましょう',
    kneadReady: '生地が滑らかになりました！「次へ」を押して形を作りましょう。',
    sculptHint: '体のカーブに沿って2本の筋を刻みましょう',
    sculptMissed: '鯉の体のラインに沿って優しくなぞってください',
    hatAdded: '鯉にノンラー（笠）をかぶせました！',
    storyQuote: 'トーヘはもともと村祭りのお供え菓子を子どもたちに分け与えたことから始まりました。',
    fictionCue: '注：鯉の笠と揺れる影はTò He Studioによる楽しい創作演出です。',
    saved: 'この端末に保存しました',
    saveError: 'ブラウザに保存できませんでした。',
    craftNotes: [
      'うるち米ともち米を浸水・製粉・練って茹でた生地。',
      '伝統の4色：ガック・エンジュのつぼみ・藍・タカサブロウ。',
      '型を使わず、小さな櫛と指先で造形します。',
      '細い竹串の上に直接盛り付けて作ります。',
      '村祭りやお祝いで喜びを分かち合う贈り物です。',
    ],
    feedbackLink: '感想を送る（2問）',
    sourcesLink: '出典・透明性',
    keepsakeLabel: '祭りの贈り物',
    emptyRecipient: 'あなたへ',
    giftCardTitle: 'ギフトカードを作る',
    retake: '角度を変える',
    download: 'PNGを保存',
    openImage: '画像を開く',
    recipientLabel: '宛名（任意）',
    recipientPlaceholder: '例：おばあちゃん、ミン、アンナ…',
    wishLabel: 'メッセージを選ぶ',
    wishes: [
      '村祭りから、幸せを運ぶ米粉の鯉をお届けします。',
      'ガックの赤のように明るく穏やかな日々を。',
      'ベトナムの手仕事の温もりを小さな贈り物に込めて。',
      '新しい季節にも、たくさんの笑顔と創造力が実りますように。',
    ],
    formatRecipient: (name) => `${name} へ`,
    privacyNote: '宛名はこの端末内でのみ描画され、外部送信されません。',
    cardError: 'カードを作成できませんでした。',
    altPreview: 'トーヘ鯉ギフトカードのプレビュー',
    downloadFilename: 'to-he-carp-ja.png',
  },
  fair: {
    returnVillage: '屋台へ戻る',
    eyebrow: 'トーヘ · ベトナム',
    title: '笠をかぶった鯉',
    body: '米粉の生地をこねて笠をかぶせ、友達へのカードを作りましょう。',
    start: '作り始める',
    invite: '招待する',
    qrTitle: 'QRで鯉づくりに参加',
    qrLocalNote: 'ローカルプレビュー',
    myCarp: '作った鯉',
    collectionTitle: 'この端末に保存された鯉',
    carpItem: '鯉',
    scales: '筋',
    close: '閉じる',
  },
  transparency: {
    eyebrow: 'Tò He Studio · ULIS Innovation 2026',
    title: '資料出典と透明性',
    closeAria: '透明性パネルを閉じる',
    tabs: ['文化出典', '用語辞典', '素材と技術', 'ライセンス・AI'],
    heritageHeading: '実証済みの伝統と創作演出の区別',
    heritageBadge: '出典あり',
    fictionBadge: 'ゲーム創作',
    sourcesHeading: '確認済みの報道・文化資料',
    glossaryHeading: '文化的な意味の解説（直訳ではなく背景を紹介）',
    assetsHeading: '使用素材と技術構成',
    licenseHeading: 'オープンライセンスとAI利用の開示',
    localPrivacyNote: '宛名と感想は端末のlocalStorageのみに保存され、外部送信されません。',
  },
  feedback: {
    eyebrow: '任意のふりかえり · 採点なし',
    title: '感想をシェア（2つの質問）',
    closeAria: '感想パネルを閉じる',
    roleLegend: 'あなたの立場（任意）',
    roles: { international: '留学生', ulis: 'ULIS学生', visitor: '来場者' },
    q1: 'トーヘの作り方で一番驚いた点は？',
    q1Placeholder: '例：茹でた米の生地を植物で染めること…',
    q2: 'お土産に1つ持ち帰るなら、どの形を作りたい？',
    q2Placeholder: '例：友達への鯉や蓮の花…',
    recallLabel: '体験後、トーヘ作りの特徴を2つ以上思い出せる。',
    savedMsg: 'ありがとうございます！この端末に保存しました。',
    emptyMsg: '保存する前に少なくとも1つ入力してください。',
    errorMsg: '保存できませんでした。ブラウザ容量を確認してください。',
    saveBtn: '感想を保存',
    exportBtn: (n) => `JSON出力 (${n})`,
    privacyNote: '個人名は入力しないでください。匿名データはこのブラウザ内のみに保存されます。',
  },
  workshop: {
    elderBriefing: '目上の方への贈り物 — 丁寧な挨拶を選びましょう！',
    peerBriefing: '友達への贈り物 — 親しみやすい挨拶を選びましょう！',
    elderServePrompt: '相手は目上の方です — 丁寧な挨拶を選択：',
    peerServePrompt: '相手は友達です — 親しみやすい挨拶を選択：',
    elderRetryHint: '目上の方への贈り物です。丁寧な挨拶を選んでみましょう！',
    peerRetryHint: '友達への贈り物です。もっと親しみやすい挨拶を選んでみましょう！',
    hearInVi: 'ベトナム語で聴く',
    hearName: '発音を聴く',
    ordersOnlyNotice: '解放アイテムは「自由に作る」モードで使えます',
    paintHint: '色を選んでから、3Dパーツを直接タップして塗ります。',
    kneadAction: '生地をこねて混ぜる',
    marblingLabel: '二色マーブル度',
    swirlLabel: 'うずまき角度',
    saveKeepsakeCoinOnce: '作品を保存しました！ +15コイン',
    saveKeepsakeDuplicate: '作品を更新しました（コインは新作ごとに1回のみ）。',
    saveKeepsakeError: '3Dプレビューを取得できませんでした。少し回して再試行してください。',
    orderComplete: '注文をお届けしました！',
    secondsSuffix: '秒',
  },
  wardrobe: {
    heading: '職人の道具箱',
    tabs: { shapes: '形', faces: '表情', dyes: '米粉の色', accessories: '飾り', lighting: '照明', finishes: '仕上げ' },
    filters: { all: 'すべて', vietnam: 'ベトナム', world: '世界', unlocked: '解放済み' },
    selected: '使用中',
    lockedCoins: (c) => `${c} コイン`,
    noneOption: 'なし',
    lights: { morning: '朝の光', golden: '夕暮れ', lantern: '提灯の夜' },
    finishDefault: '素の米粉生地',
    dyeHint: '色を選んで調合 · スピーカーで植物名を聴けます',
  },
  settings: {
    title: 'スタジオ設定',
    closeAria: '設定を閉じる',
    volumeHeading: '音量',
    bgmVolume: 'BGM（ダンチャイン）',
    sfxVolume: '効果音・トーテ笛',
    voiceVolume: '音声ガイド',
    graphics: '3D画質',
    graphicsAuto: '自動',
    graphicsHigh: '高画質',
    graphicsLow: '省電力',
    reducedMotion: '動きを減らす',
    resetOnboarding: '3ステップ案内を再表示',
    savedNote: '設定はこのブラウザに自動保存されます。',
  },
  onboarding: {
    skip: 'スキップ',
    next: '次へ',
    done: '始める',
    steps: [
      { title: '1. 屋台の小物をタップ', body: '「生地盆」で60〜90秒の鯉づくり、「自由に作る」で道具箱全体を開けます。' },
      { title: '2. こねて聴いて文化を知る', body: '4色の植物染料と22種の人形に、選択言語とベトナム語の発音を用意。' },
      { title: '3. 笠をのせて贈る', body: '完成すると「トーテ」の笛が鳴り、ギフトカードの保存や感想送信ができます。' },
    ],
  },
  loader: { label: 'トーヘ屋台を準備中…', sublabel: '米粉の盆と祭りの音色を揃えています' },
  errorBoundary: {
    title: '屋台が一時停止しました',
    body: '表示エラーが発生しました。再読み込みするかローカル設定をリセットできます。',
    reload: '屋台を再読み込み',
    reset: 'キャッシュをリセット',
  },
  festivals: { default: '村祭り', tet: '旧正月テト', trungthu: '中秋節', village: '春の庭' },
};

const KO: StudioUiBundle = {
  topBar: {
    present: '발표',
    sources: '출처·투명성',
    sourcesAria: '자료 출처 및 투명성',
    settings: '설정',
    heritage: '유산',
    replayIntro: '인트로 다시보기',
  },
  booth: {
    eyebrow: '베트남 전통 쌀반죽 공예',
    title: '또헤 가판대',
    subtitle: '3D 소품을 눌러 마을 축제 가판대를 둘러보세요',
    ctaChallenge: '잉어 도전',
    ctaChallengeDesc: '삿갓 쓴 잉어 만들기 · 60–90초',
    ctaFree: '자유 만들기',
    ctaOrders: '시간 제한 주문',
    collectionEmpty: '첫 또헤를 만들어 저장하면 이곳 진열대에 올라갑니다.',
    close: '닫기',
    labels: {
      book: '유산 책',
      shelf: '진열대',
      radioOn: '음소거',
      radioOff: '소리 켜기',
      globe: '언어',
      orders: '주문장',
      tray: '반죽 쟁반',
      chest: '보관함',
    },
    hints: {
      tray: '반죽을 굴리고 비늘을 새겨 삿갓을 씌워 보세요',
      book: '인형별 검증된 문화 이야기를 읽어 보세요',
      shelf: '저장한 작품을 다시 보고 다듬어 보세요',
      chest: '22가지 모양·장식·축제 유약을 열어 보세요',
      orders: '친구와 어르신 손님의 주문을 받아 보세요',
      globe: '14개 언어(간체·번체·RTL 포함)를 전환하세요',
      radio: '베트남 전통 쟁(Đàn tranh) 음악과 축제 효과음을 켜고 끄세요',
    },
  },
  carp: {
    headerTitle: '삿갓 쓴 잉어',
    back: '가판대로',
    fairMode: '무대 모드',
    stepOf: (c, t) => `${c} / ${t}단계`,
    titles: ['반죽 색 고르기', '몸통 둥글리기', '비늘 새기기', '삿갓 씌우기', '축제 선물'],
    prompts: [
      '식물성 반죽을 눌러 이름을 듣고 시작해 보세요.',
      '대나무 쟁반 위를 둥글게 문질러 부드럽게 만드세요.',
      '빗 끝으로 두 번 그어 지느러미와 비늘 결을 새기세요.',
      '잉어가 깨어났어요! 함께 보낼 덕담을 골라 보세요.',
      '카드를 저장하거나 보관함에서 자유롭게 만들어 보세요.',
    ],
    pickColor: '천연 식물 색소 선택',
    dyes: { gac: '걱 열매 빨강', hoe: '회화나무 노랑', cham: '쪽잎 초록', nhonoi: '한련초 검정' },
    doughRecipe: '멥쌀과 찹쌀을 삶은 반죽에 천연 식물 색을 들입니다.',
    progressLabel: '반죽 매끄러움',
    undo: '되돌리기',
    reset: '처음부터',
    next: '다음',
    finish: '완성',
    toolsLabel: '또헤 작업대',
    kneadHint: '쟁반 위에서 원을 그리며 반죽을 치대세요',
    kneadReady: '반죽이 매끄러워졌어요! 다음을 눌러 모양을 만들어 보세요.',
    sculptHint: '몸통 곡선을 따라 두 줄의 비늘 결을 새기세요',
    sculptMissed: '잉어 몸통을 따라 부드럽게 그어 주세요!',
    hatAdded: '잉어에게 논라 삿갓을 씌웠어요!',
    storyQuote: '또헤는 마을 제례 뒤 아이들과 나눠 먹던 쌀반죽 공양품에서 시작되었습니다.',
    fictionCue: '안내: 삿갓 쓴 잉어와 깨어나는 그림자는 Tò He Studio의 창작 연출입니다.',
    saved: '이 기기에 저장됨',
    saveError: '브라우저에 저장하지 못했습니다.',
    craftNotes: [
      '멥쌀과 찹쌀을 불려 빻고 치대어 삶아 만듭니다.',
      '전통 4색: 걱 열매, 회화나무 꽃봉오리, 쪽잎, 한련초.',
      '틀 없이 작은 빗과 손끝으로 직접 빚습니다.',
      '얇은 대나무 꼬치 위에 바로 얹어 만듭니다.',
      '명절과 축제에서 기쁨을 나누는 전통 선물입니다.',
    ],
    feedbackLink: '소감 남기기 (2문항)',
    sourcesLink: '출처·투명성',
    keepsakeLabel: '축제 선물',
    emptyRecipient: '당신에게',
    giftCardTitle: '선물 카드 만들기',
    retake: '각도 바꾸기',
    download: 'PNG 저장',
    openImage: '이미지 열기',
    recipientLabel: '받는 사람 (선택)',
    recipientPlaceholder: '예: 할머니, 민, 안나…',
    wishLabel: '덕담 선택',
    wishes: [
      '마을 축제의 기쁨을 담은 쌀반죽 잉어를 보냅니다.',
      '걱 열매처럼 밝고 따뜻한 날들이 이어지길 바랍니다.',
      '베트남 손공예의 온기를 작은 선물에 담았습니다.',
      '새 계절에도 창의력과 웃음이 가득하시길 바랍니다.',
    ],
    formatRecipient: (name) => `${name} 에게`,
    privacyNote: '받는 사람 이름은 기기 안에서만 처리되며 전송되지 않습니다.',
    cardError: '카드를 만들지 못했습니다.',
    altPreview: '또헤 잉어 선물 카드 미리보기',
    downloadFilename: 'to-he-carp-ko.png',
  },
  fair: {
    returnVillage: '가판대로',
    eyebrow: '또헤 · 베트남',
    title: '삿갓 쓴 잉어',
    body: '쌀반죽을 빚어 삿갓을 씌우고 친구에게 줄 카드를 만들어 보세요.',
    start: '만들기 시작',
    invite: '초대',
    qrTitle: 'QR 스캔으로 참여하기',
    qrLocalNote: '로컬 미리보기',
    myCarp: '내 잉어',
    collectionTitle: '이 기기에 저장된 잉어',
    carpItem: '잉어',
    scales: '비늘',
    close: '닫기',
  },
  transparency: {
    eyebrow: 'Tò He Studio · ULIS Innovation 2026',
    title: '자료 출처 및 투명성',
    closeAria: '투명성 패널 닫기',
    tabs: ['문화 출처', '용어 해설', '자산·기술', '라이선스·AI'],
    heritageHeading: '검증된 전통 vs 게임 창작',
    heritageBadge: '출처 확인됨',
    fictionBadge: '게임 창작',
    sourcesHeading: '검증된 언론 및 문화 자료',
    glossaryHeading: '문화적 의미 안내 (직역 대신 맥락 설명)',
    assetsHeading: '사용 자산 및 기술 스택',
    licenseHeading: '오픈 라이선스 및 AI 활용 공개',
    localPrivacyNote: '카드 이름과 소감은 기기 localStorage에만 저장되며 서버로 전송되지 않습니다.',
  },
  feedback: {
    eyebrow: '선택형 소감 · 채점 없음',
    title: '체험 소감 나누기 (2문항)',
    closeAria: '소감 패널 닫기',
    roleLegend: '참여자 유형 (선택)',
    roles: { international: '외국인 유학생', ulis: 'ULIS 학생', visitor: '방문객' },
    q1: '또헤 제작 방식 중 가장 놀라웠던 점은?',
    q1Placeholder: '예: 삶은 쌀반죽을 천연 식물로 물들인다는 점…',
    q2: '기념으로 하나 가져간다면 어떤 모양을 만들고 싶나요?',
    q2Placeholder: '예: 친구에게 줄 잉어나 연꽃…',
    recallLabel: '체험 후 또헤 만드는 법을 2가지 이상 기억할 수 있다.',
    savedMsg: '감사합니다! 이 기기에 안전하게 저장되었습니다.',
    emptyMsg: '저장하기 전에 최소 한 문항을 작성해 주세요.',
    errorMsg: '로컬 저장에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.',
    saveBtn: '소감 저장',
    exportBtn: (n) => `JSON 내보내기 (${n})`,
    privacyNote: '실명은 입력하지 마세요. 응답은 익명 JSON 내보내기를 위해 브라우저에만 저장됩니다.',
  },
  workshop: {
    elderBriefing: '어르신께 드리는 선물 — 정중한 인사말을 골라 보세요!',
    peerBriefing: '친구에게 주는 선물 — 친근한 인사말을 골라 보세요!',
    elderServePrompt: '어르신 손님입니다 — 정중한 인사를 선택하세요:',
    peerServePrompt: '친구 손님입니다 — 친근한 인사를 선택하세요:',
    elderRetryHint: '어르신께 드리는 선물이에요. 정중한 인사말을 선택해 보세요!',
    peerRetryHint: '친구에게 주는 선물이에요. 더 친근한 인사말을 선택해 보세요!',
    hearInVi: '베트남어로 듣기',
    hearName: '발음 듣기',
    ordersOnlyNotice: '해금 아이템은 자유 만들기 모드에서 착용할 수 있어요',
    paintHint: '색을 고른 뒤 3D 부위를 직접 눌러 칠하세요.',
    kneadAction: '반죽 섞어 치대기',
    marblingLabel: '두 색 마블링',
    swirlLabel: '소용돌이 각도',
    saveKeepsakeCoinOnce: '작품 저장 완료! +15 코인',
    saveKeepsakeDuplicate: '작품이 업데이트되었습니다 (코인은 새 디자인당 1회 지급).',
    saveKeepsakeError: '3D 미리보기를 찍지 못했습니다. 살짝 돌려 다시 시도하세요.',
    orderComplete: '주문 전달 완료!',
    secondsSuffix: '초',
  },
  wardrobe: {
    heading: '장인의 보관함',
    tabs: { shapes: '모양', faces: '표정', dyes: '반죽 색', accessories: '장식', lighting: '조명', finishes: '마감' },
    filters: { all: '전체', vietnam: '베트남', world: '세계', unlocked: '해금됨' },
    selected: '착용 중',
    lockedCoins: (c) => `${c} 코인`,
    noneOption: '없음',
    lights: { morning: '아침 햇살', golden: '황금 노을', lantern: '등불의 밤' },
    finishDefault: '천연 쌀반죽',
    dyeHint: '색을 눌러 조합 · 스피커로 식물 이름 듣기',
  },
  settings: {
    title: '스튜디오 설정',
    closeAria: '설정 닫기',
    volumeHeading: '음량',
    bgmVolume: '배경음 (Đàn tranh)',
    sfxVolume: '효과음·또떼 피리',
    voiceVolume: '음성 안내',
    graphics: '3D 그래픽 품질',
    graphicsAuto: '자동',
    graphicsHigh: '높음',
    graphicsLow: '절전',
    reducedMotion: '움직임 줄이기',
    resetOnboarding: '3단계 안내 다시 보기',
    savedNote: '설정은 이 브라우저에 자동 저장됩니다.',
  },
  onboarding: {
    skip: '건너뛰기',
    next: '다음',
    done: '시작하기',
    steps: [
      { title: '1. 3D 가판대 소품 누르기', body: '반죽 쟁반을 눌러 60–90초 잉어 도전을 시작하거나 자유 만들기로 보관함을 여세요.' },
      { title: '2. 반죽하고 발음 듣기', body: '4가지 천연 색소와 22종 인형 모두 현지어 발음과 베트남어 원음을 제공합니다.' },
      { title: '3. 삿갓 씌우고 선물하기', body: '완성 시 "또떼" 피리 소리와 함께 카드를 저장하고 소감을 남길 수 있어요.' },
    ],
  },
  loader: { label: '또헤 가판대 준비 중…', sublabel: '쌀반죽 쟁반과 축제 소리를 불러오고 있어요' },
  errorBoundary: {
    title: '가판대가 잠시 멈췄습니다',
    body: '화면 오류가 발생했습니다. 새로고침하거나 임시 캐시를 초기화하세요.',
    reload: '가판대 새로고침',
    reset: '임시 데이터 초기화',
  },
  festivals: { default: '마을 축제', tet: '설날(뗏)', trungthu: '중추절', village: '봄 정자' },
};

const ZH: StudioUiBundle = {
  topBar: {
    present: '演示模式',
    sources: '来源与透明',
    sourcesAria: '资料来源与透明说明',
    settings: '设置',
    heritage: '非遗故事',
    replayIntro: '重播片头',
  },
  booth: {
    eyebrow: '越南传统米粉捏塑工艺',
    title: '冬赫面人摊 · Tò He',
    subtitle: '点击柜台上的 3D 物件，探索越南庙会',
    ctaChallenge: '鲤鱼挑战',
    ctaChallengeDesc: '捏一只戴斗笠的鲤鱼 · 60–90 秒',
    ctaFree: '自由创作',
    ctaOrders: '限时订单',
    collectionEmpty: '捏好并保存第一件冬赫作品，就会摆上展示架。',
    close: '关闭',
    labels: {
      book: '非遗图册',
      shelf: '展示架',
      radioOn: '静音',
      radioOff: '开启声音',
      globe: '语言',
      orders: '订单本',
      tray: '面团盘',
      chest: '百宝箱',
    },
    hints: {
      tray: '揉圆面团、刻画鱼鳞、为鲤鱼戴上斗笠',
      book: '翻阅每件造型的真实文化典故',
      shelf: '欣赏并继续修改已保存的作品',
      chest: '浏览 22 种造型、头饰与节日釉面',
      orders: '接待庙会上的长辈与朋友订单',
      globe: '切换 14 种语言（含简/繁中文、俄德阿语）',
      radio: '开关越南古筝（đàn tranh）音乐与庙会音效',
    },
  },
  carp: {
    headerTitle: '戴斗笠的鲤鱼',
    back: '返回摊位',
    fairMode: '舞台模式',
    stepOf: (c, t) => `第 ${c} / ${t} 步`,
    titles: ['选择面色', '揉圆鱼身', '刻画鱼鳞', '戴上斗笠', '庙会赠礼'],
    prompts: [
      '点击一团植物染色面团，听听它的名字再开始。',
      '在竹匾上画圈揉匀米粉面团。',
      '用小梳齿轻划两笔，刻出鱼鳍与鱼鳞纹理。',
      '鲤鱼醒过来啦！挑一句祝福一起送出。',
      '保存贺卡，或打开百宝箱自由创作。',
    ],
    pickColor: '选择天然植物染料',
    dyes: { gac: '木鳖果红', hoe: '槐花黄', cham: '蓼蓝绿', nhonoi: '旱莲草黑' },
    doughRecipe: '大米与糯米煮熟的面团，取天然植物汁染色。',
    progressLabel: '面团细腻度',
    undo: '撤销',
    reset: '重来',
    next: '下一步',
    finish: '完成',
    toolsLabel: '冬赫工作台',
    kneadHint: '在竹匾上画圈把面团揉匀',
    kneadReady: '面团已揉匀！点击“下一步”开始塑形吧。',
    sculptHint: '沿着鱼身弧线轻划两道鱼鳞纹',
    sculptMissed: '请顺着鲤鱼身体轻轻划动！',
    hatAdded: '已为鲤鱼戴上斗笠！',
    storyQuote: '冬赫面人源自庙会祭祀后分给孩子们玩耍食用的米面供品。',
    fictionCue: '说明：戴斗笠的鲤鱼与光影尾巴属于 Tò He Studio 的趣味创作。',
    saved: '已保存在本机',
    saveError: '无法写入浏览器存储。',
    craftNotes: [
      '由大米和糯米浸泡、研磨、揉搓后煮熟而成。',
      '传统四色：木鳖果、槐花蕾、蓼蓝叶、旱莲草。',
      '不用模具，仅靠小梳子与双手捏塑。',
      '直接捏在细竹签上，方便手持观赏。',
      '在村镇庙会与节日里传递祝福与快乐。',
    ],
    feedbackLink: '填写反馈（2 题）',
    sourcesLink: '来源与透明',
    keepsakeLabel: '庙会赠礼',
    emptyRecipient: '送给你',
    giftCardTitle: '制作赠礼贺卡',
    retake: '换个角度',
    download: '下载 PNG',
    openImage: '打开图片',
    recipientLabel: '收礼人（可选）',
    recipientPlaceholder: '例如：奶奶、小明、Anna…',
    wishLabel: '选择祝福语',
    wishes: [
      '送你一只来自庙会的米粉鲤鱼，愿你天天开心。',
      '愿你的日子像节日木鳖果红一样温暖明亮。',
      '一份承载越南手作温度的小小礼物。',
      '愿新的季节满载创意与欢笑。',
    ],
    formatRecipient: (name) => `致 ${name}：`,
    privacyNote: '收礼人姓名仅在本机生成图片，不会上传。',
    cardError: '无法生成贺卡，请重试。',
    altPreview: '冬赫鲤鱼贺卡预览',
    downloadFilename: 'to-he-carp-zh.png',
  },
  fair: {
    returnVillage: '返回摊位',
    eyebrow: '冬赫 · 越南',
    title: '戴斗笠的鲤鱼',
    body: '揉面塑形、戴上斗笠，为朋友做一张庙会贺卡。',
    start: '开始捏塑',
    invite: '邀请体验',
    qrTitle: '扫码体验捏鲤鱼',
    qrLocalNote: '本地预览模式',
    myCarp: '我的鲤鱼',
    collectionTitle: '本机保存的鲤鱼',
    carpItem: '鲤鱼',
    scales: '道纹',
    close: '关闭',
  },
  transparency: {
    eyebrow: 'Tò He Studio · ULIS Innovation 2026',
    title: '资料来源与透明说明',
    closeAria: '关闭透明说明弹窗',
    tabs: ['文化来源', '文化词典', '资产技术', '许可与AI'],
    heritageHeading: '有据传统与游戏创作区分',
    heritageBadge: '有据可查',
    fictionBadge: '游戏创作',
    sourcesHeading: '已核对的新闻与文化资料',
    glossaryHeading: '文化含义讲解（非逐字直译）',
    assetsHeading: '素材与技术构成',
    licenseHeading: '开源许可与 AI 协助说明',
    localPrivacyNote: '贺卡姓名与反馈仅保存在本机 localStorage，不会上传服务器。',
  },
  feedback: {
    eyebrow: '自愿反馈 · 不计分',
    title: '分享你的感受（2 题）',
    closeAria: '关闭反馈弹窗',
    roleLegend: '你的身份（可选）',
    roles: { international: '国际学生', ulis: 'ULIS 学生', visitor: '游客' },
    q1: '冬赫制作方式中最让你惊讶的是什么？',
    q1Placeholder: '例如：煮熟的米面竟然用天然植物上色…',
    q2: '如果带一件小礼物回家，你想捏哪一种？',
    q2Placeholder: '例如：送给同学的鲤鱼或莲花…',
    recallLabel: '体验后，我能说出至少 2 个冬赫制作细节。',
    savedMsg: '感谢参与！反馈已保存在本机。',
    emptyMsg: '请至少填写一题后再保存。',
    errorMsg: '本地保存失败，请检查浏览器存储空间。',
    saveBtn: '保存反馈',
    exportBtn: (n) => `导出 JSON (${n})`,
    privacyNote: '请勿填写个人姓名。数据仅保存在本浏览器中用于匿名导出。',
  },
  workshop: {
    elderBriefing: '送给长辈的礼物 — 交付时请选择敬重礼貌的问候！',
    peerBriefing: '送给朋友的礼物 — 交付时请选择亲切友好的问候！',
    elderServePrompt: '客人是长辈 — 请选择敬重问候语：',
    peerServePrompt: '客人是朋友 — 请选择友好问候语：',
    elderRetryHint: '这份订单送给长辈，请试试更敬重的问候语！',
    peerRetryHint: '这份订单送给朋友，请试试更亲切的问候语！',
    hearInVi: '听越南语原音',
    hearName: '听发音',
    ordersOnlyNotice: '解锁物品可在“自由创作”模式中使用',
    paintHint: '先选颜色，再直接点击 3D 部位上色。',
    kneadAction: '揉搓混合面团',
    marblingLabel: '双色大理石纹',
    swirlLabel: '旋纹角度',
    saveKeepsakeCoinOnce: '已保存作品！+15 金币',
    saveKeepsakeDuplicate: '作品已更新（每个新造型仅奖励 1 次金币）。',
    saveKeepsakeError: '未能截取 3D 预览，请轻转视角后重试。',
    orderComplete: '订单已交付！',
    secondsSuffix: '秒',
  },
  wardrobe: {
    heading: '匠人百宝箱',
    tabs: { shapes: '造型', faces: '表情', dyes: '面色', accessories: '配饰', lighting: '光线', finishes: '釉面' },
    filters: { all: '全部', vietnam: '越南', world: '世界', unlocked: '已解锁' },
    selected: '当前使用',
    lockedCoins: (c) => `${c} 金币`,
    noneOption: '不佩戴',
    lights: { morning: '晨光', golden: '夕照', lantern: '灯笼夜' },
    finishDefault: '原味米面',
    dyeHint: '点击配色 · 点击喇叭听植物名称',
  },
  settings: {
    title: '工作室设置',
    closeAria: '关闭设置',
    volumeHeading: '音量',
    bgmVolume: '背景乐（越南古筝）',
    sfxVolume: '音效与小哨子',
    voiceVolume: '语音讲解',
    graphics: '3D 画质',
    graphicsAuto: '自动',
    graphicsHigh: '高清',
    graphicsLow: '省电',
    reducedMotion: '减弱动画',
    resetOnboarding: '重看 3 步指引',
    savedNote: '设置自动保存在当前浏览器。',
  },
  onboarding: {
    skip: '跳过',
    next: '下一步',
    done: '开始体验',
    steps: [
      { title: '1. 点击 3D 摊位物件', body: '点“面团盘”体验 60–90 秒鲤鱼挑战，或点“自由创作”打开完整百宝箱。' },
      { title: '2. 揉捏塑形并听原音', body: '4 种植物染料与 22 款造型均支持当前语言与越南语原音发音。' },
      { title: '3. 戴斗笠送贺卡', body: '完成后可听“tò te”小哨声，下载贺卡并填写 2 题体验反馈。' },
    ],
  },
  loader: { label: '正在布置冬赫面人摊…', sublabel: '准备米面匾盘与庙会铃声' },
  errorBoundary: {
    title: '面人摊稍作休息',
    body: '画面发生异常，你可以重新加载或安全重置临时缓存。',
    reload: '重新加载摊位',
    reset: '重置临时数据',
  },
  festivals: { default: '庙会日常', tet: '春节', trungthu: '中秋节', village: '春日亭台' },
};

const FR: StudioUiBundle = {
  topBar: {
    present: 'Présenter',
    sources: 'Sources',
    sourcesAria: 'Sources et transparence',
    settings: 'Réglages',
    heritage: 'Patrimoine',
    replayIntro: 'Revoir l’intro',
  },
  booth: {
    eyebrow: 'Artisanat vietnamien en pâte de riz',
    title: 'Étal de Tò He',
    subtitle: 'Touchez un objet 3D sur le comptoir pour explorer la fête',
    ctaChallenge: 'Défi Carpe',
    ctaChallengeDesc: 'Carpe au chapeau conique · 60–90 s',
    ctaFree: 'Modelage libre',
    ctaOrders: 'Commandes chronométrées',
    collectionEmpty: 'Modelez et enregistrez votre premier tò he pour l’exposer ici.',
    close: 'Fermer',
    labels: {
      book: 'Livre',
      shelf: 'Vitrine',
      radioOn: 'Couper',
      radioOff: 'Activer le son',
      globe: 'Langue',
      orders: 'Commandes',
      tray: 'Plateau',
      chest: 'Coffre',
    },
    hints: {
      tray: 'Roulez la pâte, tracez les écailles et posez le chapeau',
      book: 'Lisez l’histoire documentée derrière chaque figurine',
      shelf: 'Admirez et reprenez vos créations sauvegardées',
      chest: 'Explorez 22 figurines, chapeaux et émaux de fête',
      orders: 'Prenez des commandes d’amis et d’aînés au village',
      globe: 'Choisissez parmi 14 langues (incl. zh/zh-TW, RU, DE, AR RTL)',
      radio: 'Activez la musique đàn tranh et les sons de fête',
    },
  },
  carp: {
    headerTitle: 'Carpe au chapeau conique',
    back: 'Retour à l’étal',
    fairMode: 'Mode scène',
    stepOf: (c, t) => `Étape ${c} / ${t}`,
    titles: ['Choisir la couleur', 'Rouler le corps', 'Tracer les écailles', 'Poser le chapeau', 'Cadeau de la fête'],
    prompts: [
      'Touchez une boule végétale pour écouter son nom et commencer.',
      'Faites des cercles sur le plateau en bambou pour lisser la pâte.',
      'Tracez deux légers traits au peigne pour les nageoires et écailles.',
      'Votre carpe s’éveille ! Choisissez un vœu à offrir.',
      'Enregistrez votre carte ou ouvrez le coffre pour modeler librement.',
    ],
    pickColor: 'Choisir un colorant végétal',
    dyes: { gac: 'Rouge gấc', hoe: 'Or pagode', cham: 'Vert indigo', nhonoi: 'Noir d’éclipte' },
    doughRecipe: 'Pâte de riz ordinaire et gluant bouillie, teintée aux plantes.',
    progressLabel: 'Douceur de la pâte',
    undo: 'Annuler',
    reset: 'Recommencer',
    next: 'Suivant',
    finish: 'Terminer',
    toolsLabel: 'Atelier tò he',
    kneadHint: 'Tracez des cercles pour pétrir la pâte sur le plateau',
    kneadReady: 'La pâte est lisse ! Touchez Suivant pour sculpter la carpe.',
    sculptHint: 'Glissez le long du dos pour sculpter deux écailles',
    sculptMissed: 'Suivez doucement la courbe du corps de la carpe !',
    hatAdded: 'Le chapeau conique est posé !',
    storyQuote: 'Le tò he vient d’offrandes de riz partagées avec les enfants lors des fêtes villageoises.',
    fictionCue: 'Note : La carpe au chapeau conique et son ombre animée sont des créations ludiques de Tò He Studio.',
    saved: 'Enregistré sur cet appareil',
    saveError: 'Impossible d’enregistrer dans le navigateur.',
    craftNotes: [
      'Riz ordinaire et gluant trempé, moulu, pétri puis bouilli.',
      'Quatre teintures : gấc, boutons de pagode, indigo, éclipte.',
      'Modelé à la main avec un petit peigne, sans moule industriel.',
      'Façonné directement sur une fine pique en bambou.',
      'Offert durant les fêtes pour partager la joie.',
    ],
    feedbackLink: 'Donner un avis (2 questions)',
    sourcesLink: 'Sources et transparence',
    keepsakeLabel: 'Cadeau de fête',
    emptyRecipient: 'Pour vous',
    giftCardTitle: 'Créer une carte cadeau',
    retake: 'Changer d’angle',
    download: 'Télécharger PNG',
    openImage: 'Ouvrir l’image',
    recipientLabel: 'Nom du destinataire (optionnel)',
    recipientPlaceholder: 'ex. Mamie, Minh, Anna…',
    wishLabel: 'Choisir un message',
    wishes: [
      'Une carpe en pâte de riz de la fête pour vous porter bonheur.',
      'Une paix lumineuse comme le rouge festif du gấc.',
      'Un petit cadeau façonné main, fidèle à l’artisanat vietnamien.',
      'Que la saison vous apporte créativité et sourires.',
    ],
    formatRecipient: (name) => `Pour ${name},`,
    privacyNote: 'Le nom reste uniquement sur votre appareil et n’est jamais envoyé.',
    cardError: 'Impossible de créer la carte. Réessayez.',
    altPreview: 'Aperçu de la carte cadeau carpe tò he',
    downloadFilename: 'to-he-carp-fr.png',
  },
  fair: {
    returnVillage: 'Retour à l’étal',
    eyebrow: 'TÒ HE · VIETNAM',
    title: 'Carpe au chapeau conique',
    body: 'Modelez la pâte de riz, posez un chapeau conique et créez une carte.',
    start: 'Commencer',
    invite: 'Inviter',
    qrTitle: 'Scannez pour jouer',
    qrLocalNote: 'Aperçu local',
    myCarp: 'Mes carpes',
    collectionTitle: 'Carpes sur cet appareil',
    carpItem: 'Carpe',
    scales: 'écailles',
    close: 'Fermer',
  },
  transparency: {
    eyebrow: 'Tò He Studio · ULIS Innovation 2026',
    title: 'Sources et transparence',
    closeAria: 'Fermer le panneau transparence',
    tabs: ['Sources', 'Glossaire', 'Actifs', 'Licence & IA'],
    heritageHeading: 'Patrimoine vérifié vs fiction ludique',
    heritageBadge: 'Source vérifiée',
    fictionBadge: 'Fiction du jeu',
    sourcesHeading: 'Presse et sources culturelles vérifiées',
    glossaryHeading: 'Sens culturel (au-delà du mot-à-mot)',
    assetsHeading: 'Actifs et technologies utilisés',
    licenseHeading: 'Licence ouverte et transparence IA',
    localPrivacyNote: 'Les noms et avis restent strictement dans localStorage sur cet appareil.',
  },
  feedback: {
    eyebrow: 'Avis facultatif · Non noté',
    title: 'Partager votre avis (2 questions)',
    closeAria: 'Fermer le panneau avis',
    roleLegend: 'Vous êtes… (optionnel)',
    roles: { international: 'Étudiant international', ulis: 'Étudiant ULIS', visitor: 'Visiteur' },
    q1: 'Qu’est-ce qui vous a le plus surpris dans le tò he ?',
    q1Placeholder: 'ex. La pâte de riz bouillie teintée aux plantes…',
    q2: 'Si vous rapportiez une figurine, laquelle façonneriez-vous ?',
    q2Placeholder: 'ex. Une carpe ou un lotus pour un ami…',
    recallLabel: 'Je peux citer au moins 2 détails réels sur la fabrication du tò he.',
    savedMsg: 'Merci ! Votre avis est enregistré localement.',
    emptyMsg: 'Écrivez quelques mots dans au moins un champ avant d’enregistrer.',
    errorMsg: 'Échec de sauvegarde locale. Vérifiez le stockage du navigateur.',
    saveBtn: 'Enregistrer',
    exportBtn: (n) => `Exporter JSON (${n})`,
    privacyNote: 'Ne saisissez pas votre nom. Les réponses restent dans ce navigateur (JSON anonyme).',
  },
  workshop: {
    elderBriefing: 'Cadeau pour un aîné — choisissez une salutation respectueuse !',
    peerBriefing: 'Cadeau pour un ami — choisissez une salutation chaleureuse !',
    elderServePrompt: 'Votre invité est un aîné — salutation respectueuse :',
    peerServePrompt: 'Votre invité est un ami — salutation amicale :',
    elderRetryHint: 'Ce cadeau est pour un aîné — essayez une formule respectueuse !',
    peerRetryHint: 'Ce cadeau est pour un ami — essayez une formule plus amicale !',
    hearInVi: 'Écouter en vietnamien',
    hearName: 'Prononcer',
    ordersOnlyNotice: 'Les objets débloqués s’équipent en mode Modelage libre',
    paintHint: 'Choisissez une couleur puis touchez une partie 3D pour la peindre.',
    kneadAction: 'Pétrir et mélanger',
    marblingLabel: 'Marbrage bicolore',
    swirlLabel: 'Angle du tourbillon',
    saveKeepsakeCoinOnce: 'Création sauvegardée ! +15 pièces',
    saveKeepsakeDuplicate: 'Création mise à jour (pièces offertes une fois par modèle).',
    saveKeepsakeError: 'Capture 3D impossible — tournez légèrement la caméra.',
    orderComplete: 'Commande livrée !',
    secondsSuffix: ' s',
  },
  wardrobe: {
    heading: 'Coffre de l’artisan',
    tabs: { shapes: 'Formes', faces: 'Visages', dyes: 'Pâtes', accessories: 'Accessoires', lighting: 'Lumière', finishes: 'Finitions' },
    filters: { all: 'Tout', vietnam: 'Vietnam', world: 'Monde', unlocked: 'Débloqué' },
    selected: 'Équipé',
    lockedCoins: (c) => `${c} pièces`,
    noneOption: 'Aucun',
    lights: { morning: 'Matin doux', golden: 'Crépuscule doré', lantern: 'Nuit des lanternes' },
    finishDefault: 'Pâte naturelle',
    dyeHint: 'Touchez pour mélanger · haut-parleur pour écouter le nom',
  },
  settings: {
    title: 'Réglages du Studio',
    closeAria: 'Fermer les réglages',
    volumeHeading: 'Volume',
    bgmVolume: 'Musique (Đàn tranh)',
    sfxVolume: 'Effets et sifflet tò te',
    voiceVolume: 'Voix',
    graphics: 'Qualité 3D',
    graphicsAuto: 'Auto',
    graphicsHigh: 'Haute',
    graphicsLow: 'Éco batterie',
    reducedMotion: 'Réduire les animations',
    resetOnboarding: 'Revoir le guide en 3 étapes',
    savedNote: 'Les réglages sont enregistrés automatiquement.',
  },
  onboarding: {
    skip: 'Passer',
    next: 'Suivant',
    done: 'C’est parti',
    steps: [
      { title: '1. Touchez l’étal 3D', body: 'Touchez le Plateau pour le défi Carpe (60–90 s) ou Modelage libre pour tout le coffre.' },
      { title: '2. Pétrissez et écoutez', body: 'Les 4 teintures et 22 figurines ont leur prononciation locale et vietnamienne.' },
      { title: '3. Offrez votre Tò He', body: 'Écoutez le sifflet « tò te », téléchargez la carte et laissez un avis rapide.' },
    ],
  },
  loader: { label: 'Installation de l’étal de Tò He…', sublabel: 'Préparation des plateaux de pâte et des carillons' },
  errorBoundary: {
    title: 'L’étal fait une courte pause',
    body: 'Une erreur d’affichage est survenue. Rechargez ou réinitialisez le cache local.',
    reload: 'Recharger l’étal',
    reset: 'Réinitialiser le cache',
  },
  festivals: { default: 'Fête villageoise', tet: 'Nouvel An lunaire', trungthu: 'Mi-Automne', village: 'Pavillon de printemps' },
};

export const STUDIO_UI: Record<UiLang, StudioUiBundle> = {
  vi: VI,
  en: EN,
  ja: JA,
  ko: KO,
  zh: ZH,
  'zh-TW': ZH_TW_UI,
  fr: FR,
  ru: RU_UI,
  de: DE_UI,
  ar: AR_UI,
  es: ES_UI,
  th: TH_UI,
  id: ID_UI,
  pt: PT_UI,
};

export function getStudioUi(lang: StudioLang | string): StudioUiBundle {
  return STUDIO_UI[resolveUiLang(lang)];
}
