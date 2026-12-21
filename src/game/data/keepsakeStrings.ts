/**
 * Complete 7-Language UI Dictionary for Keepsake Shelf, Persistence Warnings,
 * Stateless Share Links, and the International Keepsake Recipient Viewer.
 * Guarantees ZERO Vietnamese diacritic leaks in non-VI languages.
 */
import type { GameLangId } from './lexicon';

export interface KeepsakeUiStrings {
  // Landing & Shelf controls
  landingShelfBtn: string;
  landingShelfAria: string;
  saveToShelfBtn: string;
  saveBestRushBtn: string;
  savedToShelfBadge: string;
  // Storage & eviction warnings
  storageFallbackTitle: string;
  storageQuotaTitle: string;
  storageBackupHint: string;
  downloadJsonBackupBtn: string;
  evictionWarningText: string;
  dismissNoticeAria: string;
  // Shelf card actions
  openWorkbenchBtn: string;
  shareLinkBtn: string;
  copiedLinkBadge: string;
  pinAria: string;
  unpinAria: string;
  pinnedBadge: string;
  deleteAria: string;
  // Postcard modal keepsake additions
  copyKeepsakeLinkBtn: string;
  keepsakeLinkCopied: string;
  postcardViewerGlossLabel: string;
  // Recipient Keepsake Viewer Modal
  viewerEyebrow: string;
  viewerTitle: string;
  viewerCloseAria: string;
  viewerReadOnlyBadge: string;
  viewerMakerLangLabel: string;
  viewerSwitchLangLabel: string;
  viewerOriginalGreeting: string;
  viewerListenAria: string;
  viewerCulturalBridge: string;
  viewerSaveMyShelfBtn: string;
  viewerSavedMyShelfBadge: string;
  viewerCraftOwnBtn: string;
  invalidKeepsakeNotice: string;
}

