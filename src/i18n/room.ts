import type { GameLangId } from '@/game/data/lexicon';

export interface RoomCopy {
  modalTitle: string;
  qrAria: string;
  guestName: string;
  defaultFaculty: string;
  pinError: string;
  faculties: Record<'EN' | 'KR' | 'JP' | 'FR' | 'CN' | 'RU' | 'UET' | 'CNN', string>;
  modes: Record<'ladder' | 'grid' | 'tricontext', string>;
  modeLabels: Record<'ladder' | 'grid' | 'tricontext', string>;
  triLabel: (code: string, domain: string) => string;
  defaultTopic: string;
  entry: {
    introStrong: string;
    introRest: string;
    hostBadge: string;
    hostTitle: string;
    hostDesc: string;
    studentBadge: string;
    pinFieldLabel: string;
    pinPlaceholder: string;
    joinBtn: string;
  };
  showdown: {
    leaderboardTitle: string;
    submittedCount: (done: number, total: number) => string;
    waitingScores: string;
    youBadge: string;
    solvedCount: (n: number) => string;
    scoreUnit: string;
    heatmapTitle: string;
    noTraps: string;
    hitCount: (n: number) => string;
    teacherHintLabel: string;
    topTrapHint: (label: string, count: number) => string;
    defaultTeacherHint: string;
  };
  notFound: {
    title: (pin: string) => string;
    desc: string;
    retryBtn: string;
  };
  header: {
    hostRole: string;
    studentRole: string;
    hostLost: string;
    leaveBtn: string;
    projectorBtn: string;
  };
  countdown: {
    subtitle: (code: string, mode: string) => string;
    desc: string;
  };
  lobby: {
    copyInvite: string;
    copiedInvite: string;
    setupTitle: string;
    demoPresetBtn: string;
    stepFaculty: string;
    stepMode: string;
    stepDuration: string;
    stepPuzzle: string;
    puzzleSelectAria: string;
    hostPickedTitle: string;
    hostPickedMeta: (code: string, mode: string, sec: number) => string;
    waitHost: string;
    connected: (count: number) => string;
    syncDesc: string;
    rosterHeading: (count: number) => string;
    startBtn: (sec: number) => string;
    leaveBtn: string;
    minimizeBtn: string;
  };
  live: {
    statusMeta: (code: string, mode: string) => string;
    finishBtn: string;
    backToPuzzleBtn: string;
  };
  ended: {
    stamp: string;
    title: string;
    summary: (count: number, puzzle: string) => string;
    championLabel: string;
    noSubmissions: string;
    youLead: string;
    newRoundBtn: string;
    closeRoomBtn: string;
    leaveBtn: string;
  };
}

