'use client';

import { useId, useState } from 'react';
import { Button, Field, Input, Select } from '@/components/ui';
import {
  FACULTIES, LEVELS, profileSchema, useProfileStore, type Profile,
} from '@/store/profile-store';

export function ProfileForm({ initial, onDone }: { initial?: Profile | null; onDone?: () => void }) {
  const save = useProfileStore((s) => s.save);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const consentErrorId = useId();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const parsed = profileSchema.safeParse({
      displayName: f.get('displayName'),
      faculty: f.get('faculty'),
      level: f.get('level'),
      visibility: f.get('visibility'),
      consent: f.get('consent') === 'on',
    });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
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
      <Field label="Tên hiển thị" error={errors.displayName} required>
        <Input name="displayName" defaultValue={initial?.displayName} maxLength={40} autoComplete="nickname" />
      </Field>
      <Field label="Khoa" error={errors.faculty} required>
        <Select name="faculty" defaultValue={initial?.faculty ?? ''}>
          <option value="" disabled>Chọn khoa…</option>
          {FACULTIES.map((f) => <option key={f}>{f}</option>)}
        </Select>
      </Field>
      <Field label="Trình độ mục tiêu (CEFR)" error={errors.level} required>
        <Select name="level" defaultValue={initial?.level ?? ''}>
          <option value="" disabled>Chọn trình độ…</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </Select>
      </Field>
      <fieldset className="space-y-1">
        <legend className="text-sm font-semibold">Hiển thị trên trang Hồ sơ</legend>
        {[
          ['public', 'Công khai tên'],
          ['anonymous', 'Ẩn danh (hiển thị mã SV-XXXX)'],
        ].map(([v, t]) => (
          <label key={v} className="flex min-h-11 items-center gap-3 text-sm">
            <input type="radio" name="visibility" value={v} defaultChecked={(initial?.visibility ?? 'anonymous') === v} className="size-5 accent-[#1D4ED8]" />
            {t}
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
          <span>
            Tôi đồng ý lưu hồ sơ trên thiết bị này (chỉ hiện tên khi chọn Công khai; xóa bất cứ lúc nào).
          </span>
        </label>
        {errors.consent && (
          <p id={consentErrorId} role="alert" className="text-xs font-medium text-[#E11D48]">
            {errors.consent}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="tohe">{initial ? 'Lưu thay đổi' : 'Tạo hồ sơ'}</Button>
        {initial && onDone && (
          <Button type="button" variant="outline" onClick={onDone}>Hủy</Button>
        )}
      </div>
    </form>
  );
}
