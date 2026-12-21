/**
 * Bilingual 1-tap VI <-> EN UI dictionary for Global Tò He Atelier.
 * Kept short, warm, and immediately clear for 7–11-year-old kids and Festival international guests.
 */

export type Locale = 'vi' | 'en';

export interface AtelierCopy {
  brandSub: string;
  modeOrders: string;
  modeFree: string;
  modeStageExpress: string;
  passportBtn: string;
  musicOn: string;
  musicOff: string;
  helpTourBtn: string;
  menuLabel: string;
  navStageWall: string;
  navStudyLab: string;
  steps: readonly [string, string, string, string];
  step1Title: string;
  step1Cta: string;
  step2Title: string;
  step2Hint: string;
  step2AutoBtn: string;
  step2NextCta: string;
  step2BlendReady: string;
  step3Title: string;
  step3Hint: string;
  step3TabShape: string;
  step3TabFace: string;
  step3TabAcc: string;
  step3TabComb: string;
  step3AutoCarve: string;
  step3UndoGroove: string;
  step3WidthLabel: string;
  step3NextCta: string;
  step4Title: string;
  step4Hint: string;
  step4RetryBanner: string;
  step4SuccessTitle: string;
  step4NextGuest: string;
  step4SavePostcard: string;
  freeModeHeader: string;
  freeModeSub: string;
  freeSavePostcard: string;
  freePlantStage: string;
  freeRandomize: string;
  stageExpressBadge: string;
  stageExpressSub: string;
  stageFlickHint: string;
  stagePlantBtn: string;
  stagePlantedTitle: string;
  stagePlantedSub: string;
  stagePlantAnother: string;
  ticketLabel: string;
  ticketColor: string;
  ticketShape: string;
  ticketAcc: string;
  rolePeer: string;
  roleElder: string;
  listenBtn: string;
  listenViBtn: string;
  pigmentPick2: string;
  postcardTitle: string;
  postcardShareBtn: string;
  postcardDownloadBtn: string;
  postcardIosTip: string;
  postcardClose: string;
  passportTitle: string;
  passportPhrasesTab: string;
  passportShelfTab: string;
  passportPigmentsTab: string;
  passportEmptyPhrases: string;
  passportEmptyShelf: string;
  stagePageTitle: string;
  stagePageSub: string;
  stageScanPrompt: string;
  stageDemoBurst: string;
  stageNewWall: string;
  stageClearTray: string;
  stageBackToGame: string;
  stageSoundOn: string;
  stageSoundOff: string;
  stageCountUnit: string;
  stageOfflineBadge: string;
  stageLiveBadge: string;
  whistleBtn: string;
  tierLabels: {
    blunt: string;
    friendly: string;
    respectful: string;
  };
}

