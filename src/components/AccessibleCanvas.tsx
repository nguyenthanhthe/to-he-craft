'use client';

import { forwardRef, type CanvasHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface AccessibleCanvasProps
  extends Omit<CanvasHTMLAttributes<HTMLCanvasElement>, 'role' | 'aria-label' | 'aria-describedby' | 'children'> {
  /** Required localized accessible name announced by screen readers (WCAG 2.2 SC 1.1.1). */
  ariaLabel: string;
  /** Optional ID reference for extended canvas instructions or status. */
  ariaDescribedBy?: string;
  /** When true, adds `tabIndex={0}` and a high-contrast keyboard focus ring. */
  focusable?: boolean;
  /** Fallback text rendered inside `<canvas>` for assistive technologies; defaults to `ariaLabel`. */
  children?: ReactNode;
}

/**
 * Shared accessible `<canvas>` wrapper enforcing WCAG 2.2 SC 1.1.1 (Non-text Content)
 * and SC 2.1.1 (Keyboard) across clay bench, photo booth, and live stage canvases.
 *
 * Always pairs `role="img"` + `aria-label` on the `<canvas>` element with fallback text
 * children so NVDA, JAWS, VoiceOver, and TalkBack announce a meaningful description.
 */
export const AccessibleCanvas = forwardRef<HTMLCanvasElement, AccessibleCanvasProps>(
  function AccessibleCanvas(
    {
      ariaLabel,
      ariaDescribedBy,
      focusable = false,
      tabIndex,
      className,
      children,
      ...rest
    },
    ref,
  ) {
    const resolvedTabIndex = focusable ? (tabIndex ?? 0) : tabIndex;

    return (
      <canvas
        ref={ref}
        role="img"
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        tabIndex={resolvedTabIndex}
        className={cn(
          focusable &&
            'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C93B2B] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C93B2B]/60',
          className,
        )}
        {...rest}
      >
        {children ?? ariaLabel}
      </canvas>
    );
  },
);
