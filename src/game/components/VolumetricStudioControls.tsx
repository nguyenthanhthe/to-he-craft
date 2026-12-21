'use client';

/**
 * Volumetric Clay Studio UI Controls (`VolumetricModeBar` & `VolumetricStudioDrawer`).
 *
 * Adapted from the approved Volumetric Clay Studio design into the Tò He Craft
 * warm Dó-paper / honey-bamboo / vermilion-lacquer design system with Lucide icons.
 */
import {
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Download,
  Droplet,
  FlipHorizontal2,
  Paintbrush,
  PanelRightClose,
  PanelRightOpen,
  PlusCircle,
  RotateCcw,
  Scissors,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { FOLK_PIGMENTS, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import type { VolumetricQuality, VolumetricTool } from '@/game/engine/tohe3d/volumetricSdf';
import { cn } from '@/lib/utils';

const VOLUMETRIC_BOWL_ORDER: readonly PigmentId[] = ['gac', 'hoe', 'cham', 'rice', 'nhonoi'];

const BOWL_GRADIENTS: Record<PigmentId, string> = {
  gac: 'radial-gradient(circle at 30% 26%, #FF8A7A 0%, #C83E2B 58%, #821B0E 100%)',
  hoe: 'radial-gradient(circle at 30% 26%, #FFF1A8 0%, #FECD66 56%, #B47E12 100%)',
  cham: 'radial-gradient(circle at 30% 26%, #6EE7B7 0%, #2D7A56 58%, #14432E 100%)',
  rice: 'radial-gradient(circle at 30% 26%, #FFFFFF 0%, #F3EAD8 58%, #C4B395 100%)',
  nhonoi: 'radial-gradient(circle at 30% 26%, #645850 0%, #28180D 60%, #120B06 100%)',
};

interface VolumetricModeBarProps {
  tool: VolumetricTool;
  symmetry: boolean;
  strokeCount: number;
  drawerOpen: boolean;
  onSelectTool: (tool: VolumetricTool) => void;
  onToggleSymmetry: () => void;
  onUndo: () => void;
  onToggleDrawer: () => void;
}

const TOOL_ITEMS: ReadonlyArray<{
  id: VolumetricTool;
  label: string;
  Icon: typeof PlusCircle;
}> = [
  { id: 'add', label: 'Add Clay', Icon: PlusCircle },
  { id: 'carve', label: 'Carve', Icon: Scissors },
  { id: 'smooth', label: 'Smooth Blend', Icon: Droplet },
  { id: 'paint', label: 'Paint Clay', Icon: Paintbrush },
];

export function VolumetricModeBar({
  tool,
  symmetry,
  strokeCount,
  drawerOpen,
  onSelectTool,
  onToggleSymmetry,
  onUndo,
  onToggleDrawer,
}: VolumetricModeBarProps) {
  return (
    <div
      data-testid="volumetric-mode-bar"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E1BFB9] bg-[#FFFDF8] px-2.5 py-2 shadow-xs"
    >
      <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Sculpting tools">
        {TOOL_ITEMS.map(({ id, label, Icon }) => {
          const active = tool === id;
          return (
            <button
              key={id}
              type="button"
              data-volumetric-tool={id}
              aria-pressed={active}
              onClick={() => onSelectTool(id)}
              className={cn(
                'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.98]',
                active
                  ? 'bg-[#FECD66] text-[#5C4300] shadow-xs ring-1 ring-[#E0B14C]'
                  : 'text-[#59413D] hover:bg-[#FFEADE] hover:text-[#28180D]',
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5">
        <div className="mx-0.5 hidden h-5 w-px bg-[#E1BFB9] sm:block" aria-hidden="true" />
        <button
          type="button"
          data-testid="volumetric-symmetry-toggle"
          aria-pressed={symmetry}
          onClick={onToggleSymmetry}
          className={cn(
            'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.98]',
            symmetry
              ? 'border border-[#E1BFB9] bg-[#FFEADE] text-[#28180D] shadow-xs'
              : 'text-[#59413D] hover:bg-[#FFEADE] hover:text-[#28180D]',
          )}
        >
          <FlipHorizontal2 className="size-4 shrink-0" aria-hidden="true" />
          <span>Symmetry</span>
        </button>

        <button
          type="button"
          data-testid="volumetric-undo-btn"
          disabled={strokeCount === 0}
          onClick={onUndo}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#59413D] transition-all hover:bg-[#FFEADE] hover:text-[#28180D] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Undo2 className="size-4 shrink-0" aria-hidden="true" />
          <span>Undo</span>
        </button>

        <button
          type="button"
          data-testid="volumetric-drawer-toggle"
          aria-expanded={drawerOpen}
          aria-label={drawerOpen ? 'Collapse Clay Studio Drawer' : 'Expand Clay Studio Drawer'}
          onClick={onToggleDrawer}
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#E1BFB9] bg-[#FFF1EA] text-[#59413D] transition-all hover:bg-[#FFEADE] hover:text-[#28180D]"
        >
          {drawerOpen ? (
            <PanelRightClose className="hidden size-4 lg:block" aria-hidden="true" />
          ) : (
            <PanelRightOpen className="hidden size-4 lg:block" aria-hidden="true" />
          )}
          {drawerOpen ? (
            <ChevronDown className="size-4 lg:hidden" aria-hidden="true" />
          ) : (
            <ChevronUp className="size-4 lg:hidden" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

interface VolumetricStudioDrawerProps {
  quality: VolumetricQuality;
  brushSize: number;
  blendSmoothness: number;
  activeDye: PigmentId;
  dyeLabels: Record<PigmentId, string>;
  glazeEnabled: boolean;
  strokeCount: number;
  autoDowngraded: boolean;
  renderFallback?: boolean;
  onChangeQuality: (q: VolumetricQuality) => void;
  onChangeBrushSize: (v: number) => void;
  onChangeBlendSmoothness: (v: number) => void;
  onSelectDye: (id: PigmentId) => void;
  onToggleGlaze: () => void;
  onResetMound: () => void;
  onSaveToShelf: () => void;
  onOpenPostcard: () => void;
}

export function VolumetricStudioDrawer({
  quality,
  brushSize,
  blendSmoothness,
  activeDye,
  dyeLabels,
  glazeEnabled,
  strokeCount,
  autoDowngraded,
  renderFallback = false,
  onChangeQuality,
  onChangeBrushSize,
  onChangeBlendSmoothness,
  onSelectDye,
  onToggleGlaze,
  onResetMound,
  onSaveToShelf,
  onOpenPostcard,
}: VolumetricStudioDrawerProps) {
  const orderedPigments = VOLUMETRIC_BOWL_ORDER.map(
    (id) => FOLK_PIGMENTS.find((p) => p.id === id) ?? FOLK_PIGMENTS[0],
  );

  return (
    <aside
      data-testid="volumetric-studio-drawer"
      className="flex h-full flex-col justify-between gap-4 rounded-xl border border-[#E1BFB9] bg-[#FFFDF8] p-4 text-[#28180D] shadow-xs lg:p-5"
    >
      <div className="flex flex-col gap-4">
        {/* Drawer Header + Quality Segmented Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-lg font-bold tracking-tight text-[#28180D]">
            Volumetric Clay
          </h2>
          <div
            className="flex items-center rounded-full border border-[#E1BFB9] bg-[#FFF1EA] p-0.5"
            role="group"
            aria-label="Mesh quality"
          >
            {(
              [
                { id: 'balanced', label: 'Balanced' },
                { id: 'detailed', label: 'Detailed' },
              ] as const
            ).map((opt) => {
              const active = quality === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-volumetric-quality={opt.id}
                  aria-pressed={active}
                  onClick={() => onChangeQuality(opt.id)}
                  className={cn(
                    'cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all',
                    active
                      ? 'bg-[#FECD66] text-[#5C4300] shadow-xs'
                      : 'text-[#59413D] hover:text-[#28180D]',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {(autoDowngraded || renderFallback) && (
          <p
            data-testid="volumetric-auto-downgrade-banner"
            className="rounded-lg border border-[#E1BFB9] bg-[#FFF1EA] px-2.5 py-1.5 text-[11px] font-medium text-[#59413D]"
          >
            {renderFallback
              ? 'Performance fallback active (1x resolution, shadows off) to keep sculpting smooth (<33 ms/frame).'
              : 'Switched to Balanced quality to keep sculpting smooth (<33 ms/frame).'}
          </p>
        )}

        {/* Brush Size & Blend Smoothness Card */}
        <div className="flex flex-col gap-3.5 rounded-xl border border-[#E1BFB9] bg-[#FFF1EA] p-3.5 shadow-inner">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="vol-brush-size" className="text-xs font-semibold text-[#28180D]">
                Brush Size
              </label>
              <span
                data-testid="vol-brush-size-val"
                className="font-mono text-xs font-medium tabular-nums text-[#59413D]"
              >
                {brushSize}%
              </span>
            </div>
            <input
              id="vol-brush-size"
              type="range"
              min={1}
              max={100}
              value={brushSize}
              onChange={(e) => onChangeBrushSize(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#FFE3D2] accent-[#C83E2B]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="vol-blend-smoothness" className="text-xs font-semibold text-[#28180D]">
                Blend Smoothness
              </label>
              <span
                data-testid="vol-blend-smoothness-val"
                className="font-mono text-xs font-medium tabular-nums text-[#59413D]"
              >
                {blendSmoothness}%
              </span>
            </div>
            <input
              id="vol-blend-smoothness"
              type="range"
              min={1}
              max={100}
              value={blendSmoothness}
              onChange={(e) => onChangeBlendSmoothness(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#FFE3D2] accent-[#C83E2B]"
            />
          </div>
        </div>

        {/* Active Dye Bowl Card */}
        <div className="flex flex-col gap-3 rounded-xl border border-[#E1BFB9] bg-[#FFF1EA] p-3.5 shadow-inner">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#28180D]">Active Dye Bowl</span>
            <span
              data-testid="vol-active-dye-name"
              className="truncate text-xs font-semibold text-[#A62515]"
            >
              {dyeLabels[activeDye]}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5" role="radiogroup" aria-label="Active Dye Bowl">
            {orderedPigments.map((pig) => {
              const selected = activeDye === pig.id;
              return (
                <button
                  key={pig.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-volumetric-dye={pig.id}
                  title={dyeLabels[pig.id]}
                  aria-label={dyeLabels[pig.id]}
                  onClick={() => onSelectDye(pig.id)}
                  style={{ background: BOWL_GRADIENTS[pig.id] }}
                  className={cn(
                    'relative size-9 cursor-pointer overflow-hidden rounded-full shadow-xs transition-all active:scale-95',
                    selected
                      ? 'scale-105 ring-2 ring-[#C83E2B] ring-offset-2 ring-offset-[#FFF1EA]'
                      : 'ring-1 ring-black/15 hover:scale-105',
                  )}
                >
                  <span
                    className="pointer-events-none absolute left-1.5 top-1 h-1.5 w-2.5 -rotate-25 rounded-full bg-white/40"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact Studio Meta Strip */}
        <div className="flex items-center justify-between gap-2 px-1 text-[11px] font-medium text-[#59413D]">
          <span className="font-mono tabular-nums">
            {strokeCount} {strokeCount === 1 ? 'stroke' : 'strokes'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleGlaze}
              aria-pressed={glazeEnabled}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all',
                glazeEnabled
                  ? 'border-[#C83E2B] bg-[#FFEADE] text-[#A62515]'
                  : 'border-[#E1BFB9] bg-[#FFFDF8] text-[#59413D] hover:bg-[#FFF1EA]',
              )}
            >
              <Sparkles className="size-3" aria-hidden="true" />
              <span>{glazeEnabled ? 'Glaze On' : 'Glaze'}</span>
            </button>
            <button
              type="button"
              data-testid="volumetric-postcard-btn"
              onClick={onOpenPostcard}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E1BFB9] bg-[#FFFDF8] px-2.5 py-1 text-[11px] font-semibold text-[#59413D] transition-all hover:bg-[#FFF1EA]"
            >
              <Download className="size-3" aria-hidden="true" />
              <span>Postcard</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          data-testid="volumetric-reset-btn"
          onClick={onResetMound}
          className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E1BFB9] bg-[#FFDEA1] px-4 py-2 text-sm font-semibold text-[#261900] transition-all hover:bg-[#EFC05A] active:scale-[0.98]"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          <span>Reset Mound</span>
        </button>
        <button
          type="button"
          data-testid="volumetric-save-shelf-btn"
          onClick={onSaveToShelf}
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C83E2B] px-4 py-2.5 text-sm font-semibold text-[#FFF0EE] shadow-xs transition-all hover:bg-[#A62515] active:scale-[0.98]"
        >
          <BookmarkCheck className="size-4" aria-hidden="true" />
          <span>Save to Shelf</span>
        </button>
      </div>
    </aside>
  );
}
