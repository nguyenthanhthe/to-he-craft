'use client';

import { STUDIO_LANGS, STUDIO_COPY, type StudioLang } from './copy';

export function StudioLangToggle({
  lang,
  onChange,
}: {
  lang: StudioLang;
  onChange: (lang: StudioLang) => void;
}) {
  const copy = STUDIO_COPY[lang];
  return (
    <div className="stitch-lang" role="group" aria-label={copy.languageLabel}>
      {STUDIO_LANGS.map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={lang === code}
          onClick={() => onChange(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
