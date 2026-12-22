'use client';

import { Globe } from 'lucide-react';
import {
  LANG_META,
  SUPPORTED_LANGS,
  SWITCHER_ARIA,
  useGameLang,
  useSetGameLang,
  type GameLangId,
} from '@/i18n/types';
import { cn } from '@/lib/utils';

export interface LanguageSwitcherProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export function LanguageSwitcher({
  variant = 'light',
  className,
}: LanguageSwitcherProps) {
  const lang = useGameLang();
  const setLang = useSetGameLang();

  const isDark = variant === 'dark';

  return (
    <label
      className={cn(
        'relative inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border px-2 text-xs font-bold transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1D4ED8]',
        isDark
          ? 'border-[#334155] bg-[#1E293B] text-white hover:bg-[#334155]'
          : 'border-[#E2DFD5] bg-white text-[#0F172A] hover:border-[#1D4ED8]',
        className,
      )}
    >
      <Globe
        className={cn(
          'size-3.5 shrink-0',
          isDark ? 'text-[#FDE68A]' : 'text-[#1D4ED8]',
        )}
        aria-hidden="true"
      />
      <select
        aria-label={SWITCHER_ARIA[lang]}
        value={lang}
        onChange={(e) => setLang(e.target.value as GameLangId)}
        className={cn(
          'cursor-pointer appearance-none bg-transparent pr-1 font-mono text-xs font-bold focus:outline-none',
          isDark ? 'text-white' : 'text-[#0F172A]',
        )}
      >
        {SUPPORTED_LANGS.map((id) => (
          <option
            key={id}
            value={id}
            className="bg-white text-[#0F172A]"
          >
            {LANG_META[id].code} · {LANG_META[id].nativeLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
