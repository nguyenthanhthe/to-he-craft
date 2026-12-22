'use client';

import { Layers, Send, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import type { PhraseBlock, QuestTurn } from '@/types';
import { evaluatePhraseCombo } from '@/lib/phraseEval';
import { playBambooSlide, playTileTap } from '@/lib/audioFeedback';
import { useGameStore } from '@/store/game-store';
import { cn } from '@/lib/utils';
import { getPlayCopy } from '@/i18n/play';
import { useGameLang } from '@/i18n/types';

/* 3-block phrase builder (Opening · Core · Closer) — instant offline scoring, 1.5x multiplier. */

type PhraseColumnKey = 'opening' | 'core' | 'closer';

const COLUMN_KEYS: PhraseColumnKey[] = ['opening', 'core', 'closer'];

export function PhrasePanel({
  turn,
  disabled = false,
}: {
  turn: QuestTurn;
  disabled?: boolean;
}) {
  const lang = useGameLang();
  const copy = getPlayCopy(lang).phrase;
  const selection = useGameStore((s) => s.selection);
  const selectBlock = useGameStore((s) => s.selectBlock);
  const answerWithPhrase = useGameStore((s) => s.answerWithPhrase);

  const blocksByColumn = useMemo(() => {
    const cols = turn.phraseColumns;
    const lookup = new Map<PhraseColumnKey, PhraseBlock[]>();
    lookup.set('opening', cols.opening);
    lookup.set('core', cols.core);
    lookup.set('closer', cols.closer);
    return lookup;
  }, [turn.phraseColumns]);

  const findBlock = (column: PhraseColumnKey, id: string | null) =>
    id ? blocksByColumn.get(column)?.find((b) => b.id === id) : undefined;

  const openingBlock = findBlock('opening', selection.opening);
  const coreBlock = findBlock('core', selection.core);
  const closerBlock = findBlock('closer', selection.closer);

  const selectedCount =
    (openingBlock ? 1 : 0) + (coreBlock ? 1 : 0) + (closerBlock ? 1 : 0);
  const isComplete = selectedCount === 3;

  /* Xem trước điểm đồng điệu (offline, tức thì — cùng engine với store). */
  const preview = useMemo(() => {
    if (!isComplete) return null;
    return evaluatePhraseCombo([openingBlock!, coreBlock!, closerBlock!]);
  }, [isComplete, openingBlock, coreBlock, closerBlock]);

  const composedSentence = isComplete
    ? `${openingBlock!.text} ${coreBlock!.text} ${closerBlock!.text}`.replace(/\s+/g, ' ').trim()
    : null;

  const handlePick = (column: PhraseColumnKey, block: PhraseBlock) => {
    if (disabled) return;
    playBambooSlide();
    selectBlock(column, block.id);
  };

  return (
    <div className="bento-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
          <h3 className="text-sm font-bold text-[#0F172A]">{copy.title}</h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#475569]">
          <Sparkles className="size-3" aria-hidden="true" />
          {copy.multiplierBadge}
        </span>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        {COLUMN_KEYS.map((key) => {
          const column = copy.columns[key];
          const blocks = blocksByColumn.get(key) ?? [];
          const selectedId = selection[key];
          return (
            <div key={key} className="min-w-0 space-y-1.5">
              <p className="flex items-baseline justify-between gap-1 px-0.5">
                <span className="text-xs font-bold text-[#0F172A]">{column.title}</span>
                <span className="text-[10px] font-medium text-[#64748B]">{column.hint}</span>
              </p>
              <div className="space-y-1.5">
                {blocks.map((block) => {
                  const isSelected = selectedId === block.id;
                  return (
                    <button
                      key={block.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handlePick(key, block)}
                      aria-pressed={isSelected}
                      className={cn(
                        'tactile-tile flex min-h-14 w-full items-start rounded-xl px-3 py-2 text-left text-xs font-semibold leading-relaxed sm:text-[13px]',
                        isSelected &&
                          '!border-[#1D4ED8] !border-b-[#1E40AF] !bg-[#1D4ED8] !text-white shadow-sm',
                      )}
                    >
                      <span className="min-w-0 break-words">{block.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Composed phrase preview + projected harmony */}
      {composedSentence && (
        <div className="mt-3.5 rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
            {copy.previewHeading}
          </p>
          <p className="mt-1 break-words text-sm font-semibold text-[#0F172A]">
            &ldquo;{composedSentence}&rdquo;
          </p>
          {preview && (
            <p
              className={cn(
                'mt-2 inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[11px] font-bold tabular-nums',
                preview.isCombo
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                  : preview.totalVibeDelta >= 0
                    ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
              )}
            >
              {copy.projectedVibe} {preview.totalVibeDelta >= 0 ? '+' : ''}
              {preview.totalVibeDelta}
              {preview.isCombo && ' · CRITICAL COMBO 1.5×'}
            </p>
          )}
        </div>
      )}

      <div className="mt-4">
        <button
          type="button"
          disabled={disabled || !isComplete}
          onClick={() => {
            playTileTap();
            answerWithPhrase();
          }}
          className="tactile-btn min-h-11 w-full gap-2 rounded-xl border-[#1D4ED8] border-b-[#1E40AF] bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {isComplete
              ? copy.submitReady
              : copy.submitIncomplete(selectedCount)}
          </span>
        </button>
      </div>
    </div>
  );
}
