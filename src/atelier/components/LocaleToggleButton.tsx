'use client';

import { Globe } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import type { Locale } from '@/atelier/data/i18n';

export interface LocaleToggleButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children'> {
  locale: Locale;
  compactBelowMd?: boolean;
  iconClassName?: string;
}

/**
 * Shared VI | EN locale switcher button.
 * Renders visible `VI | EN` or `EN | VI` text before a `.sr-only` switch prompt
 * instead of an `aria-label` override, satisfying WCAG 2.2 SC 2.5.3 (G208).
 */
export function LocaleToggleButton({
  locale,
  compactBelowMd = false,
  iconClassName = 'size-3.5 shrink-0',
  type = 'button',
  ...props
}: LocaleToggleButtonProps) {
  const fullLabel = locale === 'vi' ? 'VI | EN' : 'EN | VI';
  const shortLabel = locale === 'vi' ? 'VI' : 'EN';
  const switchPrompt =
    locale === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt';

  return (
    <button type={type} {...props}>
      <Globe className={iconClassName} aria-hidden="true" />
      {compactBelowMd ? (
        <>
          <span className="hidden md:inline">{fullLabel}</span>
          <span className="md:hidden">{shortLabel}</span>
        </>
      ) : (
        <span>{fullLabel}</span>
      )}
      <span className="sr-only">{` — ${switchPrompt}`}</span>
    </button>
  );
}
