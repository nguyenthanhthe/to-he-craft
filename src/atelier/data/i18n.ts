/**
 * Unified 7-Language UI dictionary (`en`, `kr`, `jp`, `fr`, `cn`, `ru`, `vi`)
 * for `/stage` Auditorium Bamboo Tray and shared Global Tò He Atelier components.
 * Kept short, warm, and immediately clear for kids and international Festival guests.
 */
import type { GameLangId } from '@/game/data/lexicon';

export type Locale = GameLangId;

export interface AtelierCopy {
  brandSub: string;
  modeOrders: string;
  modeOrdersShort: string;
  modeFree: string;
  modeFreeShort: string;
  modeStageExpress: string;
  passportBtn: string;
  musicOn: string;
  musicOff: string;
  helpTourBtn: string;
  menuLabel: string;
  navStageWall: string;
  navStudyLab: string;
  langSwitchLabel: string;
  langSwitchAria: string;
  prevGuestAria: string;
  nextGuestAria: string;
  stallQueueLabel: string;
  craftGuideAria: string;
  craftNotebookTitle: string;
  steamedRiceBase: string;
  heritageAgeBadge: string;
  whistleTitle: string;
  whistleDesc: string;
  crossCulturalDesc: (culture: string) => string;
  dyeFormulasTitle: string;
  dyeRecipesTitle: string;
  edibleBadge: string;
  signatureBlends: {
    orange: string;
    pink: string;
    bamboo: string;
    purple: string;
    jade: string;
  };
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
  step3TabColor: string;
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
  craftVocabHeading: string;
  culturalNoteHeading: string;
  rawRiceDoughLabel: string;
  rawDoughDesktopHint: string;
  rawDoughMobileHint: string;
  combDesktopHint: string;
  combMobileHint: string;
  expandGuestQuoteAria: string;
  collapseGuestQuoteAria: string;
  tutorialDialogAria: string;
  tutorialSkipAria: string;
  tutorialSkipBtn: string;
  tutorialBackBtn: string;
  tutorialNextBtn: string;
  tutorialStartBtn: string;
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
  stageDocumentTitle: string;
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
  stageJustPlanted: string;
  stageLatest: string;
  stageAllSixColors: string;
  stageChallenge60s: string;
  stageFullscreenAria: string;
  stageLangSelectorAria: string;
  tierLabels: {
    blunt: string;
    friendly: string;
    respectful: string;
  };
}

