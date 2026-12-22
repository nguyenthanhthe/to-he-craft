import type { GameLangId } from '@/game/data/lexicon';
import type { NPCEmotion, TurnRecord } from '@/types';

export interface PlayCopy {
  campaign: {
    missingIdError: string;
    notFoundRemoteError: (id: string) => string;
    loadRemoteError: string;
    invalidFormatError: string;
    offlineError: string;
    loadingTitle: string;
    loadingSubtitle: string;
    notFoundBadge: string;
    customErrorTitle: string;
    campaignNotFoundTitle: (id: string) => string;
    notFoundDefaultBody: string;
    campaignsHeading: string;
    landmarksHeading: string;
    backToStudy: string;
    homeAtelier: string;
    replayDialogue: string;
  };
  battle: {
    back: string;
    pointsUnit: string;
    pointsShort: string;
    missionBadge: string;
    turnCounter: (current: number, total: number) => string;
    turnBadge: (turnNumber: number) => string;
    metersAria: string;
    clarityLabel: string;
    vibeLabel: string;
    pointsLabel: string;
    meterStatus: {
      good: string;
      steady: string;
      caution: string;
      adjust: string;
    };
    emotions: Record<NPCEmotion, string>;
    coachAria: string;
    coachHeading: string;
    knockoutTitle: (turnNumber: number) => string;
    knockoutBody: string;
    youSaid: string;
    voteHelpfulAria: string;
    voteUnhelpfulAria: string;
    keywordsToRemember: string;
    viewSummary: string;
    nextTurn: string;
    tabs: {
      cards: string;
      phrase: string;
      aiParry: string;
    };
    meaningPrefix: string;
    listenLabel: (langBadge: string) => string;
    hideTranslation: string;
    showTranslation: string;
    nuanceHint: string;
    pragmaticInsightHeading: string;
    chooseResponseAria: string;
  };
  aiParry: {
    title: string;
    clarityPill: string;
    nuanceFacePill: string;
    keywordsCounter: (matched: number, total: number) => string;
    focusPrefix: string;
    yourReplyLabel: string;
    listenTitle: (langBadge: string) => string;
    listenShort: string;
    micTitle: (langBadge: string) => string;
    listening: string;
    speakMic: string;
    placeholder: string;
    evaluatingLive: string;
    tooShortLive: string;
    matchedReadyLive: (count: number) => string;
    goodLengthLive: string;
    suggestedKeywords: string;
    usedKeywordAria: (kw: string) => string;
    insertKeywordAria: (kw: string) => string;
    quickSamples: string;
    speechUnsupportedError: string;
    emptyInputError: string;
    tooShortError: string;
    submittingBtn: string;
    submitBtn: string;
  };
  phrase: {
    title: string;
    multiplierBadge: string;
    columns: {
      opening: { title: string; hint: string };
      core: { title: string; hint: string };
      closer: { title: string; hint: string };
    };
    previewHeading: string;
    projectedVibe: string;
    submitReady: string;
    submitIncomplete: (count: number) => string;
  };
  result: {
    summaryHeading: (siteName: string) => string;
    copied: string;
    share: string;
    defaultMissionTitle: string;
    defaultStudentName: string;
    guestName: string;
    scoreLabel: string;
    clarityShort: string;
    vibeShort: string;
    paceLabel: string;
    goodTurnsUnit: string;
    paceAdjust: string;
    paceSmooth: string;
    paceSteady: string;
    takeawayHeading: string;
    takeawayFallback: string;
    clarityFull: string;
    vibeFull: string;
    rubricPrefix: string;
    logHeading: (count: number) => string;
    avgShort: string;
    turnPrefix: string;
    tableHeaders: {
      turn: string;
      method: string;
      reaction: string;
      clarity: string;
      vibe: string;
      points: string;
    };
    emotions: Record<TurnRecord['emotion'], string>;
    sources: Record<TurnRecord['source'], string>;
    verdicts: {
      knockout: { title: string; badge: string; subtitle: string };
      excellent: { title: string; badge: string; subtitle: string };
      passed: { title: string; badge: string; subtitle: string };
    };
    meterStatus: {
      good: string;
      steady: string;
      caution: string;
      adjust: string;
    };
    survey: {
      aria: string;
      heading: string;
      savedBadge: string;
      step1: string;
      ratingAria: (n: number) => string;
      lowConfidence: string;
      highConfidence: string;
      step2: string;
      modes: Record<'cards' | 'ai-parry' | 'both', { label: string; sub: string }>;
      commentLabel: string;
      commentPlaceholder: string;
      submit: string;
      thanksSaved: string;
      alreadyRecorded: string;
    };
    shareLines: {
      header: (siteName: string) => string;
      mission: (title: string) => string;
      stats: (score: string, clarity: number, vibe: number) => string;
      pace: (good: number, total: number, duration: string) => string;
      tryAt: (url: string) => string;
    };
    backToHub: (siteName: string) => string;
    replay: string;
    homeShop: string;
  };
}

