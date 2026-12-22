/**
 * 7-language dictionary (`en`, `kr`, `jp`, `fr`, `cn`, `ru`, `vi`) for:
 *  - Legacy academic route scope notice banners (`/study`, `/play/[campaignId]`, `/account`, `/profiles`, `/review`)
 *  - Shared header navigation labels in `GameShell` and `ProfileFrame`
 *  - Classroom PIN (`/?pin=XXXXXX`) interstitial context for non-Vietnamese visitors
 */
import type { GameLangId } from '@/game/data/lexicon';

export const HTML_LANG_MAP: Record<GameLangId, string> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
  fr: 'fr',
  cn: 'zh-CN',
  ru: 'ru',
  vi: 'vi',
};

export interface LegacyRouteCopy {
  noticeAria: string;
  noticeBadge: string;
  noticeBody: string;
  noticeOpenStudioCta: string;
  noticeKeepViBtn: string;
  navAria: string;
  navHome: string;
  navStage: string;
  navStudy: string;
  navAccount: string;
  navProfiles: string;
  navBackToLobby: string;
  pinGateBadge: string;
  pinGateTitle: (pin: string) => string;
  pinGateBody: string;
  pinGateOpenStudioCta: string;
  pinGateContinueStudyCta: string;
}

const LEGACY_ROUTE_COPY: Record<GameLangId, LegacyRouteCopy> = {
  en: {
    noticeAria: 'Language notice',
    noticeBadge: 'Vietnamese only',
    noticeBody:
      'This legacy academic study lab is currently available in Vietnamese only. Return to the 7-language Tò He Studio on the home page.',
    noticeOpenStudioCta: 'Open Tò He Studio',
    noticeKeepViBtn: 'Continue in Vietnamese',
    navAria: 'Primary navigation',
    navHome: 'Tò He Studio',
    navStage: 'Stage Wall',
    navStudy: 'Study Lab',
    navAccount: 'Account',
    navProfiles: 'Profiles',
    navBackToLobby: 'Back to Lobby',
    pinGateBadge: 'Classroom Invite · Vietnamese Only',
    pinGateTitle: (pin) => `Classroom Room #${pin}`,
    pinGateBody:
      'This classroom PIN link opens the legacy Academic Study Lab, which is currently in Vietnamese only. You can continue into the Vietnamese room or open the 7-language Tò He Studio instead.',
    pinGateOpenStudioCta: 'Open 7-Language Tò He Studio',
    pinGateContinueStudyCta: 'Continue to Study Lab (Vietnamese)',
  },
  kr: {
    noticeAria: '언어 안내',
    noticeBadge: '베트남어 전용',
    noticeBody:
      '이 기존 학습 연구실 페이지는 현재 베트남어로만 제공됩니다. 홈 화면의 7개 언어 Tò He 스튜디오로 돌아갈 수 있습니다.',
    noticeOpenStudioCta: 'Tò He 스튜디오 열기',
    noticeKeepViBtn: '베트남어로 계속',
    navAria: '기본 탐색',
    navHome: 'Tò He 스튜디오',
    navStage: '무대 스크린',
    navStudy: '학습실',
    navAccount: '계정',
    navProfiles: '프로필',
    navBackToLobby: '로비로 돌아가기',
    pinGateBadge: '교실 초대 · 베트남어 전용',
    pinGateTitle: (pin) => `교실 방 #${pin}`,
    pinGateBody:
      '이 교실 PIN 링크는 현재 베트남어만 지원하는 기존 학습 연구실로 연결됩니다. 베트남어 방으로 계속 이동하거나 7개 언어 Tò He 스튜디오를 열 수 있습니다.',
    pinGateOpenStudioCta: '7개 언어 Tò He 스튜디오 열기',
    pinGateContinueStudyCta: '학습실로 계속 (베트남어)',
  },
  jp: {
    noticeAria: '言語のお知らせ',
    noticeBadge: 'ベトナム語のみ',
    noticeBody:
      'この学習ラボ機能は現在ベトナム語のみ対応しています。トップページの7言語対応 Tò He スタジオに戻ることができます。',
    noticeOpenStudioCta: 'Tò He スタジオを開く',
    noticeKeepViBtn: 'ベトナム語で続ける',
    navAria: 'メインナビゲーション',
    navHome: 'Tò He スタジオ',
    navStage: 'ステージ画面',
    navStudy: '学習ラボ',
    navAccount: 'アカウント',
    navProfiles: 'プロフィール',
    navBackToLobby: 'ロビーへ戻る',
    pinGateBadge: '教室リンク・ベトナム語のみ',
    pinGateTitle: (pin) => `教室ルーム #${pin}`,
    pinGateBody:
      'この教室PINリンクは現在ベトナム語のみの学習ラボを開きます。そのままベトナム語ルームに進むか、7言語対応の Tò He スタジオを開くことができます。',
    pinGateOpenStudioCta: '7言語 Tò He スタジオを開く',
    pinGateContinueStudyCta: '学習ラボへ進む（ベトナム語）',
  },
  fr: {
    noticeAria: 'Avis de langue',
    noticeBadge: 'Vietnamien uniquement',
    noticeBody:
      "Cet espace d'étude académique est actuellement disponible uniquement en vietnamien. Retournez à l'atelier Tò He en 7 langues sur la page d'accueil.",
    noticeOpenStudioCta: 'Ouvrir Tò He Studio',
    noticeKeepViBtn: 'Continuer en vietnamien',
    navAria: 'Navigation principale',
    navHome: 'Tò He Studio',
    navStage: 'Mur de scène',
    navStudy: 'Labo étude',
    navAccount: 'Compte',
    navProfiles: 'Profils',
    navBackToLobby: 'Retour au salon',
    pinGateBadge: 'Invitation de classe · Vietnamien uniquement',
    pinGateTitle: (pin) => `Salle de classe #${pin}`,
    pinGateBody:
      "Ce lien PIN ouvre l'ancien laboratoire d'étude académique, disponible uniquement en vietnamien. Vous pouvez continuer vers la salle en vietnamien ou ouvrir Tò He Studio en 7 langues.",
    pinGateOpenStudioCta: 'Ouvrir Tò He Studio (7 langues)',
    pinGateContinueStudyCta: 'Continuer vers le labo (vietnamien)',
  },
  cn: {
    noticeAria: '语言提示',
    noticeBadge: '仅支持越南语',
    noticeBody:
      '该传统学术学习室目前仅提供越南语界面。您可以一键返回首页体验支持 7 种语言的 Tò He 工作室。',
    noticeOpenStudioCta: '打开 Tò He 工作室',
    noticeKeepViBtn: '继续使用越南语',
    navAria: '主导航',
    navHome: 'Tò He 工作室',
    navStage: '会场大屏',
    navStudy: '学习室',
    navAccount: '账户',
    navProfiles: '档案',
    navBackToLobby: '返回大厅',
    pinGateBadge: '课堂邀请 · 仅越南语',
    pinGateTitle: (pin) => `课堂房间 #${pin}`,
    pinGateBody:
      '此课堂 PIN 链接将进入目前仅支持越南语的传统学习室。您可以继续进入越南语课堂，或直接打开支持 7 种语言的 Tò He 工作室。',
    pinGateOpenStudioCta: '打开 7 语 Tò He 工作室',
    pinGateContinueStudyCta: '继续进入学习室（越南语）',
  },
  ru: {
    noticeAria: 'Уведомление о языке',
    noticeBadge: 'Только вьетнамский',
    noticeBody:
      'Этот учебный раздел пока доступен только на вьетнамском языке. Вы можете вернуться в 7-язычную студию Tò He на главной странице.',
    noticeOpenStudioCta: 'Открыть Tò He Studio',
    noticeKeepViBtn: 'Продолжить на вьетнамском',
    navAria: 'Основная навигация',
    navHome: 'Tò He Studio',
    navStage: 'Экран сцены',
    navStudy: 'Учебная зона',
    navAccount: 'Аккаунт',
    navProfiles: 'Профили',
    navBackToLobby: 'В лобби',
    pinGateBadge: 'Приглашение в класс · Только вьетнамский',
    pinGateTitle: (pin) => `Учебная комната #${pin}`,
    pinGateBody:
      'Эта ссылка с PIN-кодом открывает учебный раздел, который сейчас доступен только на вьетнамском языке. Вы можете перейти в комнату или открыть 7-язычную студию Tò He.',
    pinGateOpenStudioCta: 'Открыть 7-язычную Tò He Studio',
    pinGateContinueStudyCta: 'Перейти в учебную зону (вьетнамский)',
  },
  vi: {
    noticeAria: 'Thông báo ngôn ngữ',
    noticeBadge: 'Tiếng Việt',
    noticeBody: 'Phòng học thuật hiện hiển thị bằng tiếng Việt.',
    noticeOpenStudioCta: 'Mở Tiệm Tò He',
    noticeKeepViBtn: 'Tiếp tục bằng tiếng Việt',
    navAria: 'Điều hướng chính',
    navHome: 'Tiệm Tò He',
    navStage: 'Mẹt Hội Trường',
    navStudy: 'Học thuật',
    navAccount: 'Tài khoản',
    navProfiles: 'Hồ sơ',
    navBackToLobby: 'Về sảnh',
    pinGateBadge: 'Phòng lớp học',
    pinGateTitle: (pin) => `Phòng lớp #${pin}`,
    pinGateBody: 'Đang chuyển tới phòng lớp học thuật bằng tiếng Việt.',
    pinGateOpenStudioCta: 'Về Tiệm Tò He',
    pinGateContinueStudyCta: 'Vào phòng lớp học',
  },
};

export function getLegacyRouteCopy(lang: GameLangId): LegacyRouteCopy {
  return LEGACY_ROUTE_COPY[lang] ?? LEGACY_ROUTE_COPY.en;
}