const EN_COPY: AtelierCopy = {
  brandSub: 'Global Tò He Atelier',
  modeOrders: 'Guest Orders',
  modeOrdersShort: 'Shop',
  modeFree: 'Free Atelier',
  modeFreeShort: 'Free',
  modeStageExpress: 'Live Stage Tray',
  passportBtn: 'Passport',
  musicOn: 'Folk Music: On',
  musicOff: 'Folk Music: Off',
  helpTourBtn: 'Replay Walkthrough',
  menuLabel: 'More',
  navStageWall: 'Live Stage Bamboo Tray (/stage)',
  navStudyLab: 'Language Study Lab (/study)',
  langSwitchLabel: 'Interface Language',
  langSwitchAria: 'Switch interface language',
  prevGuestAria: 'Previous guest',
  nextGuestAria: 'Next guest',
  stallQueueLabel: 'Stall Queue',
  craftGuideAria: 'Folk Tò He Craft Guide',
  craftNotebookTitle: 'Vietnamese Folk Tò He Craft Notebook',
  steamedRiceBase: 'Steamed Rice Base',
  heritageAgeBadge: '300+ yrs',
  whistleTitle: 'Crimson "Tò Te" Whistle',
  whistleDesc: 'Signature red clay reed below each skewer whose "tò te" note named Tò He.',
  crossCulturalDesc: (culture) =>
    `Cross-cultural ${culture} × Vietnamese folk Tò He keepsake on a bamboo skewer.`,
  dyeFormulasTitle: '5 Traditional Botanical Blend Formulas',
  dyeRecipesTitle: '1-Tap Botanical Rice-Dough Recipes',
  edibleBadge: '100% edible',
  signatureBlends: {
    orange: 'Orange',
    pink: 'Pink',
    bamboo: 'Bamboo',
    purple: 'Purple',
    jade: 'Jade',
  },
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
  step3TabColor: 'Dye',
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
  craftVocabHeading: 'Vietnamese Craft Vocabulary',
  culturalNoteHeading: 'Festival Cultural Note',
  rawRiceDoughLabel: 'Raw Rice Dough',
  rawDoughDesktopHint: 'Steamed rice dough & skewer ready · Tap the red whistle!',
  rawDoughMobileHint: 'Tap the crimson whistle!',
  combDesktopHint: 'Swipe across the clay to carve bamboo-comb lines',
  combMobileHint: 'Swipe to carve',
  expandGuestQuoteAria: 'Expand guest message',
  collapseGuestQuoteAria: 'Collapse guest message',
  tutorialDialogAria: 'Tò He Atelier Walkthrough',
  tutorialSkipAria: 'Skip walkthrough',
  tutorialSkipBtn: 'Skip',
  tutorialBackBtn: 'Back',
  tutorialNextBtn: 'Next',
  tutorialStartBtn: 'Start Sculpting',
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
  stageDocumentTitle: 'Auditorium Tò He Bamboo Tray | Tò He Craft',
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
  stageJustPlanted: 'Just Planted!',
  stageLatest: 'Latest',
  stageAllSixColors: 'All 6 Colors!',
  stageChallenge60s: '60s Challenge',
  stageFullscreenAria: 'Toggle Fullscreen',
  stageLangSelectorAria: 'Select wall language',
  tierLabels: {
    blunt: 'Too Blunt',
    friendly: 'Friendly Peer',
    respectful: 'Respectful Elder',
  },
};

