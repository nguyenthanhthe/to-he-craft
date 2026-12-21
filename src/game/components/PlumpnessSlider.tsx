'use client';

import { memo, useRef, useState } from 'react';

export interface PlumpnessSliderProps {
  value: number;
  label: string;
  onPreview: (value: number) => void;
  onCommit: (value: number, fromKeyboard: boolean) => void;
  onSessionEnd: () => void;
}

/**
 * Isolated plumpness range slider.
 * Streams live 3D squash previews via `onPreview` during pointer drags without
 * cloning `dna` in `GameStallScreen`, committing once on pointer release/blur
 * or immediately on keyboard steps.
 */
export const PlumpnessSlider = memo(function PlumpnessSlider({
  value,
  label,
  onPreview,
  onCommit,
  onSessionEnd,
}: PlumpnessSliderProps) {
  const [draft, setDraft] = useState<{ committed: number; value: number } | null>(null);
  const pointerDraggingRef = useRef(false);
  const latestValueRef = useRef(value);

  const displayedValue = draft !== null && draft.committed === value ? draft.value : value;

  const commitPointerDrag = () => {
    if (!pointerDraggingRef.current) return;
    pointerDraggingRef.current = false;
    const finalVal = latestValueRef.current;
    setDraft(null);
    onCommit(finalVal, false);
    onSessionEnd();
  };

  return (
    <input
      type="range"
      min={-25}
      max={25}
      value={displayedValue}
      onPointerDown={() => {
        pointerDraggingRef.current = true;
        latestValueRef.current = value;
      }}
      onPointerUp={commitPointerDrag}
      onPointerCancel={commitPointerDrag}
      onBlur={() => {
        if (pointerDraggingRef.current) {
          commitPointerDrag();
          return;
        }
        if (draft !== null && draft.committed === value && draft.value !== value) {
          onCommit(draft.value, false);
        }
        setDraft(null);
        onSessionEnd();
      }}
      onChange={(e) => {
        const next = Number(e.target.value);
        latestValueRef.current = next;
        onPreview(next);
        if (pointerDraggingRef.current) {
          setDraft({ committed: value, value: next });
        } else {
          setDraft(null);
          onCommit(next, true);
        }
      }}
      aria-label={label}
      className="h-2 w-32 accent-[#C93B2B]"
    />
  );
});
