'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { LegacyRouteLangNotice } from '@/components/LegacyRouteLangNotice';
import { useToHeGameStore } from '@/game/store/game-ui-store';
import { getLegacyRouteCopy } from '@/lib/legacyRouteI18n';
import { ROUTES } from '@/lib/routes';
import { SITE_CONFIG } from '@/lib/siteConfig';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: ROUTES.HOME, key: 'navHome' },
  { href: ROUTES.STUDY, key: 'navStudy' },
  { href: ROUTES.ACCOUNT, key: 'navAccount' },
  { href: ROUTES.PROFILES, key: 'navProfiles' },
] as const;

export function ProfileFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const lang = useToHeGameStore((s) => s.lang);
  const navCopy = getLegacyRouteCopy(lang);

  return (
    <div className="min-h-[100dvh] bg-[#F7F5EE] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#0F172A]">
      <header className="sticky top-0 z-30 border-b border-[#E2DFD5] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-10 items-baseline gap-1 rounded-lg px-1 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <span className="font-serif text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
              {SITE_CONFIG.name}
            </span>
            <span className="size-1.5 rounded-full bg-[#E11D48]" aria-hidden="true" />
          </Link>

          <nav aria-label={navCopy.navAria} className="flex items-center gap-1">
            {NAV_ITEMS.map(({ href, key }) => {
              const active = pathname === href || pathname === `${href}/`;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-10 items-center rounded-full px-2.5 text-xs font-semibold transition-colors sm:px-3',
                    active
                      ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'text-[#475569] hover:bg-[#F7F5EE] hover:text-[#1D4ED8]',
                  )}
                >
                  {navCopy[key]}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <LegacyRouteLangNotice containerClassName="max-w-5xl" />

      <main className="mx-auto w-full max-w-5xl space-y-4 px-4 py-5 sm:px-6">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[#475569]">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}

export { Field, type FieldProps } from '@/components/ui';