const KR_COPY: AtelierCopy = {
  ...EN_COPY,
  brandSub: '글로벌 Tò He 아틀리에',
  modeOrders: '손님 주문',
  modeOrdersShort: '주문',
  modeFree: '자유 공방',
  modeFreeShort: '자유',
  modeStageExpress: '라이브 무대 쟁반',
  passportBtn: '여권',
  musicOn: '전통 음악: 켜짐',
  musicOff: '전통 음악: 꺼짐',
  helpTourBtn: '안내 다시 보기',
  menuLabel: '더 보기',
  navStageWall: '강당 대나무 쟁반 (/stage)',
  navStudyLab: '언어 학습실 (/study)',
  langSwitchLabel: '화면 언어',
  langSwitchAria: '화면 언어 변경',
  prevGuestAria: '이전 손님',
  nextGuestAria: '다음 손님',
  stallQueueLabel: '손님 대기열',
  craftGuideAria: 'Tò He 공예 안내',
  craftNotebookTitle: '베트남 전통 Tò He 공예 수첩',
  steamedRiceBase: '쌀반죽 베이스',
  heritageAgeBadge: '300년+',
  whistleTitle: '붉은 "Tò Te" 피리',
  whistleDesc: '꼬치 아래 붉은 피리 소리에서 Tò He라는 이름이 유래했습니다.',
  crossCulturalDesc: (culture) => `${culture} × 베트남 전통 Tò He 공예의 만남.`,
  dyeFormulasTitle: '전통 천연 색소 5가지 조합',
  dyeRecipesTitle: '천연 쌀반죽 5색 빠른 선택',
  edibleBadge: '100% 식용',
  signatureBlends: {
    orange: '주황',
    pink: '분홍',
    bamboo: '대나무',
    purple: '보라',
    jade: '비취',
  },
  step3TabColor: '색상',
  step3TabShape: '모양',
  step3TabFace: '표정',
  step3TabAcc: '소품',
  step3TabComb: '빗살',
  craftVocabHeading: '베트남 공예 어휘',
  culturalNoteHeading: '페스티벌 문화 노트',
  rawRiceDoughLabel: '천연 쌀반죽',
  rawDoughDesktopHint: '쌀반죽과 대나무 꼬치 준비 완료 · 붉은 피리를 눌러 보세요!',
  rawDoughMobileHint: '붉은 피리를 눌러 보세요!',
  combDesktopHint: '반죽 위를 스와이프해 대나무 빗살 무늬를 새겨 보세요',
  combMobileHint: '스와이프해 새기기',
  expandGuestQuoteAria: '손님 인사 펼치기',
  collapseGuestQuoteAria: '손님 인사 접기',
  tutorialDialogAria: 'Tò He 아틀리에 안내',
  tutorialSkipAria: '안내 건너뛰기',
  tutorialSkipBtn: '건너뛰기',
  tutorialBackBtn: '이전',
  tutorialNextBtn: '다음',
  tutorialStartBtn: '빚기 시작!',
  stageDocumentTitle: '강당 Tò He 대나무 쟁반 | Tò He Craft',
  stagePageTitle: '강당 Tò He 대나무 쟁반',
  stagePageSub: '휴대폰으로 QR 스캔 · 20초 빚기 · 위로 튕겨 실시간 꽂기',
  stageScanPrompt: '스캔해서 함께 빚기',
  stageDemoBurst: '데모 체험',
  stageNewWall: '새 벽 코드',
  stageClearTray: '쟁반 비우기',
  stageBackToGame: '아틀리에로',
  stageSoundOn: '환영음: 켜짐',
  stageSoundOff: '환영음: 꺼짐',
  stageCountUnit: '개',
  stageOfflineBadge: '로컬 동기화',
  stageLiveBadge: '실시간 D1',
  stageJustPlanted: '방금 도착!',
  stageLatest: '최신',
  stageAllSixColors: '6색 완성!',
  stageChallenge60s: '60초 챌린지',
  stageFullscreenAria: '전체 화면 전환',
  stageLangSelectorAria: '화면 언어 선택',
  tierLabels: {
    blunt: '너무 직설적',
    friendly: '친근한 인사',
    respectful: '정중한 존댓말',
  },
};

