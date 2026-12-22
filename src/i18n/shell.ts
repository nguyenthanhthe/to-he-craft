/**
 * 7-Language Dictionary for Shared Shell, Navigation, Sound Control, and UI Primitives.
 */
import type { GameLangId } from '@/game/data/lexicon';

export interface ShellCopy {
  navAria: string;
  navHome: string;
  navStage: string;
  navStudy: string;
  navAccount: string;
  navProfiles: string;
  backToLobby: string;
  roomTitleTooltip: string;
  roomBadgeFull: (pin: string) => string;
  roomQrFull: string;
  roomQrShort: string;
  closeLabel: string;
  meterNeedsWork: string;
  meterGood: string;
  meterSteady: string;
  sealDefault: string;
  sound: {
    eqAriaMuted: string;
    eqAriaUnmuted: (pct: number) => string;
    eqTitle: (pct: number, muted: boolean) => string;
    muteTitleMuted: string;
    muteTitleUnmuted: string;
    muteAriaMuted: string;
    muteAriaUnmuted: string;
    dialogAria: string;
    heading: string;
    sliderAria: string;
    statusMuted: string;
    statusUnmuted: string;
    caption: string;
  };
}

const EN: ShellCopy = {
  navAria: 'Main navigation',
  navHome: 'Tò He Studio',
  navStage: 'Stage Tray',
  navStudy: 'Study Lab',
  navAccount: 'Account',
  navProfiles: 'Profiles',
  backToLobby: 'Back to Lobby',
  roomTitleTooltip: 'Open live classroom room via PIN & QR',
  roomBadgeFull: (pin) => `Room #${pin}`,
  roomQrFull: 'QR Classroom',
  roomQrShort: 'QR Room',
  closeLabel: 'Close',
  meterNeedsWork: 'Needs adjustment',
  meterGood: 'Good',
  meterSteady: 'Steady',
  sealDefault: 'Sculpted',
  sound: {
    eqAriaMuted: 'Sound muted — open volume controls',
    eqAriaUnmuted: (pct) => `Volume ${pct}% — open volume controls`,
    eqTitle: (pct, muted) => `Volume ${pct}%${muted ? ' (muted)' : ''}`,
    muteTitleMuted: 'Unmute Tò He tactile sound',
    muteTitleUnmuted: 'Mute sound',
    muteAriaMuted: 'Unmute sound',
    muteAriaUnmuted: 'Mute sound',
    dialogAria: 'Adjust tactile audio volume',
    heading: 'Tò He Tactile Sound',
    sliderAria: 'Volume',
    statusMuted: 'Sound is muted',
    statusUnmuted: 'Sound is on',
    caption: 'Ceramic, bamboo & chime earcons — your preference is remembered on this device.',
  },
};

const KR: ShellCopy = {
  navAria: '기본 탐색',
  navHome: 'Tò He 공방',
  navStage: '강당 쟁반',
  navStudy: '학습실',
  navAccount: '계정',
  navProfiles: '프로필',
  backToLobby: '로비로',
  roomTitleTooltip: 'PIN 및 QR로 실시간 교실 열기',
  roomBadgeFull: (pin) => `교실 #${pin}`,
  roomQrFull: 'QR 교실',
  roomQrShort: 'QR 방',
  closeLabel: '닫기',
  meterNeedsWork: '조정 필요',
  meterGood: '좋음',
  meterSteady: '안정적',
  sealDefault: '완성됨',
  sound: {
    eqAriaMuted: '음소거됨 — 볼륨 조절 열기',
    eqAriaUnmuted: (pct) => `볼륨 ${pct}% — 볼륨 조절 열기`,
    eqTitle: (pct, muted) => `볼륨 ${pct}%${muted ? ' (음소거)' : ''}`,
    muteTitleMuted: 'Tò He 촉각 효과음 켜기',
    muteTitleUnmuted: '음소거',
    muteAriaMuted: '소리 켜기',
    muteAriaUnmuted: '소리 끄기',
    dialogAria: '촉각 효과음 볼륨 조절',
    heading: 'Tò He 촉각 사운드',
    sliderAria: '볼륨',
    statusMuted: '소리가 꺼져 있습니다',
    statusUnmuted: '소리가 켜져 있습니다',
    caption: '도자기·대나무·종소리 효과음 설정이 이 기기에 저장됩니다.',
  },
};

