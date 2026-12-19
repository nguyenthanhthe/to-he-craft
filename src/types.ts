/**
 * Nuance · Tò He — Core data contracts
 * 100% offline deterministic game. No API types, no `any`.
 */

/* ============================== Profile ============================== */

export const ULIS_FACULTIES = [
  'Khoa Ngôn ngữ và Văn hóa Anh',
  'Khoa Ngôn ngữ và Văn hóa Nhật Bản',
  'Khoa Ngôn ngữ và Văn hóa Trung Quốc',
  'Khoa Ngôn ngữ và Văn hóa Hàn Quốc',
  'Khoa Ngôn ngữ và Văn hóa Pháp',
  'THPT Chuyên Ngoại ngữ (CNN)',
  'Trường ĐH Công nghệ (UET - Liên ngành)',
] as const;

export type ULISFaculty = (typeof ULIS_FACULTIES)[number];

export interface PlayerProfile {
  nickname: string;
  faculty: ULISFaculty | null;
}

/* ============================== Gameplay ============================= */

export type NPCEmotion =
  | 'neutral'
  | 'happy'
  | 'impressed'
  | 'awkward'
  | 'shocked'
  | 'angry';

export type CardColor = 'red' | 'blue' | 'amber';

export type InputMode = 'cards' | 'phrase' | 'ai-parry';

export type Difficulty = 'Dễ thở' | 'Khó nhằn' | 'Ác mộng Văn hóa';

/** One of the 3 instant Kahoot response cards. */
export interface TacticalCard {
  id: string;
  colorTheme: CardColor;
  /** Foreign-language utterance the player "says". */
  responseText: string;
  /** Brief hint of what it literally means (Vietnamese). */
  vietnameseSubtext: string;
  /** -35 .. +25 */
  clarityDelta: number;
  /** -45 .. +30 */
  vibeDelta: number;
  npcEmotion: NPCEmotion;
  npcReply: string;
  culturalNoteTitle: string;
  culturalNoteBody: string;
}

/** One selectable block of the 3×3×3 phrase-crafting matrix. */
export interface PhraseBlock {
  id: string;
  text: string;
  clarityDelta: number;
  vibeDelta: number;
  /** Only for the closer column — shown in the resolution drawer. */
  feedbackHint?: string;
}

export type PhraseColumnKey = 'opening' | 'core' | 'closer';

export interface PhraseColumns {
  /** Column 1 — Opening / Politeness Cushion (3 options) */
  opening: PhraseBlock[];
  /** Column 2 — Core Pragmatic Message (3 options) */
  core: PhraseBlock[];
  /** Column 3 — Cultural Tone / Closer (3 options, carries feedbackHint) */
  closer: PhraseBlock[];
}

export interface QuestTurn {
  turnNumber: number;
  /** Who is speaking this turn (multi-NPC quests). */
  speakerName: string;
  speakerEmoji: string;
  locationBadge: string;
  /** Narrative setup in Vietnamese. */
  situationContext: string;
  /** The NPC's foreign-language dialogue. */
  npcLine: string;
  /** Vietnamese translation (toggleable in UI). */
  npcTranslation: string;
  /** Hidden rubric describing the pragmatically correct response. */
  culturalTrapRubric: string;
  /** Short label used by the Pilot Report "most failed trap" stat. */
  trapName: string;
  /** Golden keywords surfaced in the debrief card. */
  expectedKeywords: string[];
  cards: [TacticalCard, TacticalCard, TacticalCard];
  phraseColumns: PhraseColumns;
  /** Optional quick-chip suggestions for Tab 3 (Free-form AI Parry). */
  parryExamples?: string[];
  /** Optional custom countdown duration (defaults to 20s). */
  timeLimitSeconds?: number;
}

/* ============================== Campus ============================ */

/** A single box in the procedural low-poly diorama. */
export interface MeshPart {
  pos: [number, number, number];
  scale: [number, number, number];
  color: string;
  rotationY?: number;
}