const JP_COPY: AtelierCopy = {
  ...EN_COPY,
  brandSub: 'グローバル Tò He アトリエ',
  modeOrders: 'お客さま注文',
  modeOrdersShort: '注文',
  modeFree: 'フリー工房',
  modeFreeShort: '自由',
  modeStageExpress: 'ライブ舞台トレイ',
  passportBtn: 'パスポート',
  musicOn: '伝統音楽：オン',
  musicOff: '伝統音楽：オフ',
  helpTourBtn: 'ガイドをもう一度',
  menuLabel: 'その他',
  navStageWall: '会場竹トレイ (/stage)',
  navStudyLab: '語学ラボ (/study)',
  langSwitchLabel: '表示言語',
  langSwitchAria: '表示言語を切り替え',
  prevGuestAria: '前のお客さま',
  nextGuestAria: '次のお客さま',
  stallQueueLabel: 'お客さま順',
  craftGuideAria: 'Tò He 工芸ガイド',
  craftNotebookTitle: 'ベトナム伝統 Tò He 工芸ノート',
  steamedRiceBase: '米粉ベース',
  heritageAgeBadge: '300年+',
  whistleTitle: '赤い「Tò Te」笛',
  whistleDesc: '竹串の下の赤い笛の音が Tò He の名の由来です。',
  crossCulturalDesc: (culture) => `${culture} × ベトナム伝統 Tò He の文化交流。`,
  dyeFormulasTitle: '天然植物色素の5色レシピ',
  dyeRecipesTitle: 'ワンタップ5色米粉レシピ',
  edibleBadge: '100% 食用',
  signatureBlends: {
    orange: '橙',
    pink: '桃',
    bamboo: '竹緑',
    purple: '紫',
    jade: '翡翠',
  },
  step3TabColor: '色',
  step3TabShape: '形',
  step3TabFace: '表情',
  step3TabAcc: '小物',
  step3TabComb: '竹櫛',
  craftVocabHeading: 'ベトナム工芸のことば',
  culturalNoteHeading: 'フェスティバル文化メモ',
  rawRiceDoughLabel: '米粉ねんど',
  rawDoughDesktopHint: '米粉ねんどと竹串の準備完了 · 赤い笛をタップしてね！',
  rawDoughMobileHint: '赤い笛をタップ！',
  combDesktopHint: 'ねんどの上をなぞって竹櫛の模様を彫ろう',
  combMobileHint: 'なぞって彫る',
  expandGuestQuoteAria: 'お客さまの言葉を開く',
  collapseGuestQuoteAria: 'お客さまの言葉を閉じる',
  tutorialDialogAria: 'Tò He アトリエガイド',
  tutorialSkipAria: 'ガイドをスキップ',
  tutorialSkipBtn: 'スキップ',
  tutorialBackBtn: '戻る',
  tutorialNextBtn: '次へ',
  tutorialStartBtn: '造形をはじめる！',
  stageDocumentTitle: '会場 Tò He 竹トレイ | Tò He Craft',
  stagePageTitle: '会場 Tò He 竹トレイ',
  stagePageSub: 'スマホでQR読取 · 20秒で造形 · 上にフリックして大画面へ',
  stageScanPrompt: 'スキャンして会場参加',
  stageDemoBurst: 'デモ演出',
  stageNewWall: '新しいコード',
  stageClearTray: 'トレイを空に',
  stageBackToGame: 'アトリエへ',
  stageSoundOn: '到着音：オン',
  stageSoundOff: '到着音：オフ',
  stageCountUnit: '本',
  stageOfflineBadge: 'ローカル同期',
  stageLiveBadge: 'D1 ライブ中継',
  stageJustPlanted: 'いま到着！',
  stageLatest: '最新',
  stageAllSixColors: '全6色達成！',
  stageChallenge60s: '60秒チャレンジ',
  stageFullscreenAria: '全画面切り替え',
  stageLangSelectorAria: '表示言語を選択',
  tierLabels: {
    blunt: '少しぶっきらぼう',
    friendly: '親しみやすい',
    respectful: '丁寧な敬語',
  },
};