const JP: ShellCopy = {
  navAria: 'メインナビゲーション',
  navHome: 'Tò He 工房',
  navStage: '講堂トレイ',
  navStudy: '学習ラボ',
  navAccount: 'アカウント',
  navProfiles: 'プロフィール',
  backToLobby: 'ロビーへ',
  roomTitleTooltip: 'PIN・QRコードでライブ教室を開く',
  roomBadgeFull: (pin) => `教室 #${pin}`,
  roomQrFull: 'QR教室',
  roomQrShort: 'QR室',
  closeLabel: '閉じる',
  meterNeedsWork: '要調整',
  meterGood: '良好',
  meterSteady: '安定',
  sealDefault: '完成',
  sound: {
    eqAriaMuted: 'ミュート中 — 音量設定を開く',
    eqAriaUnmuted: (pct) => `音量 ${pct}% — 音量設定を開く`,
    eqTitle: (pct, muted) => `音量 ${pct}%${muted ? '（ミュート）' : ''}`,
    muteTitleMuted: 'Tò He 効果音をオンにする',
    muteTitleUnmuted: 'ミュート',
    muteAriaMuted: '音声オン',
    muteAriaUnmuted: '音声オフ',
    dialogAria: '触覚サウンド音量を調整',
    heading: 'Tò He 触覚サウンド',
    sliderAria: '音量',
    statusMuted: 'サウンドはオフです',
    statusUnmuted: 'サウンドはオンです',
    caption: '陶磁器・竹・鐘の音色設定はこの端末に保存されます。',
  },
};

const FR: ShellCopy = {
  navAria: 'Navigation principale',
  navHome: 'Atelier Tò He',
  navStage: 'Plateau Scène',
  navStudy: 'Labo d’Étude',
  navAccount: 'Compte',
  navProfiles: 'Profils',
  backToLobby: 'Retour accueil',
  roomTitleTooltip: 'Ouvrir une salle de classe en direct par PIN & QR',
  roomBadgeFull: (pin) => `Salle #${pin}`,
  roomQrFull: 'Salle QR',
  roomQrShort: 'QR',
  closeLabel: 'Fermer',
  meterNeedsWork: 'À ajuster',
  meterGood: 'Bien',
  meterSteady: 'Stable',
  sealDefault: 'Sculpté',
  sound: {
    eqAriaMuted: 'Son coupé — ouvrir le volume',
    eqAriaUnmuted: (pct) => `Volume ${pct} % — ouvrir le volume`,
    eqTitle: (pct, muted) => `Volume ${pct} %${muted ? ' (muet)' : ''}`,
    muteTitleMuted: 'Réactiver le son tactile Tò He',
    muteTitleUnmuted: 'Couper le son',
    muteAriaMuted: 'Activer le son',
    muteAriaUnmuted: 'Couper le son',
    dialogAria: 'Régler le volume sonore tactile',
    heading: 'Son tactile Tò He',
    sliderAria: 'Volume',
    statusMuted: 'Le son est coupé',
    statusUnmuted: 'Le son est activé',
    caption: 'Sons de céramique, bambou et carillon mémorisés sur cet appareil.',
  },
};

const CN: ShellCopy = {
  navAria: '主导航',
  navHome: 'Tò He 工坊',
  navStage: '礼堂竹盘',
  navStudy: '学习室',
  navAccount: '账户',
  navProfiles: '档案',
  backToLobby: '返回大厅',
  roomTitleTooltip: '通过 PIN 码与二维码打开实时课堂',
  roomBadgeFull: (pin) => `课堂 #${pin}`,
  roomQrFull: '扫码课堂',
  roomQrShort: '课堂码',
  closeLabel: '关闭',
  meterNeedsWork: '需调整',
  meterGood: '良好',
  meterSteady: '稳定',
  sealDefault: '已捏塑',
  sound: {
    eqAriaMuted: '已静音 — 打开音量设置',
    eqAriaUnmuted: (pct) => `音量 ${pct}% — 打开音量设置`,
    eqTitle: (pct, muted) => `音量 ${pct}%${muted ? '（已静音）' : ''}`,
    muteTitleMuted: '开启 Tò He 触感音效',
    muteTitleUnmuted: '静音',
    muteAriaMuted: '开启声音',
    muteAriaUnmuted: '关闭声音',
    dialogAria: '调节触感反馈音量',
    heading: 'Tò He 触感音效',
    sliderAria: '音量',
    statusMuted: '声音已静音',
    statusUnmuted: '声音已开启',
    caption: '陶瓷、竹木与钟磬提示音，本设备会自动记住你的设置。',
  },
};

