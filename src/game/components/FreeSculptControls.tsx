'use client';

/**
 * Free Sculpt Studio Controls (`ClayLumpTray` & `PartInspectorPanel`).
 *
 * Implements the approved Free Studio workbench layout:
 *  - Bottom-docked 5-shape Clay Lump Tray (Ball, Teardrop, Coil, Ribbon, Pinch Ear)
 *    with Mirror Pair toggle and both tap-to-arm & drag-onto-clay gestures.
 *  - Right-side Part Inspector with Base Core selector (Blank Core + 10 mascots),
 *    Size / Stretch / Taper sliders, 5 natural folk Part Pigment swatches,
 *    Undo, Delete Part, and Finish & Style CTA.
 */
import { useRef } from 'react';
import {
  ArrowRight,
  FlipHorizontal2,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  CLAY_LUMP_SHAPES,
  MAX_CLAY_PARTS,
  type ClayLumpPart,
  type ClayLumpShape,
  type FolkBaseId,
} from '@/atelier/engine/figurineDna';
import { FOLK_PIGMENTS, getPigmentMeta, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import { FOLK_BASES } from '@/atelier/data/atelierCatalog';
import { GAME_LANG_PROFILES, type GameLangId } from '@/game/data/lexicon';
import { cn } from '@/lib/utils';

export const CLAY_LUMP_META: Record<
  ClayLumpShape,
  { label: string; defaultSize: number; defaultStretch: number; defaultTaper: number }
> = {
  ball: { label: 'Ball', defaultSize: 54, defaultStretch: 52, defaultTaper: 15 },
  teardrop: { label: 'Teardrop', defaultSize: 58, defaultStretch: 72, defaultTaper: 45 },
  coil: { label: 'Coil', defaultSize: 52, defaultStretch: 78, defaultTaper: 40 },
  ribbon: { label: 'Ribbon', defaultSize: 60, defaultStretch: 76, defaultTaper: 35 },
  pinch_ear: { label: 'Pinch Ear', defaultSize: 56, defaultStretch: 66, defaultTaper: 50 },
};

const CLAY_THUMB_PATH: Record<FolkBaseId, string> = {
  carp: '/game-art/clay-carp.webp',
  lotus: '/game-art/clay-lotus.webp',
  dragon: '/game-art/clay-dragon.webp',
  cat: '/game-art/clay-cat.webp',
  dragonfly: '/game-art/clay-dragonfly.webp',
  rabbit: '/game-art/clay-rabbit.webp',
  phoenix: '/game-art/clay-phoenix.webp',
  buffalo: '/game-art/clay-buffalo.webp',
  teu: '/game-art/clay-teu.webp',
  monkey: '/game-art/clay-monkey.webp',
};

function ClayShapeGlyph({ shape, pigmentHex }: { shape: ClayLumpShape; pigmentHex: string }) {
  switch (shape) {
    case 'ball':
      return (
        <div
          className="size-7 rounded-full border border-black/15 shadow-inner sm:size-8"
          style={{ backgroundColor: pigmentHex }}
        />
      );
    case 'teardrop':
      return (
        <div
          className="h-7 w-6 rotate-45 scale-90 rounded-b-full rounded-t-full rounded-tr-none border border-black/15 shadow-inner sm:h-8 sm:w-7"
          style={{ backgroundColor: pigmentHex }}
        />
      );
    case 'coil':
      return (
        <div
          className="h-3.5 w-8 rounded-full border border-black/15 shadow-inner sm:w-9"
          style={{ backgroundColor: pigmentHex }}
        />
      );
    case 'ribbon':
      return (
        <div
          className="h-4.5 w-8 -skew-x-12 rounded-md border border-black/15 shadow-inner sm:h-5 sm:w-9"
          style={{ backgroundColor: pigmentHex }}
        />
      );
    case 'pinch_ear':
      return (
        <div
          className="size-6.5 rounded-b-lg rounded-t-full border border-black/15 shadow-inner sm:size-7"
          style={{ backgroundColor: pigmentHex }}
        />
      );
  }
}

export interface ClayLumpTrayProps {
  activeShape: ClayLumpShape;
  activePigment: PigmentId;
  mirrorPair: boolean;
  onSelectShape: (shape: ClayLumpShape) => void;
  onToggleMirror: () => void;
  onDragStart: (shape: ClayLumpShape, clientX: number, clientY: number) => void;
  onDragMove: (shape: ClayLumpShape, clientX: number, clientY: number) => void;
  onDragEnd: (shape: ClayLumpShape, clientX: number, clientY: number) => void;
  onDragCancel: () => void;
}

export function ClayLumpTray({
  activeShape,
  activePigment,
  mirrorPair,
  onSelectShape,
  onToggleMirror,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDragCancel,
}: ClayLumpTrayProps) {
  const dragRef = useRef<{
    shape: ClayLumpShape;
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const activeHex = getPigmentMeta(activePigment).hex;

  return (
    <section
      data-testid="clay-lump-tray"
      className="paper-card shrink-0 rounded-2xl border border-[#E1BFB9] bg-[#FFFDF8] p-3 text-[#28180D] shadow-sm sm:p-3.5"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-xs font-bold tracking-tight text-[#28180D] sm:text-sm">
            Clay Lump Tray
          </h2>
          <span className="text-[11px] font-medium text-[#59413D]">
            Tap or drag onto clay
          </span>
        </div>

        <button
          type="button"
          data-testid="mirror-pair-toggle"
          aria-pressed={mirrorPair}
          onClick={onToggleMirror}
          className={cn(
            'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all active:scale-[0.98]',
            mirrorPair
              ? 'bg-[#FECD66] text-[#261900] shadow-sm ring-1 ring-[#EFC05A]'
              : 'border border-[#E1BFB9] bg-[#FFF1EA] text-[#59413D] hover:bg-[#FFEADE]',
          )}
        >
          <FlipHorizontal2 className="size-3.5" aria-hidden="true" />
          <span>Mirror Pair</span>
        </button>
      </div>

      <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
        {CLAY_LUMP_SHAPES.map((shape) => {
          const active = activeShape === shape;
          const meta = CLAY_LUMP_META[shape];
          const swatchHex =
            shape === activeShape
              ? activeHex
              : shape === 'coil'
                ? '#FECD66'
                : shape === 'ribbon'
                  ? '#D9C49C'
                  : shape === 'pinch_ear'
                    ? '#FFB4A7'
                    : '#C83E2B';

          return (
            <button
              key={shape}
              type="button"
              data-lump-shape={shape}
              aria-pressed={active}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                dragRef.current = {
                  shape,
                  pointerId: e.pointerId,
                  startX: e.clientX,
                  startY: e.clientY,
                  moved: false,
                };
              }}
              onPointerMove={(e) => {
                const d = dragRef.current;
                if (!d || d.pointerId !== e.pointerId) return;
                if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 8) return;
                if (!d.moved) {
                  d.moved = true;
                  onDragStart(d.shape, e.clientX, e.clientY);
                } else {
                  onDragMove(d.shape, e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                const d = dragRef.current;
                if (!d || d.pointerId !== e.pointerId) return;
                dragRef.current = null;
                e.currentTarget.releasePointerCapture?.(e.pointerId);
                if (!d.moved) {
                  onSelectShape(d.shape);
                } else {
                  onDragEnd(d.shape, e.clientX, e.clientY);
                }
              }}
              onPointerCancel={() => {
                if (dragRef.current?.moved) onDragCancel();
                dragRef.current = null;
              }}
              onClick={(e) => {
                if (e.detail === 0) onSelectShape(shape);
              }}
              className={cn(
                'flex min-h-[4.25rem] cursor-pointer touch-none flex-col items-center justify-center gap-1.5 rounded-xl px-1.5 py-2 transition-all active:scale-[0.98] sm:min-h-[4.75rem]',
                active
                  ? 'border-2 border-[#EFC05A] bg-[#FECD66]/45 text-[#28180D] shadow-sm'
                  : 'border border-[#E1BFB9] bg-[#FFF1EA] text-[#28180D] hover:bg-[#FFEADE]',
              )}
            >
              <div className="flex h-8 items-center justify-center">
                <ClayShapeGlyph shape={shape} pigmentHex={swatchHex} />
              </div>
              <span className={cn('truncate text-[10px] leading-tight sm:text-xs', active ? 'font-extrabold' : 'font-semibold')}>
                {meta.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export interface PartInspectorPanelProps {
  lang: GameLangId;
  blankCore: boolean;
  baseId: FolkBaseId;
  partCount: number;
  selectedPart: ClayLumpPart | null;
  activeShape: ClayLumpShape;
  draftPigment: PigmentId;
  draftSize: number;
  draftStretch: number;
  draftTaper: number;
  canUndo: boolean;
  onSelectBlankCore: () => void;
  onSelectBase: (baseId: FolkBaseId) => void;
  onSliderGestureStart: () => void;
  onSliderGestureEnd: () => void;
  onChangeSize: (val: number) => void;
  onChangeStretch: (val: number) => void;
  onChangeTaper: (val: number) => void;
  onChangePigment: (pigment: PigmentId) => void;
  onUndo: () => void;
  onDeleteSelected: () => void;
  onFinishToStyle: () => void;
}

export function PartInspectorPanel({
  lang,
  blankCore,
  baseId,
  partCount,
  selectedPart,
  activeShape,
  draftPigment,
  draftSize,
  draftStretch,
  draftTaper,
  canUndo,
  onSelectBlankCore,
  onSelectBase,
  onSliderGestureStart,
  onSliderGestureEnd,
  onChangeSize,
  onChangeStretch,
  onChangeTaper,
  onChangePigment,
  onUndo,
  onDeleteSelected,
  onFinishToStyle,
}: PartInspectorPanelProps) {
  const langProfile = GAME_LANG_PROFILES[lang];
  const displayShape = selectedPart ? selectedPart.shape : activeShape;
  const displaySize = selectedPart ? selectedPart.size : draftSize;
  const displayStretch = selectedPart ? selectedPart.stretch : draftStretch;
  const displayTaper = selectedPart ? selectedPart.taper : draftTaper;
  const displayPigment = selectedPart ? selectedPart.pigment : draftPigment;
  const pigmentMeta = getPigmentMeta(displayPigment);

  return (
    <div
      data-testid="part-inspector-panel"
      className="flex min-h-0 flex-1 flex-col justify-between gap-3 overflow-y-auto pr-0.5"
    >
      <div className="flex flex-col gap-3">
        {/* Compact Base Core Selector Strip (Blank Rice-Dough Core + 10 Folk Mascots) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#916033]">
              Base Clay Core
            </span>
            <span className="text-[11px] font-semibold text-[#59413D]">
              {blankCore ? 'Blank Dough Core' : langProfile.bases[baseId].native}
            </span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              data-testid="base-blank-core"
              aria-pressed={blankCore}
              onClick={onSelectBlankCore}
              className={cn(
                'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-all',
                blankCore
                  ? 'border-2 border-[#EFC05A] bg-[#FECD66]/50 text-[#28180D]'
                  : 'border-[#E1BFB9] bg-[#FFF1EA] text-[#59413D] hover:bg-[#FFEADE]',
              )}
            >
              <Sparkles className="size-3.5 text-[#C83E2B]" aria-hidden="true" />
              <span>Blank Core</span>
            </button>
            {FOLK_BASES.map((b) => {
              const active = !blankCore && baseId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  data-base-id={b.id}
                  aria-pressed={active}
                  onClick={() => onSelectBase(b.id)}
                  className={cn(
                    'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 text-[11px] font-bold transition-all',
                    active
                      ? 'border-2 border-[#EFC05A] bg-[#FECD66]/50 text-[#28180D]'
                      : 'border-[#E1BFB9] bg-[#FFF1EA] text-[#59413D] hover:bg-[#FFEADE]',
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={CLAY_THUMB_PATH[b.id]} alt="" className="size-5 shrink-0 object-contain" />
                  <span>{langProfile.bases[b.id].native}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 1. Inspector Header Row */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E1BFB9]/70 pb-2">
          <h3 className="truncate font-serif text-base font-bold text-[#28180D] sm:text-lg" data-testid="inspector-title">
            {selectedPart
              ? `Selected Clay Part · ${CLAY_LUMP_META[displayShape].label}`
              : `Clay Part · ${CLAY_LUMP_META[displayShape].label}`}
          </h3>
          <span
            data-testid="parts-counter"
            className="shrink-0 rounded-full border border-[#E1BFB9] bg-[#FFF1EA] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#59413D] tabular-nums"
          >
            {partCount} / {MAX_CLAY_PARTS} parts
          </span>
        </div>

        {/* 2. Recessed Sand Well with 3 Sliders (Size, Stretch, Taper) */}
        <div className="space-y-3 rounded-xl border border-[#E1BFB9] bg-[#FFF1EA] p-3.5 shadow-[inset_0_1px_3px_rgba(40,24,13,0.06)]">
          {/* Size */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="part-slider-size" className="text-xs font-bold text-[#28180D]">
                Size
              </label>
              <span className="font-mono text-xs font-medium text-[#59413D] tabular-nums" data-testid="val-size">
                {displaySize}%
              </span>
            </div>
            <input
              id="part-slider-size"
              data-testid="slider-size"
              type="range"
              min={10}
              max={100}
              value={displaySize}
              onPointerDown={onSliderGestureStart}
              onBlur={onSliderGestureEnd}
              onChange={(e) => onChangeSize(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#C83E2B]"
            />
          </div>

          {/* Stretch */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="part-slider-stretch" className="text-xs font-bold text-[#28180D]">
                Stretch
              </label>
              <span className="font-mono text-xs font-medium text-[#59413D] tabular-nums" data-testid="val-stretch">
                {displayStretch}%
              </span>
            </div>
            <input
              id="part-slider-stretch"
              data-testid="slider-stretch"
              type="range"
              min={10}
              max={100}
              value={displayStretch}
              onPointerDown={onSliderGestureStart}
              onBlur={onSliderGestureEnd}
              onChange={(e) => onChangeStretch(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#C83E2B]"
            />
          </div>

          {/* Taper */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="part-slider-taper" className="text-xs font-bold text-[#28180D]">
                Taper
              </label>
              <span className="font-mono text-xs font-medium text-[#59413D] tabular-nums" data-testid="val-taper">
                {displayTaper}%
              </span>
            </div>
            <input
              id="part-slider-taper"
              data-testid="slider-taper"
              type="range"
              min={0}
              max={100}
              value={displayTaper}
              onPointerDown={onSliderGestureStart}
              onBlur={onSliderGestureEnd}
              onChange={(e) => onChangeTaper(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#C83E2B]"
            />
          </div>
        </div>

        {/* 3. Part Pigment Row */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#28180D] sm:text-sm">Part Pigment</span>
            <span className="text-xs font-medium text-[#59413D]" data-testid="part-pigment-name">
              {pigmentMeta.nameEn}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E1BFB9] bg-[#FFF1EA] px-3 py-2.5 shadow-[inset_0_1px_3px_rgba(40,24,13,0.06)]">
            {FOLK_PIGMENTS.map((pig) => {
              const active = displayPigment === pig.id;
              return (
                <button
                  key={pig.id}
                  type="button"
                  data-part-pigment={pig.id}
                  aria-label={pig.nameEn}
                  aria-pressed={active}
                  onClick={() => onChangePigment(pig.id)}
                  className={cn(
                    'size-8 cursor-pointer rounded-full border border-black/15 shadow-sm transition-transform hover:scale-105',
                    active && 'scale-105 ring-2 ring-[#28180D] ring-offset-2 ring-offset-[#FFFDF8]',
                  )}
                  style={{ backgroundColor: pig.hex }}
                />
              );
            })}
          </div>
        </div>

        {/* 4. Action Row (Honey-Bamboo Secondary Buttons) */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid="part-undo-btn"
            disabled={!canUndo}
            onClick={onUndo}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E1BFB9] bg-[#FFDEA1] px-3 text-xs font-bold text-[#28180D] transition-all hover:bg-[#FECD66]/75 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Undo2 className="size-4" aria-hidden="true" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            data-testid="part-delete-btn"
            disabled={!selectedPart}
            onClick={onDeleteSelected}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E1BFB9] bg-[#FFDEA1] px-3 text-xs font-bold text-[#28180D] transition-all hover:bg-[#FECD66]/75 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            <span>Delete Part</span>
          </button>
        </div>
      </div>

      {/* 5. Bottom Primary Vermilion Lacquer CTA */}
      <button
        type="button"
        data-testid="to-style-btn"
        onClick={onFinishToStyle}
        className="lacquer-btn inline-flex min-h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C83E2B] px-5 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-[#A62515] active:scale-[0.99]"
      >
        <span>Finish &amp; Style</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