const FR_COPY: AtelierCopy = {
  ...EN_COPY,
  brandSub: 'Atelier Tò He Mondial',
  modeOrders: 'Commandes',
  modeOrdersShort: 'Boutique',
  modeFree: 'Atelier Libre',
  modeFreeShort: 'Libre',
  modeStageExpress: 'Plateau Scène',
  passportBtn: 'Passeport',
  musicOn: 'Musique : Activée',
  musicOff: 'Musique : Coupée',
  helpTourBtn: 'Revoir le guide',
  menuLabel: 'Plus',
  navStageWall: 'Plateau Bambou de Scène (/stage)',
  navStudyLab: "Labo d'étude (/study)",
  langSwitchLabel: "Langue de l'interface",
  langSwitchAria: "Changer la langue de l'interface",
  prevGuestAria: 'Invité précédent',
  nextGuestAria: 'Invité suivant',
  stallQueueLabel: 'File des invités',
  craftGuideAria: 'Guide artisanal Tò He',
  craftNotebookTitle: 'Carnet artisanal Tò He du Vietnam',
  steamedRiceBase: 'Base pâte de riz',
  heritageAgeBadge: '300+ ans',
  whistleTitle: 'Sifflet rouge « Tò Te »',
  whistleDesc: 'Petit sifflet rouge sous la tige dont la note « tò te » a donné son nom au Tò He.',
  crossCulturalDesc: (culture) => `Rencontre ${culture} × artisanat traditionnel Tò He sur tige de bambou.`,
  dyeFormulasTitle: '5 formules de pigments végétaux',
  dyeRecipesTitle: 'Recettes 5 couleurs en un geste',
  edibleBadge: '100% comestible',
  signatureBlends: {
    orange: 'Orange',
    pink: 'Rose',
    bamboo: 'Bambou',
    purple: 'Violet',
    jade: 'Jade',
  },
  step3TabColor: 'Couleur',
  step3TabShape: 'Forme',
  step3TabFace: 'Visage',
  step3TabAcc: 'Accessoire',
  step3TabComb: 'Peigne',
  craftVocabHeading: 'Vocabulaire artisanal vietnamien',
  culturalNoteHeading: 'Note culturelle du Festival',
  rawRiceDoughLabel: 'Pâte de riz brute',
  rawDoughDesktopHint: 'Pâte de riz prête · Touchez le sifflet rouge !',
  rawDoughMobileHint: 'Touchez le sifflet rouge !',
  combDesktopHint: 'Glissez sur la pâte pour graver au peigne en bambou',
  combMobileHint: 'Glissez pour graver',
  expandGuestQuoteAria: "Afficher le message de l'invité",
  collapseGuestQuoteAria: "Masquer le message de l'invité",
  tutorialDialogAria: 'Guide Atelier Tò He',
  tutorialSkipAria: 'Passer le guide',
  tutorialSkipBtn: 'Passer',
  tutorialBackBtn: 'Retour',
  tutorialNextBtn: 'Suivant',
  tutorialStartBtn: 'Commencer !',
  stageDocumentTitle: 'Plateau Bambou Tò He de Scène | Tò He Craft',
  stagePageTitle: 'Plateau Bambou Tò He de Scène',
  stagePageSub: 'Scannez le QR · Modelez en 20 s · Glissez vers le haut pour planter en direct',
  stageScanPrompt: 'Scannez pour sculpter ensemble',
  stageDemoBurst: 'Démo',
  stageNewWall: 'Nouveau code',
  stageClearTray: 'Vider le plateau',
  stageBackToGame: "Retour à l'atelier",
  stageSoundOn: 'Carillon : Activé',
  stageSoundOff: 'Carillon : Coupé',
  stageCountUnit: 'figurines',
  stageOfflineBadge: 'Sync locale',
  stageLiveBadge: 'Direct D1',
  stageJustPlanted: 'Tout juste planté !',
  stageLatest: 'Dernier',
  stageAllSixColors: 'Les 6 couleurs !',
  stageChallenge60s: 'Défi 60 s',
  stageFullscreenAria: 'Basculer en plein écran',
  stageLangSelectorAria: 'Choisir la langue du mur',
  tierLabels: {
    blunt: 'Trop brusque',
    friendly: 'Amical',
    respectful: 'Respectueux',
  },
};

