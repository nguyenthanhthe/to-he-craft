'use client';

import Link from 'next/link';
import { Cloud, CloudOff, RefreshCw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card } from '@/components/ui';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { ProfileFrame } from '@/components/profile/ProfileFrame';
import { getAccountCopy } from '@/i18n/account';
import { useGameLang } from '@/i18n/types';
import {
  anonCode,
  shownName,
  useProfileHydrate,
  useProfileStore,
} from '@/store/profile-store';

export default function AccountPage() {
  useProfileHydrate();
  const lang = useGameLang();
  const t = getAccountCopy(lang);
  const profile = useProfileStore((s) => s.profile);
  const deleteToken = useProfileStore((s) => s.deleteToken);
  const syncStatus = useProfileStore((s) => s.syncStatus);
  const syncError = useProfileStore((s) => s.syncError);
  const remove = useProfileStore((s) => s.remove);
  const syncNow = useProfileStore((s) => s.syncNow);
  const [editing, setEditing] = useState(false);

  const code = profile ? (profile.anonCode ?? anonCode(profile.id)) : '';

  return (
    <ProfileFrame
      title={t.accountTitle}
      subtitle={t.accountSubtitle}
    >
      {profile && !editing ? (
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-xs text-[#475569]">
                {t.anonCodeLabel} <span className="font-bold text-[#0F172A]">{code}</span>
              </p>
              <p className="mt-0.5 text-xl font-bold text-[#0F172A]">
                {shownName(profile)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                className={
                  syncStatus === 'synced'
                    ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                    : syncStatus === 'syncing'
                      ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                }
              >
                {syncStatus === 'synced' ? (
                  <Cloud className="size-3.5 shrink-0 text-[#059669]" aria-hidden="true" />
                ) : syncStatus === 'syncing' ? (
                  <RefreshCw className="size-3.5 shrink-0 animate-spin text-[#1D4ED8] motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <CloudOff className="size-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
                )}
                <span>
                  {syncStatus === 'synced'
                    ? t.syncSynced
                    : syncStatus === 'syncing'
                      ? t.syncSyncing
                      : t.syncLocalOnly}
                </span>
              </Badge>
              <Badge className="border-[#E2DFD5] bg-[#F7F5EE] text-[#0F172A]">
                {profile.visibility === 'public' ? t.visibilityPublic : t.visibilityAnonymous}
              </Badge>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge className="border-[#1D4ED8]/25 bg-[#EFF6FF] text-[#1D4ED8]">
              {t.facultyBadge(profile.faculty)}
            </Badge>
            <Badge className="border-[#059669]/25 bg-[#ECFDF5] text-[#065F46]">
              {t.targetLevelBadge(profile.level)}
            </Badge>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3 text-xs text-[#475569]">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#059669]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#0F172A]">
                {t.deleteTokenTitle}
              </p>
              <p className="mt-0.5 leading-relaxed">
                {t.deleteTokenBody(deleteToken ? `${deleteToken.slice(0, 8)}…` : t.deleteTokenInitializing)}
              </p>
            </div>
          </div>

          {syncError && (
            <p role="status" className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs font-medium text-[#92400E]">
              {syncError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-[#E2DFD5] pt-3">
            <Button variant="outline" onClick={() => setEditing(true)}>
              {t.editBtn}
            </Button>
            {syncStatus !== 'synced' && (
              <Button
                variant="secondary"
                disabled={syncStatus === 'syncing'}
                onClick={() => void syncNow()}
              >
                <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{t.syncNowBtn}</span>
              </Button>
            )}
            <Button
              variant="danger"
              onClick={() =>
                confirm(t.deleteConfirm) &&
                remove()
              }
            >
              {t.deleteDataBtn}
            </Button>
            <Link
              href="/profiles"
              className="ml-auto inline-flex min-h-11 items-center text-xs font-semibold text-[#1D4ED8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              {t.viewProfilesLink}
            </Link>
          </div>
        </Card>
      ) : (
        <ProfileForm initial={profile} onDone={() => setEditing(false)} />
      )}
    </ProfileFrame>
  );
}