export interface CampusLandmark {
  id: string;
  name: string;
  questTitle: string;
  difficulty: Difficulty;
  languageBadge: string;
  npcName: string;
  npcRole: string;
  npcAvatarEmoji: string;
  /** Accent used for the floating marker + UI highlights. */
  accentColor: string;
  /** World position of the floating HTML label. */
  labelAnchor: [number, number, number];
  /** Camera vantage offset used by the fly-to rig. */
  cameraOffset: [number, number, number];
  /** Procedural boxes composing the building (coords from master spec §2). */
  parts: MeshPart[];
  /** Exactly 4 turns. */
  turns: QuestTurn[];
}

/* ============================== Scoring ============================== */

export interface TurnOutcome {
  clarityDelta: number;
  vibeDelta: number;
  speedBonus: number;
  impactScore: number;
  streakMultiplier: number;
  modeMultiplier: number;
  turnPoints: number;
}

export type ResolutionSource = 'card' | 'phrase' | 'ai-parry' | 'timeout';

export interface EvaluateRequest {
  campaignId: string;
  turnNumber: number;
  npcLine: string;
  culturalTrapRubric: string;
  expectedKeywords: string[];
  playerInput: string;
}

export interface EvaluateResponse {
  clarityDelta: number;
  vibeDelta: number;
  npcEmotion: NPCEmotion;
  npcReply: string;
  culturalNoteTitle: string;
  culturalNoteBody: string;
  evaluationMode: 'llm' | 'heuristic-offline';
  matchedKeywords: string[];
}

export interface Resolution extends TurnOutcome {
  source: ResolutionSource;
  npcEmotion: NPCEmotion;
  npcReply: string;
  culturalNoteTitle: string;
  culturalNoteBody: string;
  /** Phrase-mode CRITICAL CULTURAL COMBO or AI Parry CRITICAL CULTURAL PARRY (vibeDelta >= 15). */
  isCombo: boolean;
  /** Col-3 feedback hint (phrase mode only). */
  feedbackHint?: string;
  elapsedSeconds: number;
  /** The composed sentence (phrase mode), free-form AI parry text, or card text. */
  spokenText: string;
  cardColor?: CardColor;
  /** Set when this resolution emptied a meter. */
  causedKnockout: boolean;
  hintPenaltyApplied: boolean;
  /** AI Judge evaluation source when source === 'ai-parry'. */
  evaluationMode?: 'llm' | 'heuristic-offline';
  /** Keywords matched by the player in AI Parry mode. */
  matchedKeywords?: string[];
}

export interface TurnRecord {
  turnNumber: number;
  source: ResolutionSource;
  clarityDelta: number;
  vibeDelta: number;
  turnPoints: number;
  emotion: NPCEmotion;
}

export type Screen = 'lobby' | 'map' | 'battle' | 'result';

export type BattlePhase = 'countdown' | 'resolving';

/* ============================== Telemetry ============================ */

export type FavoriteMode = InputMode | 'parry' | 'both';

export interface TelemetryLog {
  id: string;
  nickname: string;
  faculty: ULISFaculty;
  landmarkId: string;
  completed: boolean;
  finalScore: number;
  durationSeconds: number;
  /** 1–5 stars, null until the pilot survey is answered. */
  confidenceRating: number | null;
  favoriteMode: FavoriteMode | null;
  comment: string;
  /** Short trap label when the run ended in a Cultural Knockout. */
  failedTrap: string | null;
  knockoutTurn: number | null;
  /** ISO timestamp. */
  playedAt: string;
}

/* ============================== Report =============================== */

export interface FacultyAgg {
  faculty: ULISFaculty;
  plays: number;
  avgScore: number;
  completionRate: number;
  avgConfidence: number | null;
}

export interface PilotStats {
  totalMatches: number;
  avgDurationSeconds: number;
  completionRate: number;
  avgConfidence: number | null;
  mostCommonTrap: string | null;
  totalSurveyResponses: number;
}