const CN_COPY: AtelierCopy = {
  ...EN_COPY,
  brandSub: '全球 Tò He 民间泥塑工坊',
  modeOrders: '接待来宾',
  modeOrdersShort: '接单',
  modeFree: '自由捏塑',
  modeFreeShort: '自由',
  modeStageExpress: '会场大屏竹盘',
  passportBtn: '护照',
  musicOn: '民乐：开',
  musicOff: '民乐：关',
  helpTourBtn: '重看引导',
  menuLabel: '更多',
  navStageWall: '会场竹盘大屏 (/stage)',
  navStudyLab: '语言学习室 (/study)',
  langSwitchLabel: '界面语言',
  langSwitchAria: '切换界面语言',
  prevGuestAria: '上一位来宾',
  nextGuestAria: '下一位来宾',
  stallQueueLabel: '来宾队列',
  craftGuideAria: 'Tò He 工艺指南',
  craftNotebookTitle: '越南民间 Tò He 工艺手记',
  steamedRiceBase: '糯米粉原胚',
  heritageAgeBadge: '300+年',
  whistleTitle: '红泥「Tò Te」哨',
  whistleDesc: '竹签下方的红泥小哨吹出清脆哨音，正是 Tò He 得名之源。',
  crossCulturalDesc: (culture) => `${culture} × 越南民间 Tò He 竹签手作交流。`,
  dyeFormulasTitle: '五色植物天然配色表',
  dyeRecipesTitle: '一键选择五色植物米面',
  edibleBadge: '100% 可食用',
  signatureBlends: {
    orange: '橙红',
    pink: '莲粉',
    bamboo: '竹青',
    purple: '雅紫',
    jade: '翠玉',
  },
  step3TabColor: '配色',
  step3TabShape: '造型',
  step3TabFace: '表情',
  step3TabAcc: '配饰',
  step3TabComb: '竹梳',
  craftVocabHeading: '越南传统工艺词汇',
  culturalNoteHeading: '文化节小贴士',
  rawRiceDoughLabel: '天然糯米面团',
  rawDoughDesktopHint: '糯米面团与竹签已就绪 · 点击红哨听清脆哨声！',
  rawDoughMobileHint: '点击红哨试听！',
  combDesktopHint: '在面团上轻划刻出竹梳纹理',
  combMobileHint: '轻划刻纹',
  expandGuestQuoteAria: '展开来宾寄语',
  collapseGuestQuoteAria: '收起来宾寄语',
  tutorialDialogAria: 'Tò He 工坊引导',
  tutorialSkipAria: '跳过引导',
  tutorialSkipBtn: '跳过',
  tutorialBackBtn: '上一步',
  tutorialNextBtn: '下一步',
  tutorialStartBtn: '开始捏塑！',
  stageDocumentTitle: '会场 Tò He 竹盘大屏 | Tò He Craft',
  stagePageTitle: '会场 Tò He 竹盘大屏',
  stagePageSub: '手机扫码 · 20秒速捏 · 上滑实时插上会场竹盘',
  stageScanPrompt: '扫码与全场一起捏塑',
  stageDemoBurst: '演示投放',
  stageNewWall: '新会场码',
  stageClearTray: '清空竹盘',
  stageBackToGame: '返回工坊',
  stageSoundOn: '提示音：开',
  stageSoundOff: '提示音：关',
  stageCountUnit: '件作品',
  stageOfflineBadge: '本地同步',
  stageLiveBadge: 'D1 实时同步',
  stageJustPlanted: '刚刚插上！',
  stageLatest: '最新作品',
  stageAllSixColors: '六色齐聚！',
  stageChallenge60s: '60秒挑战',
  stageFullscreenAria: '切换全屏',
  stageLangSelectorAria: '选择大屏语言',
  tierLabels: {
    blunt: '略显生硬',
    friendly: '友好亲切',
    respectful: '礼貌敬重',
  },
};

