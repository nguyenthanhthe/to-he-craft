'use client';

import { useId, useState } from 'react';
import { Button, Field, Input, Select } from '@/components/ui';
import { getAccountCopy } from '@/i18n/account';
import { useGameLang } from '@/i18n/types';
import {
  FACULTIES, LEVELS, profileSchema, useProfileStore, type Profile,
} from '@/store/profile-store';

export function ProfileForm({ initial, onDone }: { initial?: Profile | null; onDone?: () => void }) {
  const lang = useGameLang();
  const t = getAccountCopy(lang);
  const save = useProfileStore((s) => s.save);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const consentErrorId = useId();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const rawName = String(f.get('displayName') ?? '');
    const parsed = profileSchema.safeParse({
      displayName: rawName,
      faculty: f.get('faculty'),
      level: f.get('level'),
      visibility: f.get('visibility'),
      consent: f.get('consent') === 'on',
    });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (errs[key]) continue;
        if (key === 'displayName') {
          errs[key] = rawName.trim().length > 40 ? t.errNameMax : t.errNameMin;
        } else if (key === 'faculty') {
          errs[key] = t.errFaculty;
        } else if (key === 'level') {
          errs[key] = t.errLevel;
        } else if (key === 'consent') {
          errs[key] = t.errConsent;
        } else {
          errs[key] = issue.message;
        }
      }
      return setErrors(errs);
    }
    setErrors({});
    const data = { ...parsed.data } as Partial<typeof parsed.data>;
    delete data.consent;
    save(data as Omit<typeof parsed.data, 'consent'>);
    onDone?.();
  }

  return (
    <form onSubmit={submit} className="bento-card space-y-4 p-5" noValidate>
      <Field label={t.formDisplayName} error={errors.displayName} required>
        <Input name="displayName" defaultValue={initial?.displayName} maxLength={40} autoComplete="nickname" />
      </Field>
      <Field label={t.formFaculty} error={errors.faculty} required>
        <Select name="faculty" defaultValue={initial?.faculty ?? ''}>
          <option value="" disabled>{t.formFacultyPlaceholder}</option>
          {FACULTIES.map((f) => <option key={f}>{f}</option>)}
        </Select>
      </Field>
      <Field label={t.formLevel} error={errors.level} required>
        <Select name="level" defaultValue={initial?.level ?? ''}>
          <option value="" disabled>{t.formLevelPlaceholder}</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </Select>
      </Field>
      <fieldset className="space-y-1">
        <legend className="text-sm font-semibold">{t.formVisibilityLegend}</legend>
        {[
          ['public', t.formVisibilityPublic],
          ['anonymous', t.formVisibilityAnonymous],
        ].map(([v, labelText]) => (
          <label key={v} className="flex min-h-11 items-center gap-3 text-sm">
            <input type="radio" name="visibility" value={v} defaultChecked={(initial?.visibility ?? 'anonymous') === v} className="size-5 accent-[#1D4ED8]" />
            {labelText}
          </label>
        ))}
      </fieldset>
      <div>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-snug">
          <input
            type="checkbox"
            name="consent"
            defaultChecked={!!initial}
            aria-required="true"
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? consentErrorId : undefined}
            className="mt-0.5 size-5 shrink-0 accent-[#1D4ED8]"
          />
          <span>{t.formConsent}</span>
        </label>
        {errors.consent && (
          <p id={consentErrorId} role="alert" className="text-xs font-medium text-[#E11D48]">
            {errors.consent}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="tohe">{initial ? t.formSaveChanges : t.formCreateProfile}</Button>
        {initial && onDone && (
          <Button type="button" variant="outline" onClick={onDone}>{t.formCancel}</Button>
        )}
      </div>
    </form>
  );
}
