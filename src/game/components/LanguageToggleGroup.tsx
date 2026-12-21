'use client';

import { LabeledControl } from '@/components/ui';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
} from '@/game/data/lexicon';
import { cn } from '@/lib/utils';

const BCP47_BY_GAME_LANG: Record<GameLangId, string> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
  fr: 'fr',
  cn: 'zh',
  ru: 'ru',
  vi: 'vi',
};

export interface LanguageToggleGroupProps {
  value: GameLangId;
  onSelect: (lang: GameLangId) => void;
  variant: 'nav' | 'radiogroup';
  ariaLabel?: string;
  ariaLabelledBy?: string;
  containerClassName: string;
  buttonBaseClassName: string;
  activeClassName: string;
  inactiveClassName: string;
  dataAttr?: 'data-lang-id' | 'data-landing-lang';
}

export function LanguageToggleGroup({
  value,
  onSelect,
  variant,
  ariaLabel,
  ariaLabelledBy,
  containerClassName,
  buttonBaseClassName,
  activeClassName,
  inactiveClassName,
  dataAttr,
}: LanguageToggleGroupProps) {
  const buttons = GAME_LANG_ORDER.map((code) => {
    const profile = GAME_LANG_PROFILES[code];
    const active = code === value;
    const dataProps =
      dataAttr === 'data-lang-id'
        ? { 'data-lang-id': code }
        : dataAttr === 'data-landing-lang'
          ? { 'data-landing-lang': code }
          : {};

    return (
      <LabeledControl
        key={code}
        {...dataProps}
        lang={BCP47_BY_GAME_LANG[code]}
        title={profile.nameNative}
        visibleLabel={profile.code}
        srContext={profile.nameNative}
        onClick={() => onSelect(code)}
        role={variant === 'radiogroup' ? 'radio' : undefined}
        aria-checked={variant === 'radiogroup' ? active : undefined}
        aria-pressed={variant === 'nav' ? active : undefined}
        className={cn(
          buttonBaseClassName,
          active ? activeClassName : inactiveClassName,
        )}
      />
    );
  });

  if (variant === 'nav') {
    return (
      <nav
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={containerClassName}
      >
        {buttons}
      </nav>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={containerClassName}
    >
      {buttons}
    </div>
  );
}