const VI_COPY: AtelierCopy = {
  brandSub: 'Tiệm Tò He Toàn Cầu',
  modeOrders: 'Đón Khách',
  modeFree: 'Nặn Tự Do',
  modeStageExpress: 'Cắm Mẹt Hội Trường',
  passportBtn: 'Hộ Chiếu',
  musicOn: 'Đàn Tranh: Bật',
  musicOff: 'Đàn Tranh: Tắt',
  helpTourBtn: 'Xem lại hướng dẫn',
  menuLabel: 'Thêm',
  navStageWall: 'Mẹt Tò He Hội Trường (/stage)',
  navStudyLab: 'Phòng Học Ngôn Ngữ (/study)',
  steps: ['1. Nghe Khách', '2. Pha & Nhào', '3. Nặn & Khắc', '4. Trao Tò He'],
  step1Title: 'Khách mới ghé tiệm Tò He!',
  step1Cta: 'Bắt đầu pha bột màu',
  step2Title: 'Chọn 2 viên màu thảo mộc & xoay nhào bột',
  step2Hint: 'Chạm và xoay tròn trên khối bột nếp để hòa sắc màu tự nhiên!',
  step2AutoBtn: 'Nhào nhanh',
  step2NextCta: 'Lên hình Tò He',
  step2BlendReady: 'Bột đã mịn dẻo!',
  step3Title: 'Tạo hình Tò He & khắc lược tre',
  step3Hint: 'Chọn dáng, biểu cảm, phụ kiện hoặc quẹt lược tre trực tiếp lên bột!',
  step3TabShape: 'Tạo hình',
  step3TabFace: 'Biểu cảm',
  step3TabAcc: 'Phụ kiện',
  step3TabComb: 'Lược tre',
  step3AutoCarve: 'Khắc họa tiết mẫu',
  step3UndoGroove: 'Hoàn tác nét khắc',
  step3WidthLabel: 'Độ tròn mũm mĩm',
  step3NextCta: 'Trao tặng khách',
  step4Title: 'Chọn lời chào phù hợp để trao Tò He',
  step4Hint: 'Hãy nhìn xem vị khách là bạn cùng tuổi hay thầy cô lớn tuổi nhé!',
  step4RetryBanner: 'Thử chọn lời chào khác nhé!',
  step4SuccessTitle: 'Tò te! Khách thích mê món quà của bạn!',
  step4NextGuest: 'Đón khách tiếp theo',
  step4SavePostcard: 'Lưu Bưu Thiếp PNG',
  freeModeHeader: 'Xưởng Nặn Tò He Tự Do',
  freeModeSub: 'Tự pha màu thực vật, khắc lược tre và lưu bưu thiếp song ngữ!',
  freeSavePostcard: 'Xuất Bưu Thiếp',
  freePlantStage: 'Cắm lên Mẹt Hội Trường',
  freeRandomize: 'Gợi ý ngẫu nhiên',
  stageExpressBadge: 'Mẹt Hội Trường',
  stageExpressSub: 'Nặn nhanh trong 20 giây rồi vuốt lên để cắm tò he lên màn chiếu!',
  stageFlickHint: 'Vuốt mạnh lên trên hoặc bấm nút để cắm lên Mẹt!',
  stagePlantBtn: 'Cắm lên Mẹt Hội Trường',
  stagePlantedTitle: 'Đã cắm Tò He lên Mẹt Hội Trường!',
  stagePlantedSub: 'Hãy nhìn lên màn chiếu lớn — tác phẩm của bạn đang đáp xuống mẹt tre!',
  stagePlantAnother: 'Nặn thêm que nữa',
  ticketLabel: 'Đơn khách đặt',
  ticketColor: 'Màu bột',
  ticketShape: 'Tạo hình',
  ticketAcc: 'Phụ kiện',
  rolePeer: 'Bạn cùng tuổi',
  roleElder: 'Tiền bối / Thầy cô',
  listenBtn: 'Nghe giọng bản ngữ',
  listenViBtn: 'Nghe tiếng Việt',
  pigmentPick2: 'Chạm chọn 2 viên bột màu tự nhiên:',
  postcardTitle: 'Bưu Thiếp Kỷ Niệm Tò He Craft',
  postcardShareBtn: 'Chia sẻ / Lưu ảnh',
  postcardDownloadBtn: 'Tải PNG về máy',
  postcardIosTip: 'Trên iPhone/iPad: có thể nhấn giữ trực tiếp vào ảnh để lưu vào Photos.',
  postcardClose: 'Đóng',
  passportTitle: 'Hộ Chiếu Làng Nghề & 6 Ngôn Ngữ',
  passportPhrasesTab: 'Câu Giao Tiếp',
  passportShelfTab: 'Kệ Tò He',
  passportPigmentsTab: '5 Màu Thảo Mộc',
  passportEmptyPhrases: 'Hoàn thành vị khách đầu tiên để mở khóa câu giao tiếp bản ngữ!',
  passportEmptyShelf: 'Chưa có tượng nào trên kệ — hãy nặn và lưu kiệt tác đầu tiên!',
  stagePageTitle: 'Mẹt Tò He Hội Trường',
  stagePageSub: 'Quét mã QR trên điện thoại · Nặn 20 giây · Vuốt lên để cắm vào Mẹt chung',
  stageScanPrompt: 'Quét để nặn cùng hội trường',
  stageDemoBurst: 'Thả mẫu diễn tập',
  stageNewWall: 'Mã Mẹt mới',
  stageClearTray: 'Dọn Mẹt',
  stageBackToGame: 'Về Tiệm Tò He',
  stageSoundOn: 'Nhạc đón: Bật',
  stageSoundOff: 'Nhạc đón: Tắt',
  stageCountUnit: 'que tò he',
  stageOfflineBadge: 'Đồng bộ cục bộ',
  stageLiveBadge: 'Trực tiếp D1',
  whistleBtn: 'Thổi còi tò te',
  tierLabels: {
    blunt: 'Hơi cộc lốc',
    friendly: 'Thân thiện',
    respectful: 'Kính trọng',
  },
};