export const ROOM_COPY: Record<GameLangId, RoomCopy> = {
  en: {
    modalTitle: 'Tò He Classroom · Live Showdown (PIN & QR)',
    qrAria: 'QR code to join classroom',
    guestName: 'Guest',
    defaultFaculty: 'English Faculty',
    pinError: 'PIN must be 6 digits.',
    faculties: {
      EN: 'English',
      KR: 'Korean',
      JP: 'Japanese',
      FR: 'French',
      CN: 'Chinese',
      RU: 'Russian',
      UET: 'UET Interdisciplinary',
      CNN: 'FLSS High School',
    },
    modes: { ladder: 'Word Ladder', grid: '4×4 Grid', tricontext: 'Tri-Context' },
    modeLabels: { ladder: 'A2→C2 Word Ladder', grid: '4×4 Topic Grid', tricontext: '3-Context Polysemy' },
    triLabel: (c, d) => `${c}. Tri-Context · ${d}`,
    defaultTopic: 'Honorific ladder for thanking (Keigo)',
    entry: {
      introStrong: 'Live Showdown Classroom (PIN & QR):',
      introRest: ' Teachers project a room and students scan the QR code via Cloudflare D1 relay (automatically falls back to BroadcastChannel offline).',
      hostBadge: 'Host · Projector',
      hostTitle: 'Create a new classroom',
      hostDesc: 'Choose faculty & puzzle, project a 240px QR code, and watch the live Nuance Trap Heatmap.',
      studentBadge: 'Student · Join',
      pinFieldLabel: 'Classroom PIN',
      pinPlaceholder: 'Enter 6-digit PIN',
      joinBtn: 'Join room now',
    },
    showdown: {
      leaderboardTitle: 'Live Leaderboard',
      submittedCount: (d, t) => `${d}/${t} submitted`,
      waitingScores: 'No scores yet — learners are sculpting nuance on their devices.',
      youBadge: 'You',
      solvedCount: (n) => ` · ${n} solved`,
      scoreUnit: 'pts',
      heatmapTitle: 'Class Nuance Trap Heatmap',
      noTraps: 'No misconception traps recorded yet — the class is staying sharp or has not checked answers yet.',
      hitCount: (n) => `${n} slips`,
      teacherHintLabel: 'Instructor tip: ',
      topTrapHint: (l, c) => `Top bottleneck: "${l}" (${c} slips) — pause 30 seconds to unpack this nuance pair with the class.`,
      defaultTeacherHint: 'As students submit checks, the most-confused word pairs will surface here for instant debriefing.',
    },
    notFound: {
      title: (pin) => `Room PIN ${pin} not found.`,
      desc: 'Double-check the 6-digit PIN on the projector or make sure the Host tab is still open.',
      retryBtn: 'Try again',
    },
    header: {
      hostRole: 'Host · Directing Live Showdown',
      studentRole: 'Student · Auto-syncs on start',
      hostLost: 'Host disconnected',
      leaveBtn: 'Leave',
      projectorBtn: 'Projector Mode',
    },
    countdown: {
      subtitle: (c, m) => `Get ready · ${c} · ${m}`,
      desc: 'Student devices will jump straight into the puzzle when the countdown hits 0.',
    },
    lobby: {
      copyInvite: 'Copy invite link',
      copiedInvite: 'Invite link copied',
      setupTitle: 'Round setup',
      demoPresetBtn: '60s Stage Demo Preset (Japanese)',
      stepFaculty: '1. Choose Festival Faculty:',
      stepMode: '2. Mode:',
      stepDuration: '3. Duration:',
      stepPuzzle: '4. Specific puzzle:',
      puzzleSelectAria: 'Choose puzzle for the class',
      hostPickedTitle: 'Host selected challenge',
      hostPickedMeta: (c, m, s) => `${c} · ${m} · ${s}s`,
      waitHost: 'Waiting for Host to start — your screen will jump straight into this puzzle.',
      connected: (c) => `Connected: ${c}/50 live players`,
      syncDesc: 'Every check syncs immediately to the Leaderboard & Nuance Trap Heatmap.',
      rosterHeading: (c) => `Learners in room (${c}/50)`,
      startBtn: (s) => `Start round (${s}s)`,
      leaveBtn: 'Leave room',
      minimizeBtn: 'Minimize',
    },
    live: {
      statusMeta: (c, m) => `${c} · ${m} · Live round`,
      finishBtn: 'Lock scores & announce results',
      backToPuzzleBtn: 'Back to puzzle',
    },
    ended: {
      stamp: 'Complete',
      title: 'Live Showdown Summary!',
      summary: (c, p) => `${c} submitted · ${p}`,
      championLabel: 'Round champion',
      noSubmissions: 'No submissions yet',
      youLead: 'You led the class in this round!',
      newRoundBtn: 'New round',
      closeRoomBtn: 'Close room',
      leaveBtn: 'Leave room',
    },
  },
  kr: {
    modalTitle: 'Tò He 교실 · Live Showdown (PIN & QR)',
    qrAria: '교실 참여 QR 코드',
    guestName: '게스트',
    defaultFaculty: '영어학과',
    pinError: 'PIN은 6자리 숫자입니다.',
    faculties: {
      EN: '영어과',
      KR: '한국어과',
      JP: '일본어과',
      FR: '프랑스어과',
      CN: '중국어과',
      RU: '러시아어과',
      UET: 'UET 융합',
      CNN: 'CNN 외국어고',
    },
    modes: { ladder: '단어 사다리', grid: '4×4 연결', tricontext: '3문맥 다의어' },
    modeLabels: { ladder: 'A2→C2 단어 사다리', grid: '4×4 주제 연결', tricontext: '3문맥 다의어' },
    triLabel: (c, d) => `${c}. 다의어 · ${d}`,
    defaultTopic: '감사 경어 사다리 (Keigo)',
    entry: {
      introStrong: 'Live Showdown 교실 (PIN & QR):',
      introRest: ' 교사가 프로젝터로 방을 열면 학생들이 QR을 스캔해 Cloudflare D1으로 실시간 참여합니다 (오프라인 시 BroadcastChannel 자동 전환).',
      hostBadge: '호스트 · 프로젝터',
      hostTitle: '새 교실 방 만들기',
      hostDesc: '학과와 문제를 고르고 240px QR을 띄워 뉘앙스 함정 히트맵을 실시간으로 확인하세요.',
      studentBadge: '학생 · 참여하기',
      pinFieldLabel: '교실 PIN',
      pinPlaceholder: '6자리 PIN 입력',
      joinBtn: '지금 입장',
    },
    showdown: {
      leaderboardTitle: '실시간 순위표',
      submittedCount: (d, t) => `${d}/${t}명 제출`,
      waitingScores: '아직 제출자가 없습니다 — 학생들이 기기에서 뉘앙스를 빚고 있습니다.',
      youBadge: '나',
      solvedCount: (n) => ` · ${n}문제 완료`,
      scoreUnit: '점',
      heatmapTitle: '학급 뉘앙스 함정 히트맵',
      noTraps: '아직 오답 함정이 기록되지 않았습니다.',
      hitCount: (n) => `${n}회 오답`,
      teacherHintLabel: '교수자 팁: ',
      topTrapHint: (l, c) => `가장 큰 병목: "${l}" (${c}회) — 30초간 학급과 함께 이 뉘앙스 쌍을 해설해 보세요.`,
      defaultTeacherHint: '학생들이 제출하면 가장 헷갈리는 표현 쌍이 이곳에 자동 표시됩니다.',
    },
    notFound: {
      title: (pin) => `PIN ${pin} 방을 찾을 수 없습니다.`,
      desc: '프로젝터의 6자리 PIN을 확인하거나 호스트 탭이 열려 있는지 확인하세요.',
      retryBtn: '다시 시도',
    },
    header: {
      hostRole: '호스트 · Live Showdown 진행 중',
      studentRole: '학생 · 시작 시 자동 동기화',
      hostLost: '호스트 연결 끊김',
      leaveBtn: '나가기',
      projectorBtn: '프로젝터 모드',
    },
    countdown: {
      subtitle: (c, m) => `라운드 준비 · ${c} · ${m}`,
      desc: '카운트다운이 0이 되면 학생 화면이 자동으로 문제로 전환됩니다.',
    },
    lobby: {
      copyInvite: '초대 링크 복사',
      copiedInvite: '초대 링크 복사됨',
      setupTitle: '라운드 설정',
      demoPresetBtn: '60초 무대 데모 프리셋 (일본어과)',
      stepFaculty: '1. Festival 학과 선택:',
      stepMode: '2. 모드:',
      stepDuration: '3. 제한 시간:',
      stepPuzzle: '4. 세부 문제:',
      puzzleSelectAria: '학급 문제 선택',
      hostPickedTitle: '호스트가 선택한 도전',
      hostPickedMeta: (c, m, s) => `${c} · ${m} · ${s}초`,
      waitHost: '호스트가 시작을 누르면 이 문제로 자동 이동합니다.',
      connected: (c) => `접속 인원: ${c}/50명`,
      syncDesc: '모든 채점 결과가 순위표와 함정 히트맵에 즉시 반영됩니다.',
      rosterHeading: (c) => `참여 학생 (${c}/50)`,
      startBtn: (s) => `라운드 시작 (${s}초)`,
      leaveBtn: '방 나가기',
      minimizeBtn: '최소화',
    },
    live: {
      statusMeta: (c, m) => `${c} · ${m} · 진행 중`,
      finishBtn: '마감 및 결과 발표',
      backToPuzzleBtn: '문제로 돌아가기',
    },
    ended: {
      stamp: '완료',
      title: 'Live Showdown 결과!',
      summary: (c, p) => `${c}명 제출 · ${p}`,
      championLabel: '라운드 우승자',
      noSubmissions: '제출 없음',
      youLead: '이번 라운드 1위입니다!',
      newRoundBtn: '새 라운드',
      closeRoomBtn: '방 닫기',
      leaveBtn: '방 나가기',
    },
  },
  jp: {
    modalTitle: 'Tò He 教室 · Live Showdown (PIN & QR)',
    qrAria: '教室参加用QRコード',
    guestName: 'ゲスト',
    defaultFaculty: '英語学部',
    pinError: 'PINは6桁の数字です。',
    faculties: {
      EN: '英語',
      KR: '韓国語',
      JP: '日本語',
      FR: 'フランス語',
      CN: '中国語',
      RU: 'ロシア語',
      UET: 'UET学際',
      CNN: 'CNN外語高',
    },
    modes: { ladder: '語彙ラダー', grid: '4×4グリッド', tricontext: '3文脈多義語' },
    modeLabels: { ladder: 'A2→C2 語彙ラダー', grid: '4×4 テーマ分類', tricontext: '3文脈多義語' },
    triLabel: (c, d) => `${c}. 多義語 · ${d}`,
    defaultTopic: '感謝の敬語ラダー',
    entry: {
      introStrong: 'Live Showdown 教室 (PIN & QR)：',
      introRest: ' 教員がプロジェクターでルームを開き、学生がQRを読み込むとCloudflare D1経由で同期します（オフライン時はBroadcastChannel）。',
      hostBadge: 'ホスト · プロジェクター',
      hostTitle: '新しい教室ルームを作成',
      hostDesc: '学部と問題を選び、240pxのQRを投影してニュアンス罠マップをリアルタイム表示します。',
      studentBadge: '学生 · 参加',
      pinFieldLabel: '教室PIN',
      pinPlaceholder: '6桁のPINを入力',
      joinBtn: '今すぐ参加',
    },
    showdown: {
      leaderboardTitle: 'ライブ順位表',
      submittedCount: (d, t) => `${d}/${t} 提出済み`,
      waitingScores: 'まだ提出がありません—学生が各自の端末で回答中です。',
      youBadge: 'あなた',
      solvedCount: (n) => ` · ${n}問完了`,
      scoreUnit: '点',
      heatmapTitle: 'クラスのニュアンス罠マップ',
      noTraps: 'まだ誤答の罠は記録されていません。',
      hitCount: (n) => `${n}回ミス`,
      teacherHintLabel: '教員ヒント：',
      topTrapHint: (l, c) => `最大のつまずき：「${l}」（${c}回）—30秒使ってこのニュアンス差を解説しましょう。`,
      defaultTeacherHint: '学生が回答すると、混同しやすい語ペアがここに自動で浮かび上がります。',
    },
    notFound: {
      title: (pin) => `PIN ${pin} のルームが見つかりません。`,
      desc: 'プロジェクターの6桁PINを確認するか、ホストのタブが開いているか確認してください。',
      retryBtn: '最初からやり直す',
    },
    header: {
      hostRole: 'ホスト · Live Showdown 進行',
      studentRole: '学生 · 開始時に自動同期',
      hostLost: 'ホスト切断',
      leaveBtn: '退出',
      projectorBtn: 'プロジェクター表示',
    },
    countdown: {
      subtitle: (c, m) => `ラウンド準備 · ${c} · ${m}`,
      desc: 'カウントダウンが0になると学生端末が自動で問題に切り替わります。',
    },
    lobby: {
      copyInvite: '招待リンクをコピー',
      copiedInvite: 'リンクをコピーしました',
      setupTitle: 'ラウンド設定',
      demoPresetBtn: '60秒ステージデモ（日本語）',
      stepFaculty: '1. Festival学部を選択：',
      stepMode: '2. モード：',
      stepDuration: '3. 制限時間：',
      stepPuzzle: '4. 出題問題：',
      puzzleSelectAria: 'クラスの問題を選択',
      hostPickedTitle: 'ホストが選んだチャレンジ',
      hostPickedMeta: (c, m, s) => `${c} · ${m} · ${s}秒`,
      waitHost: 'ホストの開始を待機中—開始と同時にこの問題へ移動します。',
      connected: (c) => `接続中：${c}/50人`,
      syncDesc: '各回答が順位表とニュアンス罠マップに即時反映されます。',
      rosterHeading: (c) => `参加中の学生 (${c}/50)`,
      startBtn: (s) => `ラウンド開始 (${s}秒)`,
      leaveBtn: 'ルームを出る',
      minimizeBtn: '最小化',
    },
    live: {
      statusMeta: (c, m) => `${c} · ${m} · ライブ中`,
      finishBtn: '締め切って結果発表',
      backToPuzzleBtn: '問題に戻る',
    },
    ended: {
      stamp: '完了',
      title: 'Live Showdown まとめ！',
      summary: (c, p) => `${c}人提出 · ${p}`,
      championLabel: 'ラウンド1位',
      noSubmissions: '提出なし',
      youLead: 'あなたがこのラウンドのトップです！',
      newRoundBtn: '新しいラウンド',
      closeRoomBtn: 'ルームを閉じる',
      leaveBtn: 'ルームを出る',
    },
  },
  fr: {
    modalTitle: 'Salle Tò He · Live Showdown (PIN & QR)',
    qrAria: 'Code QR pour rejoindre la salle',
    guestName: 'Invité',
    defaultFaculty: 'Filière Anglais',
    pinError: 'Le code PIN comporte 6 chiffres.',
    faculties: {
      EN: 'Anglais',
      KR: 'Coréen',
      JP: 'Japonais',
      FR: 'Français',
      CN: 'Chinois',
      RU: 'Russe',
      UET: 'UET Interdisc.',
      CNN: 'Lycée CNN',
    },
    modes: { ladder: 'Échelle', grid: 'Grille 4×4', tricontext: '3 contextes' },
    modeLabels: { ladder: 'Échelle A2→C2', grid: 'Grille 4×4', tricontext: 'Polysémie 3 contextes' },
    triLabel: (c, d) => `${c}. 3 contextes · ${d}`,
    defaultTopic: 'Échelle de politesse pour remercier (Keigo)',
    entry: {
      introStrong: 'Salle Live Showdown (PIN & QR) :',
      introRest: ' L’enseignant projette la salle, la classe scanne le QR via Cloudflare D1 (bascule automatiquement sur BroadcastChannel hors ligne).',
      hostBadge: 'Hôte · Projecteur',
      hostTitle: 'Créer une nouvelle salle',
      hostDesc: 'Choisissez filière et défi, projetez un QR 240px et suivez la carte des pièges en direct.',
      studentBadge: 'Étudiant · Rejoindre',
      pinFieldLabel: 'Code PIN de la salle',
      pinPlaceholder: 'Code PIN (6 chiffres)',
      joinBtn: 'Rejoindre',
    },
    showdown: {
      leaderboardTitle: 'Classement en direct',
      submittedCount: (d, t) => `${d}/${t} soumis`,
      waitingScores: 'Aucun score encore — les participants sculptent leurs réponses.',
      youBadge: 'Vous',
      solvedCount: (n) => ` · ${n} résolus`,
      scoreUnit: 'pts',
      heatmapTitle: 'Carte des pièges de la classe',
      noTraps: 'Aucun piège relevé pour le moment.',
      hitCount: (n) => `${n} erreurs`,
      teacherHintLabel: 'Conseil enseignant : ',
      topTrapHint: (l, c) => `Point bloquant : « ${l} » (${c} erreurs) — prenez 30s pour commenter cette paire en classe.`,
      defaultTeacherHint: 'Les paires les plus confondues apparaîtront ici dès les premières soumissions.',
    },
    notFound: {
      title: (pin) => `Salle PIN ${pin} introuvable.`,
      desc: 'Vérifiez le PIN à 6 chiffres au projecteur ou assurez-vous que l’onglet Hôte reste ouvert.',
      retryBtn: 'Réessayer',
    },
    header: {
      hostRole: 'Hôte · Animation Live Showdown',
      studentRole: 'Étudiant · Synchronisation auto',
      hostLost: 'Hôte déconnecté',
      leaveBtn: 'Quitter',
      projectorBtn: 'Mode Projecteur',
    },
    countdown: {
      subtitle: (c, m) => `Préparez-vous · ${c} · ${m}`,
      desc: 'Les appareils des étudiants ouvriront le défi automatiquement à 0.',
    },
    lobby: {
      copyInvite: 'Copier le lien d’invitation',
      copiedInvite: 'Lien copié',
      setupTitle: 'Paramètres de manche',
      demoPresetBtn: 'Préréglage Démo 60s (Japonais)',
      stepFaculty: '1. Filière Festival :',
      stepMode: '2. Mode :',
      stepDuration: '3. Durée :',
      stepPuzzle: '4. Défi précis :',
      puzzleSelectAria: 'Choisir le défi de la classe',
      hostPickedTitle: 'Défi choisi par l’hôte',
      hostPickedMeta: (c, m, s) => `${c} · ${m} · ${s}s`,
      waitHost: 'En attente du lancement — l’écran basculera automatiquement.',
      connected: (c) => `Connectés : ${c}/50 participants`,
      syncDesc: 'Chaque validation met à jour le classement et la carte des pièges.',
      rosterHeading: (c) => `Participants (${c}/50)`,
      startBtn: (s) => `Lancer la manche (${s}s)`,
      leaveBtn: 'Quitter la salle',
      minimizeBtn: 'Réduire',
    },
    live: {
      statusMeta: (c, m) => `${c} · ${m} · Manche en cours`,
      finishBtn: 'Clôturer & afficher les résultats',
      backToPuzzleBtn: 'Retour au défi',
    },
    ended: {
      stamp: 'Terminé',
      title: 'Bilan Live Showdown !',
      summary: (c, p) => `${c} soumissions · ${p}`,
      championLabel: 'Champion de la manche',
      noSubmissions: 'Aucune soumission',
      youLead: 'Vous êtes en tête de la classe !',
      newRoundBtn: 'Nouvelle manche',
      closeRoomBtn: 'Fermer la salle',
      leaveBtn: 'Quitter la salle',
    },
  },
  cn: {
    modalTitle: 'Tò He 课堂 · 实时对决 (PIN & QR)',
    qrAria: '加入课堂二维码',
    guestName: '访客',
    defaultFaculty: '英语学院',
    pinError: 'PIN 码为 6 位数字。',
    faculties: {
      EN: '英语',
      KR: '韩语',
      JP: '日语',
      FR: '法语',
      CN: '中文',
      RU: '俄语',
      UET: 'UET 跨学科',
      CNN: 'CNN 附中',
    },
    modes: { ladder: '语体阶梯', grid: '4×4 网格', tricontext: '一词三境' },
    modeLabels: { ladder: 'A2→C2 语体阶梯', grid: '4×4 主题连线', tricontext: '一词三境多义' },
    triLabel: (c, d) => `${c}. 一词三境 · ${d}`,
    defaultTopic: '致谢敬语阶梯（Keigo）',
    entry: {
      introStrong: 'Live Showdown 课堂（PIN 与 QR）：',
      introRest: ' 教师投影开房，学生手机扫码经 Cloudflare D1 同步（离线自动切换 BroadcastChannel）。',
      hostBadge: '主持人 · 投影仪',
      hostTitle: '创建新课堂房间',
      hostDesc: '选择语种与题目，投出 240px 二维码并实时查看语体陷阱热图。',
      studentBadge: '学生 · 加入',
      pinFieldLabel: '课堂 PIN 码',
      pinPlaceholder: '输入 6 位 PIN 码',
      joinBtn: '立即加入',
    },
    showdown: {
      leaderboardTitle: '实时排行榜',
      submittedCount: (d, t) => `${d}/${t} 已提交`,
      waitingScores: '暂无人交卷——同学们正在设备上调校语体。',
      youBadge: '你',
      solvedCount: (n) => ` · 已解 ${n} 题`,
      scoreUnit: '分',
      heatmapTitle: '班级语体陷阱热图',
      noTraps: '暂未记录误区陷阱——全班发挥稳定或尚未检查答案。',
      hitCount: (n) => `${n} 次踩坑`,
      teacherHintLabel: '教师提示：',
      topTrapHint: (l, c) => `最大瓶颈：“${l}”（${c} 次失误）——可花 30 秒带全班剖析这组语体差异。`,
      defaultTeacherHint: '学生提交检查后，最易混淆的词组会自动浮现于此，便于当堂点评。',
    },
    notFound: {
      title: (pin) => `未找到房间 PIN ${pin}。`,
      desc: '请核对投影仪上的 6 位 PIN，或确认主持人页面仍保持打开。',
      retryBtn: '重新尝试',
    },
    header: {
      hostRole: '主持人 · 主持实时对决',
      studentRole: '学生 · 开始后自动同步',
      hostLost: '主持人已断开',
      leaveBtn: '离开',
      projectorBtn: '投影模式',
    },
    countdown: {
      subtitle: (c, m) => `准备开始 · ${c} · ${m}`,
      desc: '倒计时归零后，学生端将自动跳转至题目。',
    },
    lobby: {
      copyInvite: '复制邀请链接',
      copiedInvite: '已复制邀请链接',
      setupTitle: '回合设置',
      demoPresetBtn: '60秒舞台演示预设（日语）',
      stepFaculty: '1. 选择 Festival 学院：',
      stepMode: '2. 模式：',
      stepDuration: '3. 时长：',
      stepPuzzle: '4. 指定题目：',
      puzzleSelectAria: '为全班选择题目',
      hostPickedTitle: '主持人已选挑战',
      hostPickedMeta: (c, m, s) => `${c} · ${m} · ${s}秒`,
      waitHost: '等待主持人点击开始——界面将自动进入本题。',
      connected: (c) => `已连接：${c}/50 位真人玩家`,
      syncDesc: '每次检查结果都会实时同步至排行榜与陷阱热图。',
      rosterHeading: (c) => `房内学员 (${c}/50)`,
      startBtn: (s) => `开始回合 (${s}秒)`,
      leaveBtn: '离开房间',
      minimizeBtn: '最小化',
    },
    live: {
      statusMeta: (c, m) => `${c} · ${m} · 实时进行中`,
      finishBtn: '结束并公布结果',
      backToPuzzleBtn: '返回题目',
    },
    ended: {
      stamp: '已结束',
      title: 'Live Showdown 总结！',
      summary: (c, p) => `${c} 人已交卷 · ${p}`,
      championLabel: '本轮冠军',
      noSubmissions: '暂无交卷',
      youLead: '你是本轮全班第一！',
      newRoundBtn: '开启新回合',
      closeRoomBtn: '关闭房间',
      leaveBtn: '离开房间',
    },
  },
  ru: {
    modalTitle: 'Класс Tò He · Live Showdown (PIN и QR)',
    qrAria: 'QR-код для входа в класс',
    guestName: 'Гость',
    defaultFaculty: 'Английский факультет',
    pinError: 'PIN состоит из 6 цифр.',
    faculties: {
      EN: 'Англ.',
      KR: 'Корейск.',
      JP: 'Японск.',
      FR: 'Франц.',
      CN: 'Китайск.',
      RU: 'Русск.',
      UET: 'UET Междисц.',
      CNN: 'Лицей CNN',
    },
    modes: { ladder: 'Лестница', grid: 'Сетка 4×4', tricontext: '3 контекста' },
    modeLabels: { ladder: 'Лестница A2→C2', grid: 'Сетка 4×4', tricontext: 'Полисемия 3 контекста' },
    triLabel: (c, d) => `${c}. 3 контекста · ${d}`,
    defaultTopic: 'Лестница вежливости благодарности (Keigo)',
    entry: {
      introStrong: 'Класс Live Showdown (PIN и QR):',
      introRest: ' Преподаватель открывает комнату на проекторе, студенты сканируют QR через Cloudflare D1 (офлайн — BroadcastChannel).',
      hostBadge: 'Ведущий · Проектор',
      hostTitle: 'Создать новую комнату',
      hostDesc: 'Выберите факультет и задачу, покажите QR 240px и следите за картой ловушек в реальном времени.',
      studentBadge: 'Студент · Войти',
      pinFieldLabel: 'PIN комнаты',
      pinPlaceholder: 'Введите 6-значный PIN',
      joinBtn: 'Войти в комнату',
    },
    showdown: {
      leaderboardTitle: 'Живой рейтинг',
      submittedCount: (d, t) => `${d}/${t} сдали`,
      waitingScores: 'Пока нет результатов — участники решают задачу на своих устройствах.',
      youBadge: 'Вы',
      solvedCount: (n) => ` · решено ${n}`,
      scoreUnit: 'очк.',
      heatmapTitle: 'Карта ловушек класса',
      noTraps: 'Ошибок пока не зафиксировано.',
      hitCount: (n) => `${n} ошиб.`,
      teacherHintLabel: 'Подсказка преподавателю: ',
      topTrapHint: (l, c) => `Главное затруднение: «${l}» (${c} раз) — разберите эту пару за 30 секунд с классом.`,
      defaultTeacherHint: 'По мере проверки ответов здесь появятся самые частые ошибки класса.',
    },
    notFound: {
      title: (pin) => `Комната PIN ${pin} не найдена.`,
      desc: 'Проверьте 6-значный PIN на проекторе или убедитесь, что вкладка ведущего открыта.',
      retryBtn: 'Попробовать снова',
    },
    header: {
      hostRole: 'Ведущий · Live Showdown',
      studentRole: 'Студент · Автосинхронизация',
      hostLost: 'Ведущий отключился',
      leaveBtn: 'Выйти',
      projectorBtn: 'Режим проектора',
    },
    countdown: {
      subtitle: (c, m) => `Приготовьтесь · ${c} · ${m}`,
      desc: 'Устройства студентов автоматически откроют задачу при 0.',
    },
    lobby: {
      copyInvite: 'Копировать ссылку',
      copiedInvite: 'Ссылка скопирована',
      setupTitle: 'Настройка раунда',
      demoPresetBtn: 'Демо-пресет 60с (Японский)',
      stepFaculty: '1. Факультет Festival:',
      stepMode: '2. Режим:',
      stepDuration: '3. Длительность:',
      stepPuzzle: '4. Задача:',
      puzzleSelectAria: 'Выбрать задачу для класса',
      hostPickedTitle: 'Выбранный вызов',
      hostPickedMeta: (c, m, s) => `${c} · ${m} · ${s}с`,
      waitHost: 'Ждём старта от ведущего — экран переключится автоматически.',
      connected: (c) => `Подключено: ${c}/50 участников`,
      syncDesc: 'Каждая проверка сразу обновляет рейтинг и карту ловушек.',
      rosterHeading: (c) => `Участники в комнате (${c}/50)`,
      startBtn: (s) => `Начать раунд (${s}с)`,
      leaveBtn: 'Выйти',
      minimizeBtn: 'Свернуть',
    },
    live: {
      statusMeta: (c, m) => `${c} · ${m} · Идёт раунд`,
      finishBtn: 'Завершить и объявить итоги',
      backToPuzzleBtn: 'Вернуться к задаче',
    },
    ended: {
      stamp: 'Завершено',
      title: 'Итоги Live Showdown!',
      summary: (c, p) => `Сдали: ${c} · ${p}`,
      championLabel: 'Победитель раунда',
      noSubmissions: 'Нет сданных работ',
      youLead: 'Вы на 1-м месте в этом раунде!',
      newRoundBtn: 'Новый раунд',
      closeRoomBtn: 'Закрыть комнату',
      leaveBtn: 'Выйти',
    },
  },
  vi: {
    modalTitle: 'Phòng học Tò He · Live Showdown (PIN & QR)',
    qrAria: 'Mã QR tham gia phòng học',
    guestName: 'Khách',
    defaultFaculty: 'Khoa Anh',
    pinError: 'Mã PIN gồm 6 chữ số.',
    faculties: {
      EN: 'Khoa Anh',
      KR: 'Khoa Hàn',
      JP: 'Khoa Nhật',
      FR: 'Khoa Pháp',
      CN: 'Khoa Trung',
      RU: 'Khoa Nga',
      UET: 'UET Liên ngành',
      CNN: 'THPT CNN Ngoại ngữ',
    },
    modes: { ladder: 'Thang từ', grid: '4×4', tricontext: 'Đa nghĩa' },
    modeLabels: { ladder: 'Thang từ A2→C2', grid: 'Nối chủ đề 4×4', tricontext: 'Đa nghĩa 3 ngữ cảnh' },
    triLabel: (c, d) => `${c}. Đa nghĩa · ${d}`,
    defaultTopic: 'Thang kính ngữ khi cảm ơn (Keigo Cảm tạ)',
    entry: {
      introStrong: 'Phòng lớp Live Showdown (PIN & QR):',
      introRest: ' Giảng viên bật máy chiếu tạo phòng, cả lớp quét QR trên điện thoại qua relay Cloudflare D1 (tự động chuyển BroadcastChannel khi demo offline).',
      hostBadge: 'Host · Máy chiếu',
      hostTitle: 'Tạo phòng lớp học mới',
      hostDesc: 'Chọn khoa, bài đố, chiếu QR 240px và theo dõi Bản đồ bẫy sắc thái trực tiếp.',
      studentBadge: 'Học viên · Tham gia',
      pinFieldLabel: 'Mã PIN phòng học',
      pinPlaceholder: 'Nhập mã PIN (6 số)',
      joinBtn: 'Vào phòng ngay',
    },
    showdown: {
      leaderboardTitle: 'Bảng Xếp Hạng Trực Tiếp',
      submittedCount: (d, t) => `${d}/${t} đã nộp`,
      waitingScores: 'Chưa có người nộp điểm — các thành viên đang nặn sắc thái trên thiết bị của mình.',
      youBadge: 'Bạn',
      solvedCount: (n) => ` · ${n} câu xong`,
      scoreUnit: 'đ',
      heatmapTitle: 'Bản Đồ Bẫy Sắc Thái Của Lớp',
      noTraps: 'Chưa ghi nhận bẫy nhầm lẫn nào — cả lớp đang giữ vững độ chuẩn xác hoặc chưa kiểm tra đáp án.',
      hitCount: (n) => `${n} lượt vấp`,
      teacherHintLabel: 'Gợi ý giảng viên: ',
      topTrapHint: (l, c) => `Điểm nghẽn lớn nhất là "${l}" (${c} lượt lệch) — hãy dừng 30 giây phân tích cặp sắc thái này cho cả lớp.`,
      defaultTeacherHint: 'Khi học viên nộp lượt kiểm tra, các cặp từ dễ nhầm nhất sẽ tự động nổi lên tại đây để thầy cô chốt bài ngay tại chỗ.',
    },
    notFound: {
      title: (pin) => `Không tìm thấy phòng PIN ${pin}.`,
      desc: 'Hãy kiểm tra lại mã PIN 6 số trên máy chiếu hoặc yêu cầu giảng viên giữ tab Host đang mở.',
      retryBtn: 'Thử lại từ đầu',
    },
    header: {
      hostRole: 'Host · Điều phối vòng thi Live Showdown',
      studentRole: 'Học viên · Đồng bộ tự động khi bắt đầu',
      hostLost: 'Mất kết nối Host',
      leaveBtn: 'Rời phòng',
      projectorBtn: 'Chế độ Máy chiếu',
    },
    countdown: {
      subtitle: (c, m) => `Chuẩn bị vào vòng thi · ${c} · ${m}`,
      desc: 'Thiết bị học viên sẽ tự nhảy thẳng vào bài đố khi đồng hồ về 0.',
    },
    lobby: {
      copyInvite: 'Sao chép link mời',
      copiedInvite: 'Đã sao chép link mời',
      setupTitle: 'Thiết lập vòng đấu',
      demoPresetBtn: 'Preset Demo Sân Khấu 60s (Khoa Nhật)',
      stepFaculty: '1. Chọn Khoa Festival:',
      stepMode: '2. Chế độ:',
      stepDuration: '3. Thời lượng:',
      stepPuzzle: '4. Bài đố cụ thể:',
      puzzleSelectAria: 'Chọn bài đố cho cả lớp',
      hostPickedTitle: 'Thử thách Host đã chọn',
      hostPickedMeta: (c, m, s) => `${c} · ${m} · ${s} giây`,
      waitHost: 'Chờ Host bấm bắt đầu — màn hình sẽ tự động nhảy thẳng vào bài đố này.',
      connected: (c) => `Đã kết nối: ${c}/50 người thật`,
      syncDesc: 'Mỗi người chọn sai/đúng sẽ đồng bộ ngay lên Bảng xếp hạng & Bản đồ bẫy sắc thái.',
      rosterHeading: (c) => `Học viên trong phòng (${c}/50)`,
      startBtn: (s) => `Bắt đầu vòng thi (${s}s)`,
      leaveBtn: 'Rời phòng',
      minimizeBtn: 'Thu nhỏ',
    },
    live: {
      statusMeta: (c, m) => `${c} · ${m} · Đang thi trực tiếp`,
      finishBtn: 'Chốt sổ & công bố kết quả',
      backToPuzzleBtn: 'Quay lại bài thi',
    },
    ended: {
      stamp: 'Hoàn tất',
      title: 'Tổng kết Live Showdown!',
      summary: (c, p) => `${c} người đã nộp kết quả · ${p}`,
      championLabel: 'Quán quân vòng thi',
      noSubmissions: 'Chưa có bài nộp',
      youLead: 'Chính bạn dẫn đầu lớp ở vòng này!',
      newRoundBtn: 'Mở vòng mới',
      closeRoomBtn: 'Đóng phòng',
      leaveBtn: 'Rời phòng',
    },
  },
};

export function getRoomCopy(lang: GameLangId): RoomCopy {
  return ROOM_COPY[lang] ?? ROOM_COPY.en;
}