export const PLAY_COPY: Record<GameLangId, PlayCopy> = {
  en: {
    campaign: {
      missingIdError:
        'This link is missing a quest ID (?id=...). Open or publish the quest again from Quest Studio.',
      notFoundRemoteError: (id) =>
        `Quest "${id}" was not found on the server.`,
      loadRemoteError:
        'Could not load the custom quest from the server. Please try again.',
      invalidFormatError:
        'Quest data does not match the required 4-turn dialogue format.',
      offlineError:
        'Could not reach the D1 server and no local cached draft exists on this device.',
      loadingTitle: 'Opening custom dialogue quest',
      loadingSubtitle:
        'Loading 4 dialogue turns, cultural nuance rubrics, and Hybrid AI scoring…',
      notFoundBadge: 'Dialogue mission not found',
      customErrorTitle: 'Unable to open custom quest',
      campaignNotFoundTitle: (id) => `Topic "${id}" does not exist`,
      notFoundDefaultBody:
        'Choose one of the 6 Language Faculty campaigns or campus festival scenarios below:',
      campaignsHeading: '6 Language Faculty Communication Campaigns',
      landmarksHeading: '6 Festival Communication Spaces',
      backToStudy: 'Back to Study Hub',
      homeAtelier: 'Global Tò He Shop',
      replayDialogue: 'Play again',
    },
    battle: {
      back: 'Back',
      pointsUnit: 'pts',
      pointsShort: 'pts',
      missionBadge: 'MISSION',
      turnCounter: (cur, total) => `Turn ${cur}/${total}`,
      turnBadge: (n) => `Turn 0${n}`,
      metersAria: 'Interaction meters',
      clarityLabel: 'Clarity',
      vibeLabel: 'Harmony',
      pointsLabel: 'Points',
      meterStatus: {
        good: 'Strong',
        steady: 'Steady',
        caution: 'Watch tone',
        adjust: 'Needs adjustment',
      },
      emotions: {
        neutral: 'Listening',
        happy: 'Receptive',
        impressed: 'Impressed',
        awkward: 'Hesitant',
        shocked: 'Surprised',
        angry: 'Guarded',
      },
      coachAria: 'Pragmatic analysis and phrasing suggestions',
      coachHeading: 'Cultural Insight',
      knockoutTitle: (n) => `Dialogue flow dropped to 0 on Turn 0${n}`,
      knockoutBody:
        'Review the pragmatic note below to refine how you frame your response.',
      youSaid: 'You said',
      voteHelpfulAria: 'Mark AI feedback helpful',
      voteUnhelpfulAria: 'Mark AI feedback off-target',
      keywordsToRemember: 'Key expressions to remember',
      viewSummary: 'View dialogue summary',
      nextTurn: 'Continue to next turn',
      tabs: {
        cards: 'Reflex Cards',
        phrase: 'Phrase Builder',
        aiParry: 'AI Free-Response',
      },
      meaningPrefix: 'Meaning: ',
      listenLabel: (badge) => `Listen (${badge})`,
      hideTranslation: 'Hide translation',
      showTranslation: 'Translation',
      nuanceHint: 'Nuance hint',
      pragmaticInsightHeading: 'Pragmatic perspective',
      chooseResponseAria: 'Choose how to respond',
    },
    aiParry: {
      title: 'AI Free-Response',
      clarityPill: 'Clarity',
      nuanceFacePill: 'Nuance & Face',
      keywordsCounter: (m, t) => `Keywords ${m}/${t}`,
      focusPrefix: 'Focus: ',
      yourReplyLabel: 'Your response',
      listenTitle: (badge) => `Listen to scenario prompt (${badge})`,
      listenShort: 'Listen',
      micTitle: (badge) => `Practice speaking via microphone (${badge})`,
      listening: 'Listening...',
      speakMic: 'Speak (Mic)',
      placeholder: 'Type a natural response (press Enter to send)...',
      evaluatingLive: 'AI is analyzing nuance & clarity...',
      tooShortLive:
        'A bit short — add a polite softener so it does not sound abrupt.',
      matchedReadyLive: (n) =>
        `Matched ${n} keyword(s) · Ready for AI scoring`,
      goodLengthLive: 'Good length · Insert a keyword if it fits naturally',
      suggestedKeywords: 'Suggested keywords',
      usedKeywordAria: (kw) => `Keyword used: ${kw}`,
      insertKeywordAria: (kw) => `Insert keyword: ${kw}`,
      quickSamples: 'Quick samples',
      speechUnsupportedError:
        'Your browser does not have Web Speech API enabled or supported.',
      emptyInputError: 'Enter a response or pick a quick sample below.',
      tooShortError: 'Response is too short — write at least one complete phrase.',
      submittingBtn: 'AI is scoring pragmatics...',
      submitBtn: 'Submit to AI Coach',
    },
    phrase: {
      title: '3-Block Phrase Builder',
      multiplierBadge: '1.5× score · offline scoring',
      columns: {
        opening: { title: 'Opening', hint: 'Polite cushion' },
        core: { title: 'Core', hint: 'Main message' },
        closer: { title: 'Closer', hint: 'Closing tone' },
      },
      previewHeading: 'Your assembled phrase',
      projectedVibe: 'Projected harmony',
      submitReady: 'Send assembled phrase',
      submitIncomplete: (c) => `Select all 3 blocks (${c}/3)`,
    },
    result: {
      summaryHeading: (site) => `${site} Summary`,
      copied: 'Copied',
      share: 'Share',
      defaultMissionTitle: 'Dialogue Mission',
      defaultStudentName: 'Festival Learner',
      guestName: 'Guest',
      scoreLabel: 'Score',
      clarityShort: 'Clarity',
      vibeShort: 'Harmony',
      paceLabel: 'Pace',
      goodTurnsUnit: 'fitting turns',
      paceAdjust: 'Needs adjustment',
      paceSmooth: 'Smooth',
      paceSteady: 'Steady',
      takeawayHeading: 'Nuance Takeaway',
      takeawayFallback: 'Keep harmony & clarity',
      clarityFull: 'Message Clarity',
      vibeFull: 'Cultural Harmony',
      rubricPrefix: 'Nuance note: ',
      logHeading: (n) => `Dialogue Log (${n} turns)`,
      avgShort: 'Avg',
      turnPrefix: 'Turn',
      tableHeaders: {
        turn: 'Turn',
        method: 'Method',
        reaction: 'Reaction',
        clarity: 'Clarity',
        vibe: 'Harmony',
        points: 'Points',
      },
      emotions: {
        neutral: 'Neutral',
        happy: 'Pleased',
        impressed: 'Impressed',
        awkward: 'Hesitant',
        shocked: 'Surprised',
        angry: 'Guarded',
      },
      sources: {
        card: 'Reflex Cards',
        phrase: 'Phrase Builder',
        'ai-parry': 'AI Free-Response',
        timeout: 'Timed out',
      },
      verdicts: {
        knockout: {
          title: 'Nuance needs adjustment',
          badge: 'REVIEW',
          subtitle:
            'An interaction meter reached 0. Review the pragmatic takeaway below.',
        },
        excellent: {
          title: 'Clear & culturally attuned',
          badge: 'EXCELLENT',
          subtitle:
            'Communicated clearly while preserving face and rapport on both sides.',
        },
        passed: {
          title: 'Dialogue mission completed',
          badge: 'PASSED',
          subtitle: 'Maintained a natural conversational flow across turns.',
        },
      },
      meterStatus: {
        good: 'Strong',
        steady: 'Steady',
        caution: 'Watch tone',
        adjust: 'Needs adjustment',
      },
      survey: {
        aria: 'Quick 2-step feedback survey',
        heading: 'Quick Feedback (2 steps)',
        savedBadge: 'Saved to Profile',
        step1: 'Step 1 · Confidence communicating in real situations',
        ratingAria: (n) => `Level ${n} out of 5`,
        lowConfidence: '1 · Not confident yet',
        highConfidence: '5 · Very confident',
        step2: 'Step 2 · Which mode helped you practice best?',
        modes: {
          cards: { label: 'Reflex Cards', sub: 'Quick A/B/C comparison' },
          'ai-parry': {
            label: 'AI Free-Response',
            sub: 'Write freely & get AI coaching',
          },
          both: {
            label: 'Both combined',
            sub: 'Learn patterns, then express freely',
          },
        },
        commentLabel: 'Short note (optional)',
        commentPlaceholder: 'What helped you most in this session...',
        submit: 'Submit feedback',
        thanksSaved: 'Your feedback has been saved — thank you!',
        alreadyRecorded: 'Session data has been recorded.',
      },
      shareLines: {
        header: (site) => `${site} — Dialogue Summary`,
        mission: (title) => `Mission: ${title}`,
        stats: (score, c, v) =>
          `Score: ${score} | Clarity ${c}/100 | Harmony ${v}/100`,
        pace: (g, t, d) => `Pace: ${g}/${t} fitting turns (${d})`,
        tryAt: (url) => `Try it at: ${url}`,
      },
      backToHub: (site) => `Back to ${site}`,
      replay: 'Play again',
      homeShop: 'Tò He Craft Shop',
    },
  },
  kr: {
    campaign: {
      missingIdError:
        '링크에 퀘스트 ID(?id=...)가 없습니다. Quest Studio에서 다시 열거나 게시해 주세요.',
      notFoundRemoteError: (id) =>
        `서버에서 "${id}" 퀘스트를 찾을 수 없습니다.`,
      loadRemoteError:
        '서버에서 커스텀 퀘스트를 불러오지 못했습니다. 다시 시도해 주세요.',
      invalidFormatError:
        '퀘스트 데이터가 4턴 대화 형식과 일치하지 않습니다.',
      offlineError:
        'D1 서버에 연결할 수 없으며 이 기기에 임시 저장본도 없습니다.',
      loadingTitle: '커스텀 대화 퀘스트 여는 중',
      loadingSubtitle:
        '4턴 대화, 문화 뉘앙스 루브릭, Hybrid AI 채점 엔진을 불러오고 있습니다…',
      notFoundBadge: '대화 미션을 찾을 수 없음',
      customErrorTitle: '커스텀 퀘스트를 열 수 없습니다',
      campaignNotFoundTitle: (id) => `"${id}" 주제가 존재하지 않습니다`,
      notFoundDefaultBody:
        '아래 6개 언어 학부 캠페인 또는 페스티벌 연습 공간 중 하나를 선택해 주세요:',
      campaignsHeading: '6개 언어 학부 커뮤니케이션 캠페인',
      landmarksHeading: '페스티벌 6대 대화 공간',
      backToStudy: '학습 허브로 돌아가기',
      homeAtelier: '글로벌 Tò He 공방',
      replayDialogue: '다시 대화하기',
    },
    battle: {
      back: '돌아가기',
      pointsUnit: '점',
      pointsShort: '점',
      missionBadge: '미션',
      turnCounter: (cur, total) => `턴 ${cur}/${total}`,
      turnBadge: (n) => `턴 0${n}`,
      metersAria: '상호작용 지표',
      clarityLabel: '명확성',
      vibeLabel: '공감도',
      pointsLabel: '점수',
      meterStatus: {
        good: '좋음',
        steady: '안정적',
        caution: '주의 필요',
        adjust: '조정 필요',
      },
      emotions: {
        neutral: '경청 중',
        happy: '호의적',
        impressed: '높이 평가함',
        awkward: '망설임',
        shocked: '놀람',
        angry: '신중함',
      },
      coachAria: '화용 분석 및 표현 제안',
      coachHeading: '문화적 관점',
      knockoutTitle: (n) => `턴 0${n}에서 대화 흐름이 0에 도달했습니다`,
      knockoutBody: '아래 화용 노트를 참고해 말문을 여는 방식을 다듬어 보세요.',
      youSaid: '내가 한 말',
      voteHelpfulAria: 'AI 피드백이 도움이 됨',
      voteUnhelpfulAria: 'AI 피드백이 정확하지 않음',
      keywordsToRemember: '기억해 둘 핵심 표현',
      viewSummary: '대화 요약 보기',
      nextTurn: '다음 턴으로 계속',
      tabs: {
        cards: '반응 카드',
        phrase: '문장 조합',
        aiParry: 'AI 자유 응답',
      },
      meaningPrefix: '의미: ',
      listenLabel: (badge) => `듣기 (${badge})`,
      hideTranslation: '번역 숨기기',
      showTranslation: '번역 보기',
      nuanceHint: '뉘앙스 힌트',
      pragmaticInsightHeading: '화용적 관점',
      chooseResponseAria: '응답 방식 선택',
    },
    aiParry: {
      title: 'AI 자유 응답',
      clarityPill: '명확성',
      nuanceFacePill: '뉘앙스 · 체면',
      keywordsCounter: (m, t) => `키워드 ${m}/${t}`,
      focusPrefix: '핵심: ',
      yourReplyLabel: '나의 답변',
      listenTitle: (badge) => `상황 대사 듣기 (${badge})`,
      listenShort: '듣기',
      micTitle: (badge) => `마이크로 말하기 연습 (${badge})`,
      listening: '듣는 중...',
      speakMic: '말하기 (마이크)',
      placeholder: '자연스러운 답변을 입력하세요 (Enter로 전송)...',
      evaluatingLive: 'AI가 뉘앙스와 명확성을 분석하고 있습니다...',
      tooShortLive:
        '조금 짧습니다 — 딱딱하게 들리지 않도록 완충 표현을 더해 보세요.',
      matchedReadyLive: (n) => `키워드 ${n}개 일치 · AI 채점 준비 완료`,
      goodLengthLive: '적절한 길이 · 자연스럽다면 키워드를 추가해 보세요',
      suggestedKeywords: '추천 키워드',
      usedKeywordAria: (kw) => `사용된 키워드: ${kw}`,
      insertKeywordAria: (kw) => `키워드 삽입: ${kw}`,
      quickSamples: '빠른 예시',
      speechUnsupportedError:
        '브라우저에서 Web Speech API가 꺼져 있거나 지원되지 않습니다.',
      emptyInputError: '답변을 입력하거나 아래 빠른 예시를 선택해 주세요.',
      tooShortError: '답변이 너무 짧습니다 — 최소 한 구절 이상 완성해 주세요.',
      submittingBtn: 'AI가 화용 뉘앙스를 채점 중...',
      submitBtn: 'AI 코치에게 보내기',
    },
    phrase: {
      title: '3블록 문장 조합',
      multiplierBadge: '1.5× 점수 · 오프라인 채점',
      columns: {
        opening: { title: '도입', hint: '공손한 완충' },
        core: { title: '핵심', hint: '주요 메시지' },
        closer: { title: '마무리', hint: '끝맺음 어조' },
      },
      previewHeading: '조합된 문장',
      projectedVibe: '예상 공감도',
      submitReady: '조합 문장 보내기',
      submitIncomplete: (c) => `3개 블록 모두 선택 (${c}/3)`,
    },
    result: {
      summaryHeading: (site) => `${site} 요약`,
      copied: '복사됨',
      share: '공유',
      defaultMissionTitle: '대화 미션',
      defaultStudentName: '페스티벌 학습자',
      guestName: '게스트',
      scoreLabel: '점수',
      clarityShort: '명확성',
      vibeShort: '공감도',
      paceLabel: '흐름',
      goodTurnsUnit: '적절한 턴',
      paceAdjust: '조정 필요',
      paceSmooth: '매끄러움',
      paceSteady: '안정적',
      takeawayHeading: '뉘앙스 핵심 노트',
      takeawayFallback: '조화와 명확성 유지',
      clarityFull: '전달 명확성',
      vibeFull: '문화적 공감도',
      rubricPrefix: '뉘앙스 메모: ',
      logHeading: (n) => `대화 기록 (${n}턴)`,
      avgShort: '평균',
      turnPrefix: '턴',
      tableHeaders: {
        turn: '턴',
        method: '방식',
        reaction: '반응',
        clarity: '명확성',
        vibe: '공감도',
        points: '점수',
      },
      emotions: {
        neutral: '중립',
        happy: '만족',
        impressed: '높이 평가',
        awkward: '망설임',
        shocked: '놀람',
        angry: '신중함',
      },
      sources: {
        card: '반응 카드',
        phrase: '문장 조합',
        'ai-parry': 'AI 자유 응답',
        timeout: '시간 초과',
      },
      verdicts: {
        knockout: {
          title: '어조 조정이 필요합니다',
          badge: '재검토',
          subtitle: '상호작용 지표가 0에 도달했습니다. 아래 핵심 노트를 확인하세요.',
        },
        excellent: {
          title: '명확하고 문화적으로 조화로운 대화',
          badge: '우수',
          subtitle: '명료하게 전달하면서도 서로의 체면과 유대감을 지켰습니다.',
        },
        passed: {
          title: '대화 미션 완료',
          badge: '통과',
          subtitle: '여러 턴에 걸쳐 자연스러운 대화 흐름을 유지했습니다.',
        },
      },
      meterStatus: {
        good: '좋음',
        steady: '안정적',
        caution: '주의 필요',
        adjust: '조정 필요',
      },
      survey: {
        aria: '간단한 2단계 피드백 설문',
        heading: '간단 피드백 (2단계)',
        savedBadge: '프로필에 저장됨',
        step1: '1단계 · 실제 상황에서의 의사소통 자신감',
        ratingAria: (n) => `5점 중 ${n}점`,
        lowConfidence: '1 · 아직 자신 없음',
        highConfidence: '5 · 매우 자신 있음',
        step2: '2단계 · 가장 효과적이었던 연습 모드',
        modes: {
          cards: { label: '반응 카드', sub: '빠른 A/B/C 비교' },
          'ai-parry': { label: 'AI 자유 응답', sub: '직접 작성하고 AI 피드백 받기' },
          both: { label: '둘 다 병행', sub: '패턴 익힌 뒤 자유 표현' },
        },
        commentLabel: '짧은 메모 (선택)',
        commentPlaceholder: '가장 도움이 되었던 점...',
        submit: '피드백 보내기',
        thanksSaved: '피드백이 저장되었습니다 — 감사합니다!',
        alreadyRecorded: '세션 데이터가 기록되었습니다.',
      },
      shareLines: {
        header: (site) => `${site} — 대화 요약`,
        mission: (title) => `미션: ${title}`,
        stats: (score, c, v) =>
          `점수: ${score} | 명확성 ${c}/100 | 공감도 ${v}/100`,
        pace: (g, t, d) => `흐름: ${g}/${t} 적절한 턴 (${d})`,
        tryAt: (url) => `체험 링크: ${url}`,
      },
      backToHub: (site) => `${site}(으)로 돌아가기`,
      replay: '다시 대화하기',
      homeShop: 'Tò He Craft 공방',
    },
  },
  jp: {
    campaign: {
      missingIdError:
        'URLにクエストID（?id=...）がありません。Quest Studioから再度開くか公開してください。',
      notFoundRemoteError: (id) =>
        `サーバー上にクエスト「${id}」が見つかりませんでした。`,
      loadRemoteError:
        'サーバーからカスタムクエストを読み込めませんでした。もう一度お試しください。',
      invalidFormatError:
        'クエストデータが4ターン対話形式と一致していません。',
      offlineError:
        'D1サーバーに接続できず、この端末にローカルキャッシュもありません。',
      loadingTitle: 'カスタム対話クエストを開いています',
      loadingSubtitle:
        '4ターンの対話、文化ニュアンス基準、Hybrid AI採点を読み込み中…',
      notFoundBadge: '対話ミッションが見つかりません',
      customErrorTitle: 'カスタムクエストを開けません',
      campaignNotFoundTitle: (id) => `トピック「${id}」は存在しません`,
      notFoundDefaultBody:
        '以下の6言語学部キャンペーンまたはフェスティバル実践スペースから選択してください：',
      campaignsHeading: '6言語学部コミュニケーション・キャンペーン',
      landmarksHeading: 'フェスティバルの6つの対話スペース',
      backToStudy: '学習ハブへ戻る',
      homeAtelier: 'グローバル Tò He 工房',
      replayDialogue: 'もう一度話す',
    },
    battle: {
      back: '戻る',
      pointsUnit: '点',
      pointsShort: '点',
      missionBadge: 'ミッション',
      turnCounter: (cur, total) => `ターン ${cur}/${total}`,
      turnBadge: (n) => `ターン 0${n}`,
      metersAria: '対話メーター',
      clarityLabel: '明瞭さ',
      vibeLabel: '調和度',
      pointsLabel: 'スコア',
      meterStatus: {
        good: '良好',
        steady: '安定',
        caution: '要注意',
        adjust: '要調整',
      },
      emotions: {
        neutral: '傾聴中',
        happy: '好意的',
        impressed: '高評価',
        awkward: '戸惑い',
        shocked: '驚き',
        angry: '警戒',
      },
      coachAria: '語用論的分析と表現の提案',
      coachHeading: '文化的視点',
      knockoutTitle: (n) => `ターン0${n}で対話バランスが0になりました`,
      knockoutBody:
        '下の語用論ノートを確認し、切り出し方を調整してみましょう。',
      youSaid: 'あなたの発言',
      voteHelpfulAria: 'AIのフィードバックが役に立った',
      voteUnhelpfulAria: 'AIのフィードバックが的確でない',
      keywordsToRemember: '覚えておきたい表現',
      viewSummary: '対話サマリーを見る',
      nextTurn: '次のターンへ',
      tabs: {
        cards: '反射カード',
        phrase: 'フレーズ組立',
        aiParry: 'AI自由応答',
      },
      meaningPrefix: '意味：',
      listenLabel: (badge) => `聴く (${badge})`,
      hideTranslation: '訳を隠す',
      showTranslation: '訳を見る',
      nuanceHint: 'ニュアンスのヒント',
      pragmaticInsightHeading: '語用論的ポイント',
      chooseResponseAria: '応答方法を選択',
    },
    aiParry: {
      title: 'AI自由応答',
      clarityPill: '明瞭さ',
      nuanceFacePill: 'ニュアンス・面子',
      keywordsCounter: (m, t) => `キーワード ${m}/${t}`,
      focusPrefix: '焦点：',
      yourReplyLabel: 'あなたの返答',
      listenTitle: (badge) => `場面のセリフを聴く (${badge})`,
      listenShort: '聴く',
      micTitle: (badge) => `マイクで発話練習 (${badge})`,
      listening: '聞き取り中...',
      speakMic: '話す (マイク)',
      placeholder: '自然な返答を入力してください（Enterで送信）...',
      evaluatingLive: 'AIがニュアンスと明瞭さを分析中...',
      tooShortLive:
        '少し短すぎます — 唐突な印象を避けるクッション言葉を添えましょう。',
      matchedReadyLive: (n) =>
        `キーワード${n}件一致 · AI採点の準備完了`,
      goodLengthLive: '十分な長さ · 自然ならキーワードを追加してみましょう',
      suggestedKeywords: 'おすすめキーワード',
      usedKeywordAria: (kw) => `使用済みキーワード: ${kw}`,
      insertKeywordAria: (kw) => `キーワードを挿入: ${kw}`,
      quickSamples: 'クイック例文',
      speechUnsupportedError:
        'お使いのブラウザではWeb Speech APIが有効または対応していません。',
      emptyInputError: '返答を入力するか、下の例文を選んでください。',
      tooShortError: '返答が短すぎます — 少なくとも1フレーズ入力してください。',
      submittingBtn: 'AIが語用ニュアンスを採点中...',
      submitBtn: 'AIコーチに送信',
    },
    phrase: {
      title: '3ブロック・フレーズ組立',
      multiplierBadge: '1.5× スコア · オフライン採点',
      columns: {
        opening: { title: '導入', hint: '丁寧なクッション' },
        core: { title: '核心', hint: '主旨の伝達' },
        closer: { title: '結び', hint: '締めのトーン' },
      },
      previewHeading: '組み立てたフレーズ',
      projectedVibe: '予想調和度',
      submitReady: 'フレーズを送信',
      submitIncomplete: (c) => `3ブロックすべて選択 (${c}/3)`,
    },
    result: {
      summaryHeading: (site) => `${site} サマリー`,
      copied: 'コピー済み',
      share: '共有',
      defaultMissionTitle: '対話ミッション',
      defaultStudentName: 'フェスティバル学習者',
      guestName: 'ゲスト',
      scoreLabel: 'スコア',
      clarityShort: '明瞭さ',
      vibeShort: '調和度',
      paceLabel: 'ペース',
      goodTurnsUnit: '適切なターン',
      paceAdjust: '要調整',
      paceSmooth: 'スムーズ',
      paceSteady: '安定',
      takeawayHeading: 'ニュアンスの学び',
      takeawayFallback: '調和と明瞭さを両立',
      clarityFull: '伝達の明瞭さ',
      vibeFull: '文化的調和度',
      rubricPrefix: 'ニュアンス注記：',
      logHeading: (n) => `対話ログ (${n}ターン)`,
      avgShort: '平均',
      turnPrefix: 'ターン',
      tableHeaders: {
        turn: 'ターン',
        method: '方法',
        reaction: '反応',
        clarity: '明瞭さ',
        vibe: '調和度',
        points: '得点',
      },
      emotions: {
        neutral: '中立',
        happy: '満足',
        impressed: '高評価',
        awkward: '戸惑い',
        shocked: '驚き',
        angry: '警戒',
      },
      sources: {
        card: '反射カード',
        phrase: 'フレーズ組立',
        'ai-parry': 'AI自由応答',
        timeout: '時間切れ',
      },
      verdicts: {
        knockout: {
          title: 'トーンの調整が必要です',
          badge: '要復習',
          subtitle:
            '対話指標が0になりました。下の語用論ポイントを確認してください。',
        },
        excellent: {
          title: '明瞭で文化的に調和した対話',
          badge: '優秀',
          subtitle: '分かりやすく伝えつつ、双方の面子と信頼を守れました。',
        },
        passed: {
          title: '対話ミッション完了',
          badge: '合格',
          subtitle: '各ターンで自然な対話の流れを維持できました。',
        },
      },
      meterStatus: {
        good: '良好',
        steady: '安定',
        caution: '要注意',
        adjust: '要調整',
      },
      survey: {
        aria: '2ステップ簡易アンケート',
        heading: 'クイック感想 (2ステップ)',
        savedBadge: 'プロフィールに保存',
        step1: 'ステップ1 · 実場面でのコミュニケーション自信度',
        ratingAria: (n) => `5段階中${n}`,
        lowConfidence: '1 · まだ自信がない',
        highConfidence: '5 · とても自信がある',
        step2: 'ステップ2 · 最も効果的だった練習モード',
        modes: {
          cards: { label: '反射カード', sub: 'A/B/Cを素早く比較' },
          'ai-parry': { label: 'AI自由応答', sub: '自由記述＋AI添削' },
          both: { label: '両方組み合わせ', sub: '型を覚えてから自由表現' },
        },
        commentLabel: 'ひとことメモ（任意）',
        commentPlaceholder: '特に役立ったポイント...',
        submit: '感想を送信',
        thanksSaved: '感想を保存しました — ありがとうございます！',
        alreadyRecorded: 'セッションデータは記録済みです。',
      },
      shareLines: {
        header: (site) => `${site} — 対話サマリー`,
        mission: (title) => `ミッション: ${title}`,
        stats: (score, c, v) =>
          `スコア: ${score} | 明瞭さ ${c}/100 | 調和度 ${v}/100`,
        pace: (g, t, d) => `ペース: ${g}/${t} 適切なターン (${d})`,
        tryAt: (url) => `体験リンク: ${url}`,
      },
      backToHub: (site) => `${site}へ戻る`,
      replay: 'もう一度話す',
      homeShop: 'Tò He Craft 工房',
    },
  },
  fr: {
    campaign: {
      missingIdError:
        'Il manque l’identifiant du scénario (?id=...) dans ce lien. Rouvrez ou republiez depuis Quest Studio.',
      notFoundRemoteError: (id) =>
        `Le scénario « ${id} » est introuvable sur le serveur.`,
      loadRemoteError:
        'Impossible de charger le scénario personnalisé depuis le serveur. Veuillez réessayer.',
      invalidFormatError:
        'Les données du scénario ne respectent pas le format requis en 4 tours.',
      offlineError:
        'Impossible de joindre le serveur D1 et aucun brouillon local n’est disponible sur cet appareil.',
      loadingTitle: 'Ouverture du scénario personnalisé',
      loadingSubtitle:
        'Chargement des 4 tours de dialogue, nuances culturelles et évaluation Hybrid AI…',
      notFoundBadge: 'Mission de dialogue introuvable',
      customErrorTitle: 'Impossible d’ouvrir le scénario personnalisé',
      campaignNotFoundTitle: (id) => `Le thème « ${id} » n’existe pas`,
      notFoundDefaultBody:
        'Choisissez l’une des 6 campagnes de facultés de langues ou un espace de pratique du Festival ci-dessous :',
      campaignsHeading: 'Campagnes des 6 Facultés de Langues',
      landmarksHeading: '6 Espaces de Pratique du Festival',
      backToStudy: 'Retour au hub d’étude',
      homeAtelier: 'Atelier Tò He Mondial',
      replayDialogue: 'Rejouer le dialogue',
    },
    battle: {
      back: 'Retour',
      pointsUnit: 'pts',
      pointsShort: 'pts',
      missionBadge: 'MISSION',
      turnCounter: (cur, total) => `Tour ${cur}/${total}`,
      turnBadge: (n) => `Tour 0${n}`,
      metersAria: 'Indicateurs d’interaction',
      clarityLabel: 'Clarté',
      vibeLabel: 'Harmonie',
      pointsLabel: 'Points',
      meterStatus: {
        good: 'Bon',
        steady: 'Stable',
        caution: 'À surveiller',
        adjust: 'À ajuster',
      },
      emotions: {
        neutral: 'À l’écoute',
        happy: 'Ouvert',
        impressed: 'Impressionné',
        awkward: 'Hésitant',
        shocked: 'Surpris',
        angry: 'Réservé',
      },
      coachAria: 'Analyse pragmatique et conseils de formulation',
      coachHeading: 'Regard culturel',
      knockoutTitle: (n) => `Le fil du dialogue est tombé à 0 au tour 0${n}`,
      knockoutBody:
        'Consultez la note pragmatique ci-dessous pour ajuster votre entrée en matière.',
      youSaid: 'Vous avez dit',
      voteHelpfulAria: 'Marquer l’avis IA comme utile',
      voteUnhelpfulAria: 'Marquer l’avis IA comme peu pertinent',
      keywordsToRemember: 'Expressions clés à retenir',
      viewSummary: 'Voir le bilan du dialogue',
      nextTurn: 'Tour suivant',
      tabs: {
        cards: 'Cartes réflexes',
        phrase: 'Assemblage',
        aiParry: 'Réponse libre IA',
      },
      meaningPrefix: 'Sens : ',
      listenLabel: (badge) => `Écouter (${badge})`,
      hideTranslation: 'Masquer la traduction',
      showTranslation: 'Traduction',
      nuanceHint: 'Indice de nuance',
      pragmaticInsightHeading: 'Perspective pragmatique',
      chooseResponseAria: 'Choisir comment répondre',
    },
    aiParry: {
      title: 'Réponse libre IA',
      clarityPill: 'Clarté',
      nuanceFacePill: 'Nuance & Face',
      keywordsCounter: (m, t) => `Mots-clés ${m}/${t}`,
      focusPrefix: 'Enjeu : ',
      yourReplyLabel: 'Votre réponse',
      listenTitle: (badge) => `Écouter la réplique (${badge})`,
      listenShort: 'Écouter',
      micTitle: (badge) => `S’entraîner à l’oral au micro (${badge})`,
      listening: 'Écoute...',
      speakMic: 'Parler (Micro)',
      placeholder: 'Saisissez une réponse naturelle (Entrée pour envoyer)...',
      evaluatingLive: 'L’IA analyse la nuance et la clarté...',
      tooShortLive:
        'Un peu court — ajoutez une formule d’adoucissement pour éviter un ton abrupt.',
      matchedReadyLive: (n) =>
        `${n} mot(s)-clé(s) trouvé(s) · Prêt pour l’évaluation IA`,
      goodLengthLive:
        'Bonne longueur · Ajoutez un mot-clé si cela reste naturel',
      suggestedKeywords: 'Mots-clés suggérés',
      usedKeywordAria: (kw) => `Mot-clé utilisé : ${kw}`,
      insertKeywordAria: (kw) => `Insérer le mot-clé : ${kw}`,
      quickSamples: 'Exemples rapides',
      speechUnsupportedError:
        'Votre navigateur n’active pas ou ne prend pas en charge Web Speech API.',
      emptyInputError:
        'Saisissez une réponse ou choisissez un exemple rapide ci-dessous.',
      tooShortError:
        'Réponse trop courte — écrivez au moins une expression complète.',
      submittingBtn: 'Évaluation pragmatique IA en cours...',
      submitBtn: 'Envoyer au coach IA',
    },
    phrase: {
      title: 'Assemblage en 3 blocs',
      multiplierBadge: 'Score 1,5× · hors ligne',
      columns: {
        opening: { title: 'Ouverture', hint: 'Formule polie' },
        core: { title: 'Cœur', hint: 'Message principal' },
        closer: { title: 'Clôture', hint: 'Ton final' },
      },
      previewHeading: 'Votre phrase assemblée',
      projectedVibe: 'Harmonie estimée',
      submitReady: 'Envoyer la phrase',
      submitIncomplete: (c) => `Choisissez les 3 blocs (${c}/3)`,
    },
    result: {
      summaryHeading: (site) => `Bilan ${site}`,
      copied: 'Copié',
      share: 'Partager',
      defaultMissionTitle: 'Mission de dialogue',
      defaultStudentName: 'Apprenant du Festival',
      guestName: 'Invité',
      scoreLabel: 'Score',
      clarityShort: 'Clarté',
      vibeShort: 'Harmonie',
      paceLabel: 'Rythme',
      goodTurnsUnit: 'tours adaptés',
      paceAdjust: 'À ajuster',
      paceSmooth: 'Fluide',
      paceSteady: 'Stable',
      takeawayHeading: 'Leçon de nuance',
      takeawayFallback: 'Garder harmonie et clarté',
      clarityFull: 'Clarté du message',
      vibeFull: 'Harmonie culturelle',
      rubricPrefix: 'Note de nuance : ',
      logHeading: (n) => `Journal (${n} tours)`,
      avgShort: 'Moy.',
      turnPrefix: 'Tour',
      tableHeaders: {
        turn: 'Tour',
        method: 'Mode',
        reaction: 'Réaction',
        clarity: 'Clarté',
        vibe: 'Harmonie',
        points: 'Points',
      },
      emotions: {
        neutral: 'Neutre',
        happy: 'Satisfait',
        impressed: 'Impressionné',
        awkward: 'Hésitant',
        shocked: 'Surpris',
        angry: 'Réservé',
      },
      sources: {
        card: 'Cartes réflexes',
        phrase: 'Assemblage',
        'ai-parry': 'Réponse libre IA',
        timeout: 'Temps écoulé',
      },
      verdicts: {
        knockout: {
          title: 'Nuance à ajuster',
          badge: 'À REVOIR',
          subtitle:
            'Un indicateur d’interaction est tombé à 0. Consultez la leçon ci-dessous.',
        },
        excellent: {
          title: 'Échange clair et harmonieux',
          badge: 'EXCELLENT',
          subtitle:
            'Message limpide tout en préservant la face et l’entente mutuelle.',
        },
        passed: {
          title: 'Mission de dialogue réussie',
          badge: 'VALIDÉ',
          subtitle: 'Rythme d’échange naturel maintenu au fil des tours.',
        },
      },
      meterStatus: {
        good: 'Bon',
        steady: 'Stable',
        caution: 'À surveiller',
        adjust: 'À ajuster',
      },
      survey: {
        aria: 'Sondage rapide en 2 étapes',
        heading: 'Avis rapide (2 étapes)',
        savedBadge: 'Enregistré au profil',
        step1: 'Étape 1 · Confiance pour communiquer en situation réelle',
        ratingAria: (n) => `Niveau ${n} sur 5`,
        lowConfidence: '1 · Peu confiant',
        highConfidence: '5 · Très confiant',
        step2: 'Étape 2 · Mode d’entraînement le plus utile',
        modes: {
          cards: { label: 'Cartes réflexes', sub: 'Comparaison rapide A/B/C' },
          'ai-parry': {
            label: 'Réponse libre IA',
            sub: 'Rédiger et recevoir un retour IA',
          },
          both: {
            label: 'Les deux',
            sub: 'Modèles d’abord, expression libre ensuite',
          },
        },
        commentLabel: 'Note courte (facultatif)',
        commentPlaceholder: 'Ce qui vous a le plus aidé...',
        submit: 'Envoyer l’avis',
        thanksSaved: 'Votre avis a été enregistré — merci beaucoup !',
        alreadyRecorded: 'Les données de session ont été enregistrées.',
      },
      shareLines: {
        header: (site) => `${site} — Bilan du dialogue`,
        mission: (title) => `Mission : ${title}`,
        stats: (score, c, v) =>
          `Score : ${score} | Clarté ${c}/100 | Harmonie ${v}/100`,
        pace: (g, t, d) => `Rythme : ${g}/${t} tours adaptés (${d})`,
        tryAt: (url) => `Essayer sur : ${url}`,
      },
      backToHub: (site) => `Retour à ${site}`,
      replay: 'Rejouer',
      homeShop: 'Atelier Tò He Craft',
    },
  },
  cn: {
    campaign: {
      missingIdError:
        '链接中缺少剧本编号（?id=...）。请从 Quest Studio 重新打开或发布。',
      notFoundRemoteError: (id) => `服务器上未找到编号为“${id}”的剧本。`,
      loadRemoteError: '无法从服务器加载自定义剧本，请重试。',
      invalidFormatError: '剧本数据不符合 4 轮对话格式要求。',
      offlineError: '无法连接 D1 服务器，且当前设备没有本地缓存草稿。',
      loadingTitle: '正在打开自定义对话剧本',
      loadingSubtitle: '正在加载 4 轮对话、文化语境细则与 Hybrid AI 评分…',
      notFoundBadge: '未找到对话任务',
      customErrorTitle: '无法打开自定义剧本',
      campaignNotFoundTitle: (id) => `主题“${id}”不存在`,
      notFoundDefaultBody:
        '请从下方 6 大语言学院活动或文化节练习空间中选择一项：',
      campaignsHeading: '6 大语言学院交际活动',
      landmarksHeading: '文化节 6 大交流空间',
      backToStudy: '返回学习大厅',
      homeAtelier: '全球 Tò He 工坊',
      replayDialogue: '再聊一次',
    },
    battle: {
      back: '返回',
      pointsUnit: '分',
      pointsShort: '分',
      missionBadge: '任务',
      turnCounter: (cur, total) => `第 ${cur}/${total} 轮`,
      turnBadge: (n) => `第 0${n} 轮`,
      metersAria: '互动指标',
      clarityLabel: '清晰度',
      vibeLabel: '融洽度',
      pointsLabel: '得分',
      meterStatus: {
        good: '良好',
        steady: '稳定',
        caution: '需留意',
        adjust: '需调整',
      },
      emotions: {
        neutral: '倾听中',
        happy: '开放友好',
        impressed: '高度认可',
        awkward: '略显犹豫',
        shocked: '感到意外',
        angry: '较为谨慎',
      },
      coachAria: '语用分析与表达建议',
      coachHeading: '文化视角',
      knockoutTitle: (n) => `第 0${n} 轮对话流畅度降至 0`,
      knockoutBody: '请查看下方语用说明，调整开场表达方式。',
      youSaid: '你说的话',
      voteHelpfulAria: '标记 AI 建议有帮助',
      voteUnhelpfulAria: '标记 AI 建议不够贴切',
      keywordsToRemember: '值得记住的表达',
      viewSummary: '查看对话总结',
      nextTurn: '继续下一轮',
      tabs: {
        cards: '反应卡',
        phrase: '拼接句子',
        aiParry: 'AI 自由回应',
      },
      meaningPrefix: '释义：',
      listenLabel: (badge) => `收听 (${badge})`,
      hideTranslation: '隐藏译文',
      showTranslation: '查看译文',
      nuanceHint: '语境提示',
      pragmaticInsightHeading: '语用洞察',
      chooseResponseAria: '选择回应方式',
    },
    aiParry: {
      title: 'AI 自由回应',
      clarityPill: '清晰度',
      nuanceFacePill: '语境与体面',
      keywordsCounter: (m, t) => `关键词 ${m}/${t}`,
      focusPrefix: '重点：',
      yourReplyLabel: '你的回复',
      listenTitle: (badge) => `收听情境台词 (${badge})`,
      listenShort: '收听',
      micTitle: (badge) => `通过麦克风练习口语 (${badge})`,
      listening: '正在聆听...',
      speakMic: '语音输入',
      placeholder: '输入自然的回复（按 Enter 发送）...',
      evaluatingLive: 'AI 正在分析语境与清晰度...',
      tooShortLive: '内容略短 — 加上礼貌缓冲语可避免显得生硬。',
      matchedReadyLive: (n) => `已匹配 ${n} 个关键词 · 可提交 AI 评分`,
      goodLengthLive: '长度合适 · 如自然可再融入关键词',
      suggestedKeywords: '推荐关键词',
      usedKeywordAria: (kw) => `已使用关键词 ${kw}`,
      insertKeywordAria: (kw) => `插入关键词 ${kw}`,
      quickSamples: '快捷范例',
      speechUnsupportedError: '您的浏览器未开启或不支持 Web Speech API。',
      emptyInputError: '请输入回复或选择下方快捷范例。',
      tooShortError: '回复过短 — 请至少写出一句完整短语。',
      submittingBtn: 'AI 正在评分语用表现...',
      submitBtn: '提交给 AI 教练',
    },
    phrase: {
      title: '三段式拼句',
      multiplierBadge: '1.5× 得分 · 离线即评',
      columns: {
        opening: { title: '开场', hint: '礼貌缓冲' },
        core: { title: '核心', hint: '主要信息' },
        closer: { title: '收尾', hint: '结束语气' },
      },
      previewHeading: '你拼接的句子',
      projectedVibe: '预计融洽度',
      submitReady: '发送拼接句',
      submitIncomplete: (c) => `请选齐 3 段 (${c}/3)`,
    },
    result: {
      summaryHeading: (site) => `${site} 总结`,
      copied: '已复制',
      share: '分享',
      defaultMissionTitle: '对话任务',
      defaultStudentName: '文化节学员',
      guestName: '访客',
      scoreLabel: '得分',
      clarityShort: '清晰度',
      vibeShort: '融洽度',
      paceLabel: '节奏',
      goodTurnsUnit: '轮契合',
      paceAdjust: '需调整',
      paceSmooth: '流畅',
      paceSteady: '稳定',
      takeawayHeading: '语境要点',
      takeawayFallback: '兼顾融洽与清晰',
      clarityFull: '表达清晰度',
      vibeFull: '文化融洽度',
      rubricPrefix: '语境备注：',
      logHeading: (n) => `对话记录（共 ${n} 轮）`,
      avgShort: '均分',
      turnPrefix: '第',
      tableHeaders: {
        turn: '轮次',
        method: '方式',
        reaction: '对方反应',
        clarity: '清晰度',
        vibe: '融洽度',
        points: '得分',
      },
      emotions: {
        neutral: '中性',
        happy: '满意',
        impressed: '高度认可',
        awkward: '犹豫',
        shocked: '意外',
        angry: '谨慎',
      },
      sources: {
        card: '反应卡',
        phrase: '拼句模式',
        'ai-parry': 'AI 自由回应',
        timeout: '超时',
      },
      verdicts: {
        knockout: {
          title: '语气需要调整',
          badge: '需复盘',
          subtitle: '有互动指标降至 0，请查看下方语境要点。',
        },
        excellent: {
          title: '表达清晰且契合文化语境',
          badge: '优秀',
          subtitle: '清晰传达想法，同时兼顾双方体面与默契。',
        },
        passed: {
          title: '完成对话任务',
          badge: '达标',
          subtitle: '在各轮交流中保持了自然的沟通节奏。',
        },
      },
      meterStatus: {
        good: '良好',
        steady: '稳定',
        caution: '需留意',
        adjust: '需调整',
      },
      survey: {
        aria: '2 步快速反馈',
        heading: '快速反馈（2 步）',
        savedBadge: '已存至档案',
        step1: '第 1 步 · 实战交流的自信程度',
        ratingAria: (n) => `${n} 分（满分 5 分）`,
        lowConfidence: '1 · 还不够自信',
        highConfidence: '5 · 非常自信',
        step2: '第 2 步 · 哪种模式最有帮助？',
        modes: {
          cards: { label: '反应卡', sub: '快速对比 A/B/C' },
          'ai-parry': { label: 'AI 自由回应', sub: '自主作答并获 AI 点评' },
          both: { label: '两者结合', sub: '先熟范式，再自由表达' },
        },
        commentLabel: '简短留言（可选）',
        commentPlaceholder: '本次练习中你觉得最有帮助的地方...',
        submit: '提交反馈',
        thanksSaved: '已保存你的反馈 — 非常感谢！',
        alreadyRecorded: '本次练习数据已记录。',
      },
      shareLines: {
        header: (site) => `${site} — 对话总结`,
        mission: (title) => `任务：${title}`,
        stats: (score, c, v) =>
          `得分：${score} | 清晰度 ${c}/100 | 融洽度 ${v}/100`,
        pace: (g, t, d) => `节奏：${g}/${t} 轮契合（${d}）`,
        tryAt: (url) => `体验地址：${url}`,
      },
      backToHub: (site) => `返回 ${site}`,
      replay: '再聊一次',
      homeShop: 'Tò He Craft 工坊',
    },
  },
  ru: {
    campaign: {
      missingIdError:
        'В ссылке отсутствует ID сценария (?id=...). Откройте или опубликуйте его снова из Quest Studio.',
      notFoundRemoteError: (id) =>
        `Сценарий «${id}» не найден на сервере.`,
      loadRemoteError:
        'Не удалось загрузить пользовательский сценарий с сервера. Попробуйте ещё раз.',
      invalidFormatError:
        'Данные сценария не соответствуют формату диалога из 4 реплик.',
      offlineError:
        'Нет связи с сервером D1, и на этом устройстве нет локальной копии.',
      loadingTitle: 'Открываем пользовательский сценарий',
      loadingSubtitle:
        'Загрузка 4 реплик диалога, культурных нюансов и оценки Hybrid AI…',
      notFoundBadge: 'Диалоговая миссия не найдена',
      customErrorTitle: 'Не удалось открыть сценарий',
      campaignNotFoundTitle: (id) => `Тема «${id}» не существует`,
      notFoundDefaultBody:
        'Выберите одну из 6 кампаний языковых факультетов или пространство практики Фестиваля ниже:',
      campaignsHeading: 'Кампании 6 языковых факультетов',
      landmarksHeading: '6 пространств общения на Фестивале',
      backToStudy: 'В учебный центр',
      homeAtelier: 'Мировая лавка Tò He',
      replayDialogue: 'Сыграть снова',
    },
    battle: {
      back: 'Назад',
      pointsUnit: 'очк.',
      pointsShort: 'очк.',
      missionBadge: 'МИССИЯ',
      turnCounter: (cur, total) => `Ход ${cur}/${total}`,
      turnBadge: (n) => `Ход 0${n}`,
      metersAria: 'Показатели общения',
      clarityLabel: 'Ясность',
      vibeLabel: 'Гармония',
      pointsLabel: 'Очки',
      meterStatus: {
        good: 'Отлично',
        steady: 'Стабильно',
        caution: 'Осторожнее',
        adjust: 'Нужна правка',
      },
      emotions: {
        neutral: 'Слушает',
        happy: 'Открыт',
        impressed: 'Впечатлён',
        awkward: 'Сомневается',
        shocked: 'Удивлён',
        angry: 'Сдержан',
      },
      coachAria: 'Прагматический разбор и советы по формулировке',
      coachHeading: 'Культурный взгляд',
      knockoutTitle: (n) => `Ритм диалога упал до 0 на ходе 0${n}`,
      knockoutBody:
        'Изучите прагматическую заметку ниже, чтобы скорректировать начало фразы.',
      youSaid: 'Вы сказали',
      voteHelpfulAria: 'Отметить совет ИИ полезным',
      voteUnhelpfulAria: 'Отметить совет ИИ неточным',
      keywordsToRemember: 'Ключевые выражения',
      viewSummary: 'Итоги диалога',
      nextTurn: 'Следующий ход',
      tabs: {
        cards: 'Карточки',
        phrase: 'Конструктор',
        aiParry: 'Свободный ответ ИИ',
      },
      meaningPrefix: 'Перевод: ',
      listenLabel: (badge) => `Слушать (${badge})`,
      hideTranslation: 'Скрыть перевод',
      showTranslation: 'Перевод',
      nuanceHint: 'Подсказка нюанса',
      pragmaticInsightHeading: 'Прагматический ориентир',
      chooseResponseAria: 'Выберите способ ответа',
    },
    aiParry: {
      title: 'Свободный ответ ИИ',
      clarityPill: 'Ясность',
      nuanceFacePill: 'Нюанс и лицо',
      keywordsCounter: (m, t) => `Ключевые слова ${m}/${t}`,
      focusPrefix: 'Фокус: ',
      yourReplyLabel: 'Ваш ответ',
      listenTitle: (badge) => `Прослушать реплику (${badge})`,
      listenShort: 'Слушать',
      micTitle: (badge) => `Практиковать речь через микрофон (${badge})`,
      listening: 'Слушаю...',
      speakMic: 'Сказать (Мик)',
      placeholder: 'Введите естественный ответ (Enter — отправить)...',
      evaluatingLive: 'ИИ оценивает нюанс и ясность...',
      tooShortLive:
        'Коротковато — добавьте вежливое смягчение, чтобы фраза не звучала резко.',
      matchedReadyLive: (n) =>
        `Совпало слов: ${n} · Готово к оценке ИИ`,
      goodLengthLive:
        'Хорошая длина · Добавьте ключевое слово, если оно уместно',
      suggestedKeywords: 'Рекомендуемые слова',
      usedKeywordAria: (kw) => `Использовано слово: ${kw}`,
      insertKeywordAria: (kw) => `Вставить слово: ${kw}`,
      quickSamples: 'Быстрые примеры',
      speechUnsupportedError:
        'В вашем браузере отключён или не поддерживается Web Speech API.',
      emptyInputError: 'Введите ответ или выберите быстрый пример ниже.',
      tooShortError:
        'Ответ слишком короткий — напишите хотя бы одну цельную фразу.',
      submittingBtn: 'ИИ оценивает прагматику...',
      submitBtn: 'Отправить ИИ-наставнику',
    },
    phrase: {
      title: 'Конструктор из 3 блоков',
      multiplierBadge: '1.5× очков · офлайн',
      columns: {
        opening: { title: 'Вступление', hint: 'Вежливый буфер' },
        core: { title: 'Суть', hint: 'Главная мысль' },
        closer: { title: 'Финал', hint: 'Тон завершения' },
      },
      previewHeading: 'Собранная фраза',
      projectedVibe: 'Ожидаемая гармония',
      submitReady: 'Отправить фразу',
      submitIncomplete: (c) => `Выберите все 3 блока (${c}/3)`,
    },
    result: {
      summaryHeading: (site) => `Итоги ${site}`,
      copied: 'Скопировано',
      share: 'Поделиться',
      defaultMissionTitle: 'Диалоговая миссия',
      defaultStudentName: 'Участник Фестиваля',
      guestName: 'Гость',
      scoreLabel: 'Очки',
      clarityShort: 'Ясность',
      vibeShort: 'Гармония',
      paceLabel: 'Темп',
      goodTurnsUnit: 'удачных ходов',
      paceAdjust: 'Нужна правка',
      paceSmooth: 'Плавно',
      paceSteady: 'Стабильно',
      takeawayHeading: 'Главный нюанс',
      takeawayFallback: 'Сохраняйте гармонию и ясность',
      clarityFull: 'Ясность мысли',
      vibeFull: 'Культурная гармония',
      rubricPrefix: 'Заметка о нюансе: ',
      logHeading: (n) => `Журнал (${n} ходов)`,
      avgShort: 'Сред.',
      turnPrefix: 'Ход',
      tableHeaders: {
        turn: 'Ход',
        method: 'Режим',
        reaction: 'Реакция',
        clarity: 'Ясность',
        vibe: 'Гармония',
        points: 'Очки',
      },
      emotions: {
        neutral: 'Нейтрально',
        happy: 'Доволен',
        impressed: 'Впечатлён',
        awkward: 'Сомнение',
        shocked: 'Удивление',
        angry: 'Сдержанно',
      },
      sources: {
        card: 'Карточки',
        phrase: 'Конструктор',
        'ai-parry': 'Свободный ответ ИИ',
        timeout: 'Время вышло',
      },
      verdicts: {
        knockout: {
          title: 'Нужно скорректировать тон',
          badge: 'НА РАЗБОР',
          subtitle:
            'Один из показателей упал до 0. Посмотрите заметку ниже.',
        },
        excellent: {
          title: 'Ясное и тактичное общение',
          badge: 'ОТЛИЧНО',
          subtitle:
            'Вы чётко донесли мысль, сохранив уважение и взаимопонимание.',
        },
        passed: {
          title: 'Диалоговая миссия пройдена',
          badge: 'ЗАЧЁТ',
          subtitle: 'Естественный ритм общения сохранён на протяжении ходов.',
        },
      },
      meterStatus: {
        good: 'Отлично',
        steady: 'Стабильно',
        caution: 'Осторожнее',
        adjust: 'Нужна правка',
      },
      survey: {
        aria: 'Быстрый опрос из 2 шагов',
        heading: 'Быстрый отзыв (2 шага)',
        savedBadge: 'В профиль',
        step1: 'Шаг 1 · Уверенность в реальном общении',
        ratingAria: (n) => `Оценка ${n} из 5`,
        lowConfidence: '1 · Пока неуверенно',
        highConfidence: '5 · Очень уверенно',
        step2: 'Шаг 2 · Какой режим помог лучше всего?',
        modes: {
          cards: { label: 'Карточки', sub: 'Быстрое сравнение A/B/C' },
          'ai-parry': {
            label: 'Свободный ответ ИИ',
            sub: 'Свой текст и разбор от ИИ',
          },
          both: {
            label: 'Оба режима',
            sub: 'Сначала шаблоны, затем свой ответ',
          },
        },
        commentLabel: 'Короткая заметка (необязательно)',
        commentPlaceholder: 'Что оказалось самым полезным...',
        submit: 'Отправить отзыв',
        thanksSaved: 'Ваш отзыв сохранён — большое спасибо!',
        alreadyRecorded: 'Данные сессии записаны.',
      },
      shareLines: {
        header: (site) => `${site} — Итоги диалога`,
        mission: (title) => `Миссия: ${title}`,
        stats: (score, c, v) =>
          `Очки: ${score} | Ясность ${c}/100 | Гармония ${v}/100`,
        pace: (g, t, d) => `Темп: ${g}/${t} удачных ходов (${d})`,
        tryAt: (url) => `Попробовать: ${url}`,
      },
      backToHub: (site) => `Назад в ${site}`,
      replay: 'Сыграть снова',
      homeShop: 'Лавка Tò He Craft',
    },
  },
  vi: {
    campaign: {
      missingIdError:
        'Đường dẫn chưa có mã kịch bản (?id=...). Hãy mở hoặc xuất bản lại từ Quest Studio.',
      notFoundRemoteError: (id) =>
        `Không tìm thấy kịch bản mã “${id}” trên máy chủ.`,
      loadRemoteError:
        'Không thể tải kịch bản tùy chỉnh từ máy chủ. Vui lòng thử lại.',
      invalidFormatError:
        'Dữ liệu kịch bản chưa đúng định dạng 4 lượt hội thoại.',
      offlineError:
        'Không kết nối được tới máy chủ D1 và chưa có bản lưu tạm trên thiết bị này.',
      loadingTitle: 'Đang mở kịch bản hội thoại tùy chỉnh',
      loadingSubtitle:
        'Đang nạp 4 lượt đối thoại, sắc thái văn hóa và bộ chấm Hybrid AI…',
      notFoundBadge: 'Không tìm thấy nhiệm vụ hội thoại',
      customErrorTitle: 'Không thể mở kịch bản tùy chỉnh',
      campaignNotFoundTitle: (id) => `Chủ đề “${id}” không tồn tại`,
      notFoundDefaultBody:
        'Vui lòng chọn một trong các chiến dịch 6 Khoa Ngôn ngữ hoặc không gian thực hành tại khuôn viên Festival bên dưới:',
      campaignsHeading: 'Chiến dịch giao tiếp 6 Khoa Festival',
      landmarksHeading: '6 Không gian giao tiếp tại Festival',
      backToStudy: 'Quay về sảnh học thuật',
      homeAtelier: 'Tiệm Tò He Toàn Cầu',
      replayDialogue: 'Trò chuyện lại',
    },
    battle: {
      back: 'Quay về',
      pointsUnit: 'điểm',
      pointsShort: 'đ',
      missionBadge: 'NHIỆM VỤ',
      turnCounter: (cur, total) => `Lượt ${cur}/${total}`,
      turnBadge: (n) => `Lượt 0${n}`,
      metersAria: 'Chỉ số tương tác',
      clarityLabel: 'Rõ ý',
      vibeLabel: 'Đồng điệu',
      pointsLabel: 'Điểm',
      meterStatus: {
        good: 'Tốt',
        steady: 'Ổn định',
        caution: 'Cần lưu ý',
        adjust: 'Cần điều chỉnh',
      },
      emotions: {
        neutral: 'Đang lắng nghe',
        happy: 'Cởi mở',
        impressed: 'Đánh giá cao',
        awkward: 'Ngập ngừng',
        shocked: 'Bất ngờ',
        angry: 'Dè dặt',
      },
      coachAria: 'Phân tích ngữ dụng và gợi ý diễn đạt',
      coachHeading: 'Góc nhìn văn hóa',
      knockoutTitle: (n) => `Nhịp hội thoại chạm ngưỡng 0 tại lượt 0${n}`,
      knockoutBody: 'Xem ghi chú ngữ dụng bên dưới để điều chỉnh cách mở lời.',
      youSaid: 'Bạn đã nói',
      voteHelpfulAria: 'Góp ý AI hữu ích',
      voteUnhelpfulAria: 'Góp ý AI chưa sát',
      keywordsToRemember: 'Từ khóa nên nhớ',
      viewSummary: 'Xem tổng kết hội thoại',
      nextTurn: 'Tiếp tục lượt sau',
      tabs: {
        cards: 'Thẻ phản xạ',
        phrase: 'Ghép câu',
        aiParry: 'Phản biện AI',
      },
      meaningPrefix: 'Nghĩa: ',
      listenLabel: (badge) => `Nghe (${badge})`,
      hideTranslation: 'Ẩn bản dịch',
      showTranslation: 'Dịch nghĩa',
      nuanceHint: 'Gợi ý sắc thái',
      pragmaticInsightHeading: 'Góc nhìn ngữ dụng',
      chooseResponseAria: 'Chọn cách phản hồi',
    },
    aiParry: {
      title: 'Phản biện AI',
      clarityPill: 'Rõ ý',
      nuanceFacePill: 'Sắc thái & Thể diện',
      keywordsCounter: (m, t) => `Từ khóa ${m}/${t}`,
      focusPrefix: 'Trọng tâm: ',
      yourReplyLabel: 'Câu trả lời của bạn',
      listenTitle: (badge) => `Nghe câu thoại tình huống (${badge})`,
      listenShort: 'Nghe',
      micTitle: (badge) => `Luyện nói phản hồi qua micro (${badge})`,
      listening: 'Đang nghe...',
      speakMic: 'Nói (Mic)',
      placeholder: 'Nhập câu phản hồi tự nhiên (Enter để gửi)...',
      evaluatingLive: 'AI đang phân tích sắc thái & độ rõ ý...',
      tooShortLive: 'Câu còn ngắn — thêm lớp đệm lịch sự để tránh cộc lốc.',
      matchedReadyLive: (n) => `Khớp ${n} từ khóa · Sẵn sàng gửi AI chấm`,
      goodLengthLive: 'Đủ độ dài · Chèn thêm từ khóa nếu phù hợp',
      suggestedKeywords: 'Từ khóa gợi ý',
      usedKeywordAria: (kw) => `Đã dùng từ khóa ${kw}`,
      insertKeywordAria: (kw) => `Chèn từ khóa ${kw}`,
      quickSamples: 'Mẫu nhanh',
      speechUnsupportedError:
        'Trình duyệt của bạn chưa bật hoặc chưa hỗ trợ Web Speech API.',
      emptyInputError: 'Nhập phản hồi hoặc chọn một mẫu gợi ý bên dưới.',
      tooShortError: 'Phản hồi quá ngắn — viết ít nhất một cụm từ hoàn chỉnh.',
      submittingBtn: 'AI đang chấm ngữ dụng...',
      submitBtn: 'Gửi phản biện AI',
    },
    phrase: {
      title: 'Ghép câu 3 khối',
      multiplierBadge: '1.5× điểm · chấm offline',
      columns: {
        opening: { title: 'Mở lời', hint: 'Lớp đệm lịch sự' },
        core: { title: 'Nội dung', hint: 'Thông điệp chính' },
        closer: { title: 'Kết câu', hint: 'Tông giọng kết thúc' },
      },
      previewHeading: 'Câu ghép của bạn',
      projectedVibe: 'Đồng điệu dự kiến',
      submitReady: 'Gửi câu ghép',
      submitIncomplete: (c) => `Chọn đủ 3 khối (${c}/3)`,
    },
    result: {
      summaryHeading: (site) => `Tổng kết ${site}`,
      copied: 'Đã chép',
      share: 'Chia sẻ',
      defaultMissionTitle: 'Nhiệm vụ giao tiếp',
      defaultStudentName: 'Sinh viên Festival',
      guestName: 'Khách',
      scoreLabel: 'Điểm',
      clarityShort: 'Rõ ý',
      vibeShort: 'Đồng điệu',
      paceLabel: 'Nhịp độ',
      goodTurnsUnit: 'lượt hợp',
      paceAdjust: 'Cần điều chỉnh',
      paceSmooth: 'Mượt mà',
      paceSteady: 'Ổn định',
      takeawayHeading: 'Bài học sắc thái',
      takeawayFallback: 'Giữ hài hòa & rõ ý',
      clarityFull: 'Mức độ rõ ý',
      vibeFull: 'Đồng điệu văn hóa',
      rubricPrefix: 'Ghi chú sắc thái: ',
      logHeading: (n) => `Nhật ký (${n} lượt)`,
      avgShort: 'TB',
      turnPrefix: 'Lượt',
      tableHeaders: {
        turn: 'Lượt',
        method: 'Phương thức',
        reaction: 'Phản ứng',
        clarity: 'Rõ ý',
        vibe: 'Đồng điệu',
        points: 'Điểm',
      },
      emotions: {
        neutral: 'Trung lập',
        happy: 'Hài lòng',
        impressed: 'Đánh giá cao',
        awkward: 'Ngập ngừng',
        shocked: 'Bất ngờ',
        angry: 'Dè dặt',
      },
      sources: {
        card: 'Thẻ phản xạ',
        phrase: 'Ghép cấu trúc',
        'ai-parry': 'Phản biện AI',
        timeout: 'Hết giờ',
      },
      verdicts: {
        knockout: {
          title: 'Cần điều chỉnh sắc thái',
          badge: 'CẦN RÀ SOÁT',
          subtitle:
            'Một chỉ số tương tác chạm mức 0. Xem lại bài học bên dưới.',
        },
        excellent: {
          title: 'Giao tiếp rõ ý & đồng điệu',
          badge: 'XUẤT SẮC',
          subtitle: 'Truyền đạt mạch lạc và giữ trọn thể diện đôi bên.',
        },
        passed: {
          title: 'Hoàn thành nhiệm vụ hội thoại',
          badge: 'ĐẠT CHUẨN',
          subtitle: 'Duy trì mạch giao tiếp tự nhiên qua các lượt trao đổi.',
        },
      },
      meterStatus: {
        good: 'Tốt',
        steady: 'Ổn định',
        caution: 'Cần lưu ý',
        adjust: 'Cần điều chỉnh',
      },
      survey: {
        aria: 'Khảo sát nhanh 2 bước',
        heading: 'Góp ý nhanh (2 bước)',
        savedBadge: 'Lưu vào Hồ sơ',
        step1: 'Bước 1 · Mức độ tự tin khi giao tiếp thực tế',
        ratingAria: (n) => `Mức ${n} trên 5`,
        lowConfidence: '1 · Chưa tự tin',
        highConfidence: '5 · Rất tự tin',
        step2: 'Bước 2 · Chế độ giúp bạn luyện hiệu quả nhất',
        modes: {
          cards: { label: 'Thẻ phản xạ', sub: 'Đối chiếu nhanh A/B/C' },
          'ai-parry': { label: 'Phản biện AI', sub: 'Tự soạn & AI góp ý' },
          both: {
            label: 'Kết hợp cả hai',
            sub: 'Quen mẫu rồi tự diễn đạt',
          },
        },
        commentLabel: 'Ghi chú ngắn (không bắt buộc)',
        commentPlaceholder: 'Điểm bạn thấy hữu ích nhất...',
        submit: 'Gửi phản hồi',
        thanksSaved: 'Đã lưu góp ý của bạn — cảm ơn rất nhiều!',
        alreadyRecorded: 'Dữ liệu phiên đã được ghi nhận.',
      },
      shareLines: {
        header: (site) => `${site} — Tổng kết hội thoại`,
        mission: (title) => `Nhiệm vụ: ${title}`,
        stats: (score, c, v) =>
          `Điểm: ${score} | Rõ ý ${c}/100 | Đồng điệu ${v}/100`,
        pace: (g, t, d) => `Nhịp độ: ${g}/${t} lượt phù hợp (${d})`,
        tryAt: (url) => `Trải nghiệm tại: ${url}`,
      },
      backToHub: (site) => `Quay về ${site}`,
      replay: 'Trò chuyện lại',
      homeShop: 'Tiệm Tò He Craft',
    },
  },
};

export function getPlayCopy(lang: GameLangId): PlayCopy {
  return PLAY_COPY[lang] ?? PLAY_COPY.en;
}
