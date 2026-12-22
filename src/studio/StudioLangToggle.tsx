'use client';

import { Globe } from 'lucide-react';
import {
  STUDIO_COPY,
  STUDIO_LANG_META,
  STUDIO_LANGS,
  isStudioLang,
  type StudioLang,
} from './copy';

export function StudioLangToggle({
  lang,
  onChange,
}: {
  lang: StudioLang;
  onChange: (lang: StudioLang) => void;
}) {
  const copy = STUDIO_COPY[lang];
  return (
    <label className="stitch-lang" aria-label={copy.languageLabel}>
      <Globe size={15} aria-hidden="true" className="stitch-lang-icon" />
      <select
        aria-label={copy.languageLabel}
        value={lang}
        onChange={(event) => {
          const next = event.target.value;
          if (isStudioLang(next)) {
            onChange(next);
          }
        }}
      >
        {STUDIO_LANGS.map((code) => (
          <option key={code} value={code}>
            {code.toUpperCase()} · {STUDIO_LANG_META[code].nativeLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