const RU_COPY: AtelierCopy = {
  ...EN_COPY,
  brandSub: 'Мировая мастерская Tò He',
  modeOrders: 'Заказы гостей',
  modeOrdersShort: 'Заказы',
  modeFree: 'Свободная лепка',
  modeFreeShort: 'Свободно',
  modeStageExpress: 'Поднос сцены',
  passportBtn: 'Паспорт',
  musicOn: 'Музыка: Вкл',
  musicOff: 'Музыка: Выкл',
  helpTourBtn: 'Повторить гид',
  menuLabel: 'Ещё',
  navStageWall: 'Бамбуковый поднос сцены (/stage)',
  navStudyLab: 'Учебная лаборатория (/study)',
  langSwitchLabel: 'Язык интерфейса',
  langSwitchAria: 'Сменить язык интерфейса',
  prevGuestAria: 'Предыдущий гость',
  nextGuestAria: 'Следующий гость',
  stallQueueLabel: 'Очередь гостей',
  craftGuideAria: 'Гид по ремеслу Tò He',
  craftNotebookTitle: 'Записная книжка мастера Tò He',
  steamedRiceBase: 'Рисовое тесто',
  heritageAgeBadge: '300+ лет',
  whistleTitle: 'Алый свисток «Tò Te»',
  whistleDesc: 'Красный свисток у основания палочки, чей звук дал имя фигуркам Tò He.',
  crossCulturalDesc: (culture) => `Культурный обмен: ${culture} × вьетнамские фигурки Tò He.`,
  dyeFormulasTitle: '5 формул растительных красителей',
  dyeRecipesTitle: 'Быстрый выбор 5 натуральных оттенков',
  edibleBadge: '100% съедобно',
  signatureBlends: {
    orange: 'Оранж.',
    pink: 'Розовый',
    bamboo: 'Бамбук',
    purple: 'Пурпур',
    jade: 'Нефрит',
  },
  step3TabColor: 'Цвет',
  step3TabShape: 'Форма',
  step3TabFace: 'Лицо',
  step3TabAcc: 'Деталь',
  step3TabComb: 'Гребень',
  craftVocabHeading: 'Словарь ремесла Tò He',
  culturalNoteHeading: 'Культурная заметка фестиваля',
  rawRiceDoughLabel: 'Рисовое тесто',
  rawDoughDesktopHint: 'Рисовое тесто готово · Нажмите на красный свисток!',
  rawDoughMobileHint: 'Нажмите на свисток!',
  combDesktopHint: 'Проведите по тесту, чтобы нанести узор гребнем',
  combMobileHint: 'Проведите для узора',
  expandGuestQuoteAria: 'Развернуть реплику гостя',
  collapseGuestQuoteAria: 'Свернуть реплику гостя',
  tutorialDialogAria: 'Гид по мастерской Tò He',
  tutorialSkipAria: 'Пропустить гид',
  tutorialSkipBtn: 'Пропустить',
  tutorialBackBtn: 'Назад',
  tutorialNextBtn: 'Далее',
  tutorialStartBtn: 'Начать лепку!',
  stageDocumentTitle: 'Зал: Бамбуковый поднос Tò He | Tò He Craft',
  stagePageTitle: 'Бамбуковый поднос Tò He',
  stagePageSub: 'Сканируйте QR · Слепите за 20 с · Смахните вверх на экран',
  stageScanPrompt: 'Сканируйте, чтобы лепить с залом',
  stageDemoBurst: 'Демо-залп',
  stageNewWall: 'Новый код',
  stageClearTray: 'Очистить',
  stageBackToGame: 'В мастерскую',
  stageSoundOn: 'Звук: Вкл',
  stageSoundOff: 'Звук: Выкл',
  stageCountUnit: 'фигурок',
  stageOfflineBadge: 'Локально',
  stageLiveBadge: 'Эфир D1',
  stageJustPlanted: 'Только что!',
  stageLatest: 'Последняя',
  stageAllSixColors: 'Все 6 цветов!',
  stageChallenge60s: 'Челлендж 60с',
  stageFullscreenAria: 'Полноэкранный режим',
  stageLangSelectorAria: 'Выбрать язык экрана',
  tierLabels: {
    blunt: 'Слишком резко',
    friendly: 'Дружелюбно',
    respectful: 'Почтительно',
  },
};

