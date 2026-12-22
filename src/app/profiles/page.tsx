'use client';

import Link from 'next/link';
import { Cloud, RefreshCw, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, Input, Select } from '@/components/ui';
import { Field, ProfileFrame } from '@/components/profile/ProfileFrame';
import { getAccountCopy } from '@/i18n/account';
import { useGameLang } from '@/i18n/types';
import {
  anonCode,
  FACULTIES,
  LEVELS,
  SEED_PROFILES,
  shownName,
  useProfileHydrate,
  useProfileStore,
  type Profile,
} from '@/store/profile-store';

interface ProfilesApiRow {
  id: string;
  anonCode?: string;
  displayName?: string;
  faculty: string;
  level: string;
  visibility?: 'public' | 'anonymous';
  figurinesCount?: number;
  bestScore?: number;
  updatedAt?: number;
}

interface ProfilesApiResponse {
  profiles?: ProfilesApiRow[];
  source?: string;
}

function isValidFaculty(value: string): value is Profile['faculty'] {
  return (FACULTIES as readonly string[]).includes(value);
}

function isValidLevel(value: string): value is Profile['level'] {
  return (LEVELS as readonly string[]).includes(value);
}

function normalizeRemoteProfile(row: ProfilesApiRow): Profile | null {
  if (!row.id || !isValidFaculty(row.faculty) || !isValidLevel(row.level)) {
    return null;
  }
  const visibility = row.visibility === 'public' ? 'public' : 'anonymous';
  return {
    id: row.id,
    anonCode: row.anonCode || anonCode(row.id),
    // Anonymous accounts must never surface a displayName
    displayName: visibility === 'anonymous' ? '' : (row.displayName ?? ''),
    faculty: row.faculty,
    level: row.level,
    visibility,
    figurinesCount: Number.isFinite(Number(row.figurinesCount))
      ? Number(row.figurinesCount)
      : 0,
    bestScore: Number.isFinite(Number(row.bestScore)) ? Number(row.bestScore) : 0,
    updatedAt: Number.isFinite(Number(row.updatedAt)) ? Number(row.updatedAt) : undefined,
  };
}

export default function ProfilesPage() {
  useProfileHydrate();
  const lang = useGameLang();
  const t = getAccountCopy(lang);
  const mine = useProfileStore((s) => s.profile);
  const [q, setQ] = useState('');
  const [faculty, setFaculty] = useState('');
  const [level, setLevel] = useState('');
  const [remoteProfiles, setRemoteProfiles] = useState<Profile[] | null>(null);
  const [dataSource, setDataSource] = useState<'loading' | 'd1' | 'local'>('loading');
  const [reloadNonce, setReloadNonce] = useState(0);

  const fetchProfiles = useCallback(async (signal?: AbortSignal) => {
    setDataSource((prev) => (prev === 'd1' ? 'd1' : 'loading'));
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (faculty) params.set('faculty', faculty);
    if (level) params.set('level', level);

    try {
      const res = await fetch(`/api/profiles?${params.toString()}`, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as ProfilesApiResponse;
      if (!Array.isArray(data.profiles)) throw new Error('Malformed profiles payload');

      const parsed = data.profiles
        .map(normalizeRemoteProfile)
        .filter((p): p is Profile => p !== null);

      setRemoteProfiles(parsed);
      setDataSource('d1');
    } catch {
      if (signal?.aborted) return;
      setRemoteProfiles(null);
      setDataSource('local');
    }
  }, [q, faculty, level]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchProfiles(controller.signal);
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [fetchProfiles, reloadNonce]);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    const matchesFilter = (p: Profile) =>
      (!faculty || p.faculty === faculty) &&
      (!level || p.level === level) &&
      // Anonymous profiles match on their SV-XXXX code only, never on a hidden name.
      (!query || shownName(p).toLowerCase().includes(query));

    if (dataSource === 'd1' && remoteProfiles !== null) {
      const filteredRemote = remoteProfiles.filter(matchesFilter);
      if (mine && matchesFilter(mine) && !filteredRemote.some((p) => p.id === mine.id)) {
        return [mine, ...filteredRemote];
      }
      return filteredRemote;
    }

    const fallbackPool = mine ? [mine, ...SEED_PROFILES] : SEED_PROFILES;
    return fallbackPool.filter(matchesFilter);
  }, [dataSource, remoteProfiles, mine, q, faculty, level]);

  return (
    <ProfileFrame
      title={t.profilesTitle}
      subtitle={t.profilesSubtitle}
    >
      <div className="bento-card grid gap-3 p-4 sm:grid-cols-3">
        <Field label={t.searchLabel}>
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="SV-0000…"
          />
        </Field>
        <Field label={t.filterFacultyLabel}>
          <Select value={faculty} onChange={(e) => setFaculty(e.target.value)}>
            <option value="">{t.filterAll}</option>
            {FACULTIES.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </Select>
        </Field>
        <Field label={t.filterLevelLabel}>
          <Select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">{t.filterAll}</option>
            {LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
        <div className="flex flex-wrap items-center gap-2">
          <p aria-live="polite" className="font-semibold text-[#0F172A]">
            {t.matchingCount(list.length)}
          </p>
          <Badge
            className={
              dataSource === 'd1'
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                : dataSource === 'loading'
                  ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
            }
          >
            {dataSource === 'd1' ? (
              <Cloud className="size-3.5 shrink-0 text-[#059669]" aria-hidden="true" />
            ) : dataSource === 'loading' ? (
              <RefreshCw className="size-3.5 shrink-0 animate-spin text-[#1D4ED8] motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <WifiOff className="size-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
            )}
            <span>
              {dataSource === 'd1'
                ? t.sourceD1
                : dataSource === 'loading'
                  ? t.sourceLoading
                  : t.sourceLocal}
            </span>
          </Badge>
          <Button
            variant="outline"
            className="min-h-8 rounded-lg px-2.5 py-1 text-xs"
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            <RefreshCw className="size-3 shrink-0" aria-hidden="true" />
            <span>{t.refreshBtn}</span>
          </Button>
        </div>

        {!mine && (
          <Link
            href="/account"
            className="font-semibold text-[#1D4ED8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {t.createProfileLink}
          </Link>
        )}
      </div>

      {list.length === 0 ? (
        <Card className="p-6 text-center text-sm text-[#475569]">
          {t.emptyFilter}
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((p) => {
            const displayLabel = shownName(p);
            return (
              <li key={p.id}>
                <Card className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-mono text-sm font-bold text-[#0F172A]">
                      <span className="truncate">{displayLabel}</span>
                      {p.id === mine?.id && (
                        <Badge className="shrink-0 border-[#1D4ED8]/25 bg-[#EFF6FF] text-[#1D4ED8]">
                          {t.youBadge}
                        </Badge>
                      )}
                    </p>
                    {((p.figurinesCount ?? 0) > 0 || (p.bestScore ?? 0) > 0) && (
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-[#475569]">
                        {(p.figurinesCount ?? 0) > 0 && t.figurinesCount(p.figurinesCount ?? 0)}
                        {(p.figurinesCount ?? 0) > 0 && (p.bestScore ?? 0) > 0 && ' · '}
                        {(p.bestScore ?? 0) > 0 && t.bestScoreLabel(p.bestScore ?? 0)}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Badge className="border-[#E2DFD5] bg-[#F7F5EE] text-[#0F172A]">
                      {p.faculty}
                    </Badge>
                    <Badge className="border-[#059669]/25 bg-[#ECFDF5] text-[#065F46]">
                      {p.level}
                    </Badge>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </ProfileFrame>
  );
}
