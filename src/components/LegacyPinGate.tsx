'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Globe } from 'lucide-react';
import { useToHeGameStore } from '@/game/store/game-ui-store';
import { getLegacyRouteCopy, HTML_LANG_MAP } from '@/lib/legacyRouteI18n';
import { ROUTES } from '@/lib/routes';

export function LegacyPinGate({
  pin,
  studyUrl,
}: {
  pin: string;
  studyUrl: string;
}) {
  const lang = useToHeGameStore((s) => s.lang);
  const copy = getLegacyRouteCopy(lang);
  const htmlLang = HTML_LANG_MAP[lang] ?? 'en';

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = htmlLang;
  }, [htmlLang]);

  return (
    <main
      lang={htmlLang}
      data-testid="legacy-pin-gate"
      className="flex min-h-[100dvh] items-center justify-center bg-[#F7F5EE] px-4 py-8 text-[#0F172A]"
    >
      <div className="bento-card w-full max-w-lg space-y-4 border border-[#E2DFD5] bg-white p-6 shadow-lg sm:p-7">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#FFFBEB] px-3 py-1 font-mono text-xs font-bold text-[#92400E]">
          <Globe className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{copy.pinGateBadge}</span>
        </div>

        <h1 className="font-serif text-2xl font-bold tracking-tight text-[#0F172A]">
          {copy.pinGateTitle(pin)}
        </h1>

        <p className="text-sm leading-relaxed text-[#475569]">
          {copy.pinGateBody}
        </p>

        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
          <Link
            href={ROUTES.HOME}
            data-testid="pin-gate-home-link"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#BE123C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>{copy.pinGateOpenStudioCta}</span>
          </Link>

          <a
            href={studyUrl}
            data-testid="pin-gate-continue-link"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <span>{copy.pinGateContinueStudyCta}</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </main>
  );
}