const VI_COPY: AtelierCopy = {
  brandSub: 'Tiệm Tò He Toàn Cầu',
  modeOrders: 'Đón Khách',
  modeOrdersShort: 'Tiệm',
  modeFree: 'Nặn Tự Do',
  modeFreeShort: 'Tự do',
  modeStageExpress: 'Cắm Mẹt Hội Trường',
  passportBtn: 'Hộ Chiếu',
  musicOn: 'Đàn Tranh: Bật',
  musicOff: 'Đàn Tranh: Tắt',
  helpTourBtn: 'Xem lại hướng dẫn',
  menuLabel: 'Thêm',
  navStageWall: 'Mẹt Tò He Hội Trường (/stage)',
  navStudyLab: 'Phòng Học Ngôn Ngữ (/study)',
  langSwitchLabel: 'Ngôn ngữ giao diện',
  langSwitchAria: 'Chuyển ngôn ngữ giao diện',
  prevGuestAria: 'Khách trước',
  nextGuestAria: 'Khách tiếp theo',
  stallQueueLabel: 'Khách ghé tiệm',
  craftGuideAria: 'Cẩm nang nghề nặn Tò He',
  craftNotebookTitle: 'Sổ Tay Nghề Nặn Tò He Dân Gian',
  steamedRiceBase: 'Cốt Bột Nếp Sạch',
  heritageAgeBadge: '300+ năm',
  whistleTitle: 'Còi Đất Son “Tò Te”',
  whistleDesc: 'Còi tre gắn bột gấc đỏ thổi kêu “tò te” — nguồn gốc tên gọi Tò He dân gian Việt Nam.',
  crossCulturalDesc: (culture) =>
    `Giao lưu văn hóa ${culture} × nghề nặn Tò He trên từng que bột nếp.`,
  dyeFormulasTitle: 'Bảng Công Thức 5 Sắc Màu Thảo Mộc',
  dyeRecipesTitle: 'Chạm chọn nhanh 5 sắc bột thảo mộc',
  edibleBadge: '100% ăn được',
  signatureBlends: {
    orange: 'Cam',
    pink: 'Hồng',
    bamboo: 'Đọt Tre',
    purple: 'Tím',
    jade: 'Ngọc',
  },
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
  step3TabColor: 'Màu',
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
  craftVocabHeading: 'Từ vựng nghề nặn Tò He',
  culturalNoteHeading: 'Góc Văn Hóa Festival',
  rawRiceDoughLabel: 'Bột Nếp Thảo Mộc',
  rawDoughDesktopHint: 'Bột nếp & que tre sẵn sàng · Chạm còi đỏ nghe tiếng “tò te”!',
  rawDoughMobileHint: 'Chạm còi đỏ nghe tiếng “tò te”!',
  combDesktopHint: 'Quẹt trực tiếp lên Tò He để khắc vân lược tre',
  combMobileHint: 'Quẹt để khắc',
  expandGuestQuoteAria: 'Xem lời khách',
  collapseGuestQuoteAria: 'Thu gọn lời khách',
  tutorialDialogAria: 'Hướng dẫn Tiệm Tò He',
  tutorialSkipAria: 'Bỏ qua hướng dẫn',
  tutorialSkipBtn: 'Bỏ qua',
  tutorialBackBtn: 'Lùi lại',
  tutorialNextBtn: 'Tiếp theo',
  tutorialStartBtn: 'Bắt đầu nặn!',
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
  stageDocumentTitle: 'Mẹt Tò He Hội Trường | Tò He Craft',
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
  stageJustPlanted: 'Vừa cắm mẹt!',
  stageLatest: 'Mới nhất',
  stageAllSixColors: 'Đủ 6 sắc màu!',
  stageChallenge60s: 'Thử thách 60s',
  stageFullscreenAria: 'Toàn màn hình',
  stageLangSelectorAria: 'Chọn ngôn ngữ màn chiếu',
  tierLabels: {
    blunt: 'Hơi cộc lốc',
    friendly: 'Thân thiện',
    respectful: 'Kính trọng',
  },
};

export const ATELIER_COPY: Record<Locale, AtelierCopy> = {
  en: EN_COPY,
  kr: KR_COPY,
  jp: JP_COPY,
  fr: FR_COPY,
  cn: CN_COPY,
  ru: RU_COPY,
  vi: VI_COPY,
};

export function getAtelierCopy(locale: Locale): AtelierCopy {
  return ATELIER_COPY[locale] ?? EN_COPY;
}
