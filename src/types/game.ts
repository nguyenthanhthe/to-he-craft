/**
 * TÒ HE (CultureBridge / Festival) — Master Spec §4.1 Game & Evaluation Types
 * Interoperates 100% cleanly with `@/types` without `any`.
 */

import type {
  BattlePhase,
  CampusLandmark,
  CardColor,
  Difficulty,
  FacultyAgg,
  FavoriteMode,
  InputMode,
  MeshPart,
  NPCEmotion,
  PhraseBlock,
  PhraseColumnKey,
  PhraseColumns,
  PilotStats,
  PlayerProfile,
  QuestTurn,
  Resolution,
  ResolutionSource,
  Screen,
  TacticalCard,
  TelemetryLog,
  TurnOutcome,
  TurnRecord,
  ULISFaculty,
} from '@/types';
import { ULIS_FACULTIES } from '@/types';

export {
  ULIS_FACULTIES,
  type BattlePhase,
  type CampusLandmark,
  type CardColor,
  type Difficulty,
  type FacultyAgg,
  type FavoriteMode,
  type InputMode,
  type MeshPart,
  type NPCEmotion,
  type PhraseBlock,
  type PhraseColumnKey,
  type PhraseColumns,
  type PilotStats,
  type PlayerProfile,
  type QuestTurn,
  type Resolution,
  type ResolutionSource,
  type Screen,
  type TacticalCard,
  type TelemetryLog,
  type TurnOutcome,
  type TurnRecord,
  type ULISFaculty,
};

export type ScenarioCampaignId =
  | 'jp-honne-tatemae'
  | 'en-academic-homies'
  | 'cn-kr-etiquette';

/**
 * Single turn in a playable campaign or campus landmark quest.
 * Compatible with `QuestTurn` so BattleScreen and game-store work seamlessly.
 */
export interface ScenarioTurn extends QuestTurn {
  /** Optional quick-chip suggestions for Tab 3 (Free-form AI Parry). */
  parryExamples?: string[];
  /** Optional custom countdown duration (defaults to 20s). */
  timeLimitSeconds?: number;
}

/**
 * Complete 4-turn playable campaign (Master Spec §4.1 & §4.2).
 * Extends `CampusLandmark` so both `/play/[campaignId]` and `useGameStore`
 * can consume campaigns and campus landmarks interchangeably without `any`.
 */
export interface ScenarioCampaign extends CampusLandmark {
  id: string;
  /** Primary display title for campaign cards & header. */
  title: string;
  /** Short subtitle / cultural focus tag. */
  subtitle: string;
  /** Narrative overview shown on campaign selection cards. */
  description: string;
  /** Human-readable language & pragmatics domain. */
  language: string;
  /** Target culture tag (e.g., "Nhật Bản (High-Context)"). */
  targetCulture: string;
  /** Linked campus landmark ID (e.g. 'ho-dinh', 'homies-a2', 'ulis-gate'). */
  landmarkId: string;
  /** Exactly 4 turns per campaign. */
  turns: ScenarioTurn[];
}

export type EvaluationMode = 'llm' | 'heuristic-offline';

/**
 * Input payload for `POST /api/evaluate` and `evaluateHeuristic`.
 */
export interface EvaluateRequest {
  campaignId: string;
  turnNumber: number;
  npcLine: string;
  culturalTrapRubric: string;
  expectedKeywords: string[];
  playerInput: string;
}

/**
 * Output payload from `POST /api/evaluate` and `evaluateHeuristic`.
 */
export interface EvaluateResponse {
  /** -30 .. +25 */
  clarityDelta: number;
  /** -40 .. +30 */
  vibeDelta: number;
  npcEmotion: NPCEmotion;
  npcReply: string;
  culturalNoteTitle: string;
  culturalNoteBody: string;
  evaluationMode: EvaluationMode;
  matchedKeywords: string[];
}