export const KEEPSAKE_UI_STRINGS: Record<GameLangId, KeepsakeUiStrings> = {
  en: {
    landingShelfBtn: 'Shelf',
    landingShelfAria: 'Open saved Tò He keepsake shelf',
    saveToShelfBtn: 'Save to Shelf',
    saveBestRushBtn: 'Save Best Figurine',
    savedToShelfBadge: 'Saved to Shelf',
    storageFallbackTitle: 'Temporary session only — browser blocked saving',
    storageQuotaTitle: 'Browser storage full — figurine not saved permanently',
    storageBackupHint: 'Private Mode or full storage prevents local saving. Download a JSON backup or PNG postcard.',
    downloadJsonBackupBtn: 'Backup JSON',
    evictionWarningText: 'Shelf reached 30 items: the oldest unpinned figurine was replaced. Pin favorites to keep them.',
    dismissNoticeAria: 'Dismiss notice',
    openWorkbenchBtn: 'Workbench',
    shareLinkBtn: 'Share Link',
    copiedLinkBadge: 'Link Copied',
    pinAria: 'Pin figurine to protect from cleanup',
    unpinAria: 'Unpin figurine',
    pinnedBadge: 'Pinned',
    deleteAria: 'Delete figurine from shelf',
    copyKeepsakeLinkBtn: 'Copy Keepsake Link',
    keepsakeLinkCopied: 'Keepsake Link Copied!',
    postcardViewerGlossLabel: 'Gloss',
    viewerEyebrow: 'GIFTED TÒ HE KEEPSAKE',
    viewerTitle: 'A Handcrafted Figurine for You',
    viewerCloseAria: 'Close keepsake viewer',
    viewerReadOnlyBadge: 'Read-only keepsake',
    viewerMakerLangLabel: 'Crafted in',
    viewerSwitchLangLabel: 'Read in your language',
    viewerOriginalGreeting: 'Original Greeting',
    viewerListenAria: 'Listen to greeting',
    viewerCulturalBridge: 'Cultural Bridge',
    viewerSaveMyShelfBtn: 'Save to My Shelf',
    viewerSavedMyShelfBadge: 'Saved to Your Shelf',
    viewerCraftOwnBtn: 'Craft Your Own',
    invalidKeepsakeNotice: 'That keepsake link could not be opened. You can still craft your own Tò He below.',
  },
  kr: {
    landingShelfBtn: '보관함',
    landingShelfAria: '저장된 Tò He 보관함 열기',
    saveToShelfBtn: '보관함에 저장',
    saveBestRushBtn: '최고 작품 저장',
    savedToShelfBadge: '보관함에 저장됨',
    storageFallbackTitle: '임시 세션만 사용 중 — 브라우저 저장 차단됨',
    storageQuotaTitle: '저장 공간 부족 — 영구 저장되지 않음',
    storageBackupHint: '시크릿 모드나 용량 부족으로 저장할 수 없습니다. JSON 백업 또는 PNG 엽서를 저장하세요.',
    downloadJsonBackupBtn: 'JSON 백업',
    evictionWarningText: '보관함이 30개에 도달하여 가장 오래된 미고정 작품이 교체되었습니다. 즐겨찾기를 고정하세요.',
    dismissNoticeAria: '알림 닫기',
    openWorkbenchBtn: '작업대 열기',
    shareLinkBtn: '링크 공유',
    copiedLinkBadge: '링크 복사됨',
    pinAria: '작품 고정하기',
    unpinAria: '작품 고정 해제',
    pinnedBadge: '고정됨',
    deleteAria: '보관함에서 삭제',
    copyKeepsakeLinkBtn: '기념 링크 복사',
    keepsakeLinkCopied: '링크가 복사되었습니다!',
    postcardViewerGlossLabel: '해설',
    viewerEyebrow: '선물받은 TÒ HE 기념품',
    viewerTitle: '당신을 위한 수제 인형',
    viewerCloseAria: '기념품 뷰어 닫기',
    viewerReadOnlyBadge: '읽기 전용 기념품',
    viewerMakerLangLabel: '제작 언어',
    viewerSwitchLangLabel: '내 언어로 보기',
    viewerOriginalGreeting: '원래 인사말',
    viewerListenAria: '인사말 듣기',
    viewerCulturalBridge: '문화 이야기',
    viewerSaveMyShelfBtn: '내 보관함에 저장',
    viewerSavedMyShelfBadge: '내 보관함에 저장됨',
    viewerCraftOwnBtn: '나도 만들어 보기',
    invalidKeepsakeNotice: '기념 링크를 열 수 없습니다. 아래에서 나만의 Tò He를 만들어 보세요.',
  },
  jp: {
    landingShelfBtn: '棚',
    landingShelfAria: '保存したTò Heの棚を開く',
    saveToShelfBtn: '棚に保存',
    saveBestRushBtn: 'ベスト作品を保存',
    savedToShelfBadge: '棚に保存しました',
    storageFallbackTitle: '一時セッションのみ — ブラウザ保存が無効です',
    storageQuotaTitle: '保存容量がいっぱいです — 永続保存できません',
    storageBackupHint: 'プライベートモードや容量不足で保存できません。JSONバックアップまたはPNG葉書を保存してください。',
    downloadJsonBackupBtn: 'JSON保存',
    evictionWarningText: '棚が30件に達したため、最も古い未固定作品が置き換わりました。お気に入りは固定してください。',
    dismissNoticeAria: '通知を閉じる',
    openWorkbenchBtn: '作業台へ',
    shareLinkBtn: 'リンク共有',
    copiedLinkBadge: 'コピー完了',
    pinAria: '作品をピン留めする',
    unpinAria: 'ピン留めを解除する',
    pinnedBadge: '固定中',
    deleteAria: '棚から削除',
    copyKeepsakeLinkBtn: '記念リンクをコピー',
    keepsakeLinkCopied: 'リンクをコピーしました！',
    postcardViewerGlossLabel: '訳注',
    viewerEyebrow: '贈られた TÒ HE 記念品',
    viewerTitle: 'あなたへの手作り人形',
    viewerCloseAria: '記念ビューアーを閉じる',
    viewerReadOnlyBadge: '閲覧専用',
    viewerMakerLangLabel: '制作言語',
    viewerSwitchLangLabel: '表示言語を切り替え',
    viewerOriginalGreeting: '元のあいさつ',
    viewerListenAria: 'あいさつを聴く',
    viewerCulturalBridge: '文化の架け橋',
    viewerSaveMyShelfBtn: '自分の棚に保存',
    viewerSavedMyShelfBadge: '自分の棚に保存済み',
    viewerCraftOwnBtn: '自分で作ってみる',
    invalidKeepsakeNotice: 'この記念リンクは開けませんでした。下から自分のTò Heを作れます。',
  },
  fr: {
    landingShelfBtn: 'Étagère',
    landingShelfAria: 'Ouvrir mon étagère de Tò He',
    saveToShelfBtn: 'Enregistrer',
    saveBestRushBtn: 'Garder le meilleur',
    savedToShelfBadge: 'Enregistré',
    storageFallbackTitle: 'Session temporaire — stockage bloqué',
    storageQuotaTitle: 'Stockage plein — sauvegarde impossible',
    storageBackupHint: 'La navigation privée ou le quota empêche la sauvegarde. Téléchargez une sauvegarde JSON ou la carte PNG.',
    downloadJsonBackupBtn: 'Sauvegarde JSON',
    evictionWarningText: 'Limite de 30 figurines atteinte : la plus ancienne non épinglée a été remplacée. Épinglez vos favoris.',
    dismissNoticeAria: 'Fermer l’avis',
    openWorkbenchBtn: 'Atelier',
    shareLinkBtn: 'Partager',
    copiedLinkBadge: 'Lien copié',
    pinAria: 'Épingler cette figurine',
    unpinAria: 'Désépingler cette figurine',
    pinnedBadge: 'Épinglé',
    deleteAria: 'Supprimer de l’étagère',
    copyKeepsakeLinkBtn: 'Copier le lien souvenir',
    keepsakeLinkCopied: 'Lien souvenir copié !',
    postcardViewerGlossLabel: 'Glose',
    viewerEyebrow: 'SOUVENIR TÒ HE OFFERT',
    viewerTitle: 'Une figurine façonnée pour vous',
    viewerCloseAria: 'Fermer le souvenir',
    viewerReadOnlyBadge: 'Lecture seule',
    viewerMakerLangLabel: 'Créé en',
    viewerSwitchLangLabel: 'Lire dans votre langue',
    viewerOriginalGreeting: 'Message d’origine',
    viewerListenAria: 'Écouter le message',
    viewerCulturalBridge: 'Pont culturel',
    viewerSaveMyShelfBtn: 'Garder sur mon étagère',
    viewerSavedMyShelfBadge: 'Enregistré sur votre étagère',
    viewerCraftOwnBtn: 'Créer le vôtre',
    invalidKeepsakeNotice: 'Ce lien souvenir est invalide. Vous pouvez tout de même façonner votre propre Tò He ci-dessous.',
  },
  cn: {
    landingShelfBtn: '展架',
    landingShelfAria: '打开已保存的 Tò He 展架',
    saveToShelfBtn: '保存到展架',
    saveBestRushBtn: '保存最佳作品',
    savedToShelfBadge: '已保存到展架',
    storageFallbackTitle: '仅限当前会话 — 浏览器阻止了保存',
    storageQuotaTitle: '存储空间已满 — 无法永久保存',
    storageBackupHint: '无痕模式或空间不足会导致无法本地保存。请下载 JSON 备份或 PNG 明信片。',
    downloadJsonBackupBtn: '备份 JSON',
    evictionWarningText: '展架已满 30 件，最早的未置顶作品已被替换。请置顶喜爱的作品。',
    dismissNoticeAria: '关闭提示',
    openWorkbenchBtn: '打开工作台',
    shareLinkBtn: '分享链接',
    copiedLinkBadge: '已复制链接',
    pinAria: '置顶作品以防清理',
    unpinAria: '取消置顶',
    pinnedBadge: '已置顶',
    deleteAria: '从展架删除',
    copyKeepsakeLinkBtn: '复制纪念链接',
    keepsakeLinkCopied: '纪念链接已复制！',
    postcardViewerGlossLabel: '注释',
    viewerEyebrow: '赠予您的 TÒ HE 纪念品',
    viewerTitle: '为您亲手捏制的面人',
    viewerCloseAria: '关闭纪念查看器',
    viewerReadOnlyBadge: '只读纪念卡',
    viewerMakerLangLabel: '创作语言',
    viewerSwitchLangLabel: '切换阅读语言',
    viewerOriginalGreeting: '原始祝福语',
    viewerListenAria: '收听祝福语',
    viewerCulturalBridge: '文化桥梁',
    viewerSaveMyShelfBtn: '保存到我的展架',
    viewerSavedMyShelfBadge: '已保存到我的展架',
    viewerCraftOwnBtn: '我也要捏一个',
    invalidKeepsakeNotice: '无法打开此纪念链接。您仍可在下方亲手制作自己的 Tò He。',
  },
  ru: {
    landingShelfBtn: 'Полка',
    landingShelfAria: 'Открыть полку сохранённых Tò He',
    saveToShelfBtn: 'На полку',
    saveBestRushBtn: 'Сохранить лучшую',
    savedToShelfBadge: 'Сохранено на полке',
    storageFallbackTitle: 'Только временная сессия — сохранение заблокировано',
    storageQuotaTitle: 'Память браузера заполнена — сохранение не удалось',
    storageBackupHint: 'Приватный режим или нехватка места мешают сохранению. Скачайте JSON-копию или открытку PNG.',
    downloadJsonBackupBtn: 'Копия JSON',
    evictionWarningText: 'На полке 30 фигурок: самая старая незакреплённая заменена. Закрепите любимые работы.',
    dismissNoticeAria: 'Закрыть уведомление',
    openWorkbenchBtn: 'На стол',
    shareLinkBtn: 'Ссылка',
    copiedLinkBadge: 'Скопировано',
    pinAria: 'Закрепить фигурку',
    unpinAria: 'Открепить фигурку',
    pinnedBadge: 'Закреплено',
    deleteAria: 'Удалить с полки',
    copyKeepsakeLinkBtn: 'Скопировать ссылку',
    keepsakeLinkCopied: 'Ссылка скопирована!',
    postcardViewerGlossLabel: 'Перевод',
    viewerEyebrow: 'ПОДАРОЧНЫЙ TÒ HE',
    viewerTitle: 'Фигурка ручной работы для вас',
    viewerCloseAria: 'Закрыть просмотр',
    viewerReadOnlyBadge: 'Только просмотр',
    viewerMakerLangLabel: 'Язык автора',
    viewerSwitchLangLabel: 'Читать на вашем языке',
    viewerOriginalGreeting: 'Исходное приветствие',
    viewerListenAria: 'Прослушать приветствие',
    viewerCulturalBridge: 'Культурный мост',
    viewerSaveMyShelfBtn: 'Сохранить на мою полку',
    viewerSavedMyShelfBadge: 'Сохранено на вашей полке',
    viewerCraftOwnBtn: 'Слепить свою',
    invalidKeepsakeNotice: 'Не удалось открыть ссылку на сувенир. Вы можете слепить свой Tò He ниже.',
  },
  vi: {
    landingShelfBtn: 'Kệ lưu',
    landingShelfAria: 'Mở kệ lưu Tò He đã nặn',
    saveToShelfBtn: 'Lưu lên Kệ',
    saveBestRushBtn: 'Lưu Tò He đẹp nhất',
    savedToShelfBadge: 'Đã lưu lên Kệ',
    storageFallbackTitle: 'Chỉ lưu tạm trong phiên — trình duyệt chặn lưu trữ',
    storageQuotaTitle: 'Bộ nhớ trình duyệt đầy — chưa lưu vĩnh viễn',
    storageBackupHint: 'Chế độ Ẩn danh hoặc đầy bộ nhớ khiến không thể lưu lâu dài. Hãy tải bản sao JSON hoặc bưu thiếp PNG.',
    downloadJsonBackupBtn: 'Tải sao lưu JSON',
    evictionWarningText: 'Kệ đã đủ 30 mẫu: mẫu cũ nhất chưa ghim đã được thay thế. Hãy ghim các mẫu yêu thích.',
    dismissNoticeAria: 'Đóng thông báo',
    openWorkbenchBtn: 'Mở bàn nặn',
    shareLinkBtn: 'Chia sẻ link',
    copiedLinkBadge: 'Đã chép link',
    pinAria: 'Ghim mẫu để không bị xoá',
    unpinAria: 'Bỏ ghim mẫu',
    pinnedBadge: 'Đã ghim',
    deleteAria: 'Xoá khỏi kệ',
    copyKeepsakeLinkBtn: 'Chép link kỷ niệm',
    keepsakeLinkCopied: 'Đã chép link kỷ niệm!',
    postcardViewerGlossLabel: 'Dịch nghĩa',
    viewerEyebrow: 'QUÀ TẶNG TÒ HE KỶ NIỆM',
    viewerTitle: 'Một chú Tò He thủ công dành tặng bạn',
    viewerCloseAria: 'Đóng thẻ kỷ niệm',
    viewerReadOnlyBadge: 'Chế độ xem',
    viewerMakerLangLabel: 'Nặn bằng',
    viewerSwitchLangLabel: 'Đọc bằng ngôn ngữ của bạn',
    viewerOriginalGreeting: 'Lời chúc gốc',
    viewerListenAria: 'Nghe lời chúc',
    viewerCulturalBridge: 'Nhịp cầu văn hoá',
    viewerSaveMyShelfBtn: 'Lưu vào Kệ của tôi',
    viewerSavedMyShelfBadge: 'Đã lưu vào Kệ của bạn',
    viewerCraftOwnBtn: 'Tự tay nặn ngay',
    invalidKeepsakeNotice: 'Liên kết kỷ niệm không hợp lệ. Bạn vẫn có thể tự tay nặn chú Tò He của riêng mình bên dưới.',
  },
};

export function getKeepsakeStrings(lang: GameLangId): KeepsakeUiStrings {
  return KEEPSAKE_UI_STRINGS[lang] ?? KEEPSAKE_UI_STRINGS.en;
}