const RU: ShellCopy = {
  navAria: 'Основная навигация',
  navHome: 'Мастерская Tò He',
  navStage: 'Поднос зала',
  navStudy: 'Учебный зал',
  navAccount: 'Аккаунт',
  navProfiles: 'Профили',
  backToLobby: 'В лобби',
  roomTitleTooltip: 'Открыть классную комнату по PIN и QR',
  roomBadgeFull: (pin) => `Комната #${pin}`,
  roomQrFull: 'QR-класс',
  roomQrShort: 'QR',
  closeLabel: 'Закрыть',
  meterNeedsWork: 'Нужна правка',
  meterGood: 'Хорошо',
  meterSteady: 'Стабильно',
  sealDefault: 'Готово',
  sound: {
    eqAriaMuted: 'Звук выключен — открыть громкость',
    eqAriaUnmuted: (pct) => `Громкость ${pct}% — открыть настройки`,
    eqTitle: (pct, muted) => `Громкость ${pct}%${muted ? ' (без звука)' : ''}`,
    muteTitleMuted: 'Включить тактильный звук Tò He',
    muteTitleUnmuted: 'Выключить звук',
    muteAriaMuted: 'Включить звук',
    muteAriaUnmuted: 'Выключить звук',
    dialogAria: 'Настройка громкости тактильных звуков',
    heading: 'Тактильный звук Tò He',
    sliderAria: 'Громкость',
    statusMuted: 'Звук выключен',
    statusUnmuted: 'Звук включён',
    caption: 'Звуки керамики, бамбука и колокольчика сохраняются на этом устройстве.',
  },
};

const VI: ShellCopy = {
  navAria: 'Điều hướng chính',
  navHome: 'Tiệm Tò He',
  navStage: 'Mẹt Hội Trường',
  navStudy: 'Học thuật',
  navAccount: 'Tài khoản',
  navProfiles: 'Hồ sơ',
  backToLobby: 'Về sảnh',
  roomTitleTooltip: 'Mở phòng lớp học trực tiếp bằng mã PIN & QR',
  roomBadgeFull: (pin) => `Phòng #${pin}`,
  roomQrFull: 'Phòng lớp QR',
  roomQrShort: 'Phòng QR',
  closeLabel: 'Đóng',
  meterNeedsWork: 'Cần điều chỉnh',
  meterGood: 'Tốt',
  meterSteady: 'Ổn định',
  sealDefault: 'Đã Nặn',
  sound: {
    eqAriaMuted: 'Âm thanh đang tắt — mở phần chỉnh âm lượng',
    eqAriaUnmuted: (pct) => `Âm lượng ${pct}% — mở phần chỉnh âm lượng`,
    eqTitle: (pct, muted) => `Âm lượng ${pct}%${muted ? ' (đang tắt tiếng)' : ''}`,
    muteTitleMuted: 'Bật âm thanh xúc giác Tò He',
    muteTitleUnmuted: 'Tắt âm thanh',
    muteAriaMuted: 'Bật âm thanh',
    muteAriaUnmuted: 'Tắt âm thanh',
    dialogAria: 'Chỉnh âm lượng phản hồi xúc giác',
    heading: 'Âm thanh xúc giác Tò He',
    sliderAria: 'Âm lượng',
    statusMuted: 'Âm thanh đang tắt',
    statusUnmuted: 'Âm thanh đang bật',
    caption: 'Âm sắc gốm – tre – chuông khánh, luôn nhớ lựa chọn của bạn trên thiết bị này.',
  },
};

export const SHELL_COPY: Record<GameLangId, ShellCopy> = {
  en: EN,
  kr: KR,
  jp: JP,
  fr: FR,
  cn: CN,
  ru: RU,
  vi: VI,
};

export function getShellCopy(lang: GameLangId): ShellCopy {
  return SHELL_COPY[lang] ?? EN;
}