const EN_COPY: AtelierCopy = {
  brandSub: 'Global Tò He Atelier',
  modeOrders: 'Guest Orders',
  modeFree: 'Free Atelier',
  modeStageExpress: 'Live Stage Tray',
  passportBtn: 'Passport',
  musicOn: 'Folk Music: On',
  musicOff: 'Folk Music: Off',
  helpTourBtn: 'Replay Walkthrough',
  menuLabel: 'More',
  navStageWall: 'Live Stage Bamboo Tray (/stage)',
  navStudyLab: 'Language Study Lab (/study)',
  steps: ['1. Meet Guest', '2. Mix & Knead', '3. Sculpt & Carve', '4. Greet & Gift'],
  step1Title: 'A new guest visits your Tò He stall!',
  step1Cta: 'Start Mixing Clay',
  step2Title: 'Pick 2 botanical rice-dough dyes & swirl-knead',
  step2Hint: 'Drag in circles over the rice dough to blend the natural pigments!',
  step2AutoBtn: 'Quick Knead',
  step2NextCta: 'Shape Figurine',
  step2BlendReady: 'Silky smooth dough!',
  step3Title: 'Sculpt your Tò He & carve with bamboo comb',
  step3Hint: 'Pick shape, expression, cultural accessory, or swipe comb lines onto the clay!',
  step3TabShape: 'Shape',
  step3TabFace: 'Face',
  step3TabAcc: 'Accessory',
  step3TabComb: 'Comb',
  step3AutoCarve: 'Auto-Carve Pattern',
  step3UndoGroove: 'Undo Stroke',
  step3WidthLabel: 'Clay Plumpness',
  step3NextCta: 'Hand Over Gift',
  step4Title: 'Choose the right greeting for your guest',
  step4Hint: 'Notice whether your guest is a same-age peer or a respected elder!',
  step4RetryBanner: 'Almost! Try another greeting tone!',
  step4SuccessTitle: 'Tò te! Your guest loves the figurine!',
  step4NextGuest: 'Welcome Next Guest',
  step4SavePostcard: 'Save PNG Postcard',
  freeModeHeader: 'Free Folk Clay Atelier',
  freeModeSub: 'Mix natural plant dyes freely, carve patterns & export a bilingual postcard!',
  freeSavePostcard: 'Export Postcard',
  freePlantStage: 'Plant on Stage Tray',
  freeRandomize: 'Surprise Me',
  stageExpressBadge: 'Live Stage Tray',
  stageExpressSub: 'Sculpt in 20 seconds and flick upward to plant your Tò He on the big screen!',
  stageFlickHint: 'Flick upward on the clay or tap below to launch!',
  stagePlantBtn: 'Plant on Stage Tray',
  stagePlantedTitle: 'Planted on the Auditorium Bamboo Tray!',
  stagePlantedSub: 'Look up at the projector screen — your figurine is landing live!',
  stagePlantAnother: 'Sculpt Another One',
  ticketLabel: 'Guest Order',
  ticketColor: 'Clay Dye',
  ticketShape: 'Form',
  ticketAcc: 'Accessory',
  rolePeer: 'Same-age Peer',
  roleElder: 'Elder / Mentor',
  listenBtn: 'Hear Native Voice',
  listenViBtn: 'Hear Vietnamese',
  pigmentPick2: 'Tap 2 botanical natural pigment balls:',
  postcardTitle: 'Tò He Craft Souvenir Postcard',
  postcardShareBtn: 'Share / Save Image',
  postcardDownloadBtn: 'Download PNG',
  postcardIosTip: 'On iPhone/iPad: you can also press and hold the card above to save to Photos.',
  postcardClose: 'Close',
  passportTitle: 'Craft & 6-Language Passport',
  passportPhrasesTab: 'Phrases',
  passportShelfTab: 'My Shelf',
  passportPigmentsTab: '5 Plant Dyes',
  passportEmptyPhrases: 'Serve your first guest to unlock their native cultural phrase!',
  passportEmptyShelf: 'Your bamboo shelf is waiting — sculpt and save your first figurine!',
  stagePageTitle: 'Auditorium Tò He Bamboo Tray',
  stagePageSub: 'Scan QR on your phone · Sculpt in 20s · Flick up to plant live',
  stageScanPrompt: 'Scan to sculpt with the hall',
  stageDemoBurst: 'Demo Burst',
  stageNewWall: 'New Wall Code',
  stageClearTray: 'Clear Tray',
  stageBackToGame: 'Back to Atelier',
  stageSoundOn: 'PA Chime: On',
  stageSoundOff: 'PA Chime: Off',
  stageCountUnit: 'figurines',
  stageOfflineBadge: 'Local Sync',
  stageLiveBadge: 'Live D1 Relay',
  whistleBtn: 'Blow Whistle',
  tierLabels: {
    blunt: 'Too Blunt',
    friendly: 'Friendly Peer',
    respectful: 'Respectful Elder',
  },
};

export function getAtelierCopy(locale: Locale): AtelierCopy {
  return locale === 'en' ? EN_COPY : VI_COPY;
}
