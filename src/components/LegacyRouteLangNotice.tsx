'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowLeft, Globe } from 'lucide-react';
import { useToHeGameStore } from '@/game/store/game-ui-store';
import { getLegacyRouteCopy, HTML_LANG_MAP } from '@/lib/legacyRouteI18n';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';

export function LegacyRouteLangNotice({
  className,
  containerClassName = 'max-w-5xl',
}: {
  className?: string;
  containerClassName?: string;
}) {
  const lang = useToHeGameStore((s) => s.lang);
  const setLang = useToHeGameStore((s) => s.setLang);

  // Set <html lang="vi"> when rendering Vietnamese-only legacy content so screen readers
  // announce the page language accurately.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (document.documentElement.lang !== 'vi') {
      document.documentElement.lang = 'vi';
    }
  }, []);

  if (lang === 'vi') return null;

  const copy = getLegacyRouteCopy(lang);
  const noticeLangAttr = HTML_LANG_MAP[lang] ?? 'en';

  return (
    <div
      role="region"
      aria-label={copy.noticeAria}
      lang={noticeLangAttr}
      data-testid="legacy-route-lang-notice"
      className={cn(
        'border-b border-[#F59E0B]/40 bg-[#FFFBEB] text-[#78350F]',
        className,
      )}
    >
      <div
        className={cn(
          'mx-auto flex w-full flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6',
          containerClassName,
        )}
      >
        <div className="flex min-w-0 flex-1 items-start gap-2 text-xs sm:items-center sm:text-sm">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#F59E0B]/40 bg-[#FEF3C7] px-2 py-0.5 font-mono text-[11px] font-bold text-[#92400E]">
            <Globe className="size-3 shrink-0" aria-hidden="true" />
            <span>{copy.noticeBadge}</span>
          </span>
          <p className="leading-snug font-medium text-[#78350F]">
            {copy.noticeBody}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href={ROUTES.HOME}
            data-testid="legacy-notice-home-link"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#E11D48] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#BE123C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
          >
            <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.noticeOpenStudioCta}</span>
          </Link>
          <button
            type="button"
            onClick={() => setLang('vi')}
            className="inline-flex min-h-9 cursor-pointer items-center rounded-full border border-[#D97706]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#92400E] transition-colors hover:bg-[#FEF3C7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#92400E]"
          >
            {copy.noticeKeepViBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
