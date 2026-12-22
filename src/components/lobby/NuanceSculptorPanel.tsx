'use client';

/**
 * <NuanceSculptorPanel /> — Thanh Trượt Nặn Sắc Thái Sống (Live Nuance Sculptor).
 *
 * Cú đột phá cốt lõi của Tò He:
 * Nhập hoặc bấm Mic nói BẤT KỲ câu khó xử nào ngoài đời thật (bằng tiếng Việt hoặc ngoại ngữ)
 * → Kéo thanh trượt 5 màu bột thảo mộc (A2 → C2) để xem câu nói biến hình theo đúng kính ngữ & thể diện
 * → Soi X-Quang 3 trục ngữ dụng (Dùng với ai · Rủi ro sập bẫy · Bí quyết bản ngữ)
 * → Nghe phát âm bản ngữ 6 ngôn ngữ, sao chép gửi ngay, hoặc 1 chạm mở Phòng QR 60s cho cả lớp.
 */

import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Loader2,
  Mic,
  MicOff,
  Radio,
  ShieldAlert,
  Sparkles,
  Users,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useRef, useState, type CSSProperties } from 'react';
import type { FacultyTrackId } from '@/data/ulisMultilangData';
import { TOHE_FIGURINES, TOHE_PIGMENT_STEPS } from '@/lib/artCatalog';
import {
  playButtonPress,
  playSoftWarning,
  playSuccessChime,
  playTileTap,
  playToTeWhistle,
} from '@/lib/audioFeedback';
import {
  SCULPT_PRESETS_BY_TRACK,
  sculptRealSentence,
  type SculptedNuanceResult,
} from '@/lib/nuanceSculptor';
import {
  createSpeechRecognizer,
  speakInLanguage,
  type BrowserSpeechRecognitionInstance,
} from '@/lib/speech';
import { ToHeArtifact, ToHeSealStamp, type ArtifactState } from '@/components/ToHeArtifact';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

export interface NuanceSculptorPanelProps {
  trackId: FacultyTrackId;
  onOpenRoom?: () => void;
  onSwitchToPractice?: () => void;
  onSculptComplete?: (result: SculptedNuanceResult) => void;
}

const RISK_META = {
  danger: {
    label: 'Rủi ro mất thể diện',
    badgeClass: 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]',
    cardClass: 'border-[#FECDD3] bg-[#FFF1F2]/70',
    icon: ShieldAlert,
  },
  caution: {
    label: 'Hơi trực diện · Cần cân nhắc',
    badgeClass: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
    cardClass: 'border-[#FDE68A] bg-[#FFFBEB]/70',
    icon: AlertTriangle,
  },
  safe: {
    label: 'Chuẩn ngữ dụng · Giữ thể diện',
    badgeClass: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
    cardClass: 'border-[#A7F3D0] bg-[#ECFDF5]/65',
    icon: CheckCircle2,
  },
} as const;

export function NuanceSculptorPanel({
  trackId,
  onOpenRoom,
  onSwitchToPractice,
  onSculptComplete,
}: NuanceSculptorPanelProps) {
  const presets = SCULPT_PRESETS_BY_TRACK[trackId] ?? SCULPT_PRESETS_BY_TRACK.en;
  const defaultPreset = presets[0];
  const figurine = TOHE_FIGURINES[trackId] ?? TOHE_FIGURINES.en;

  const [inputText, setInputText] = useState(defaultPreset.sourceInput);
  const [result, setResult] = useState<SculptedNuanceResult>(defaultPreset.result);
  const [tierIdx, setTierIdx] = useState<number>(3); // Start at C1 so user immediately sees high-craft contrast, or drag down to A2
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recRef = useRef<BrowserSpeechRecognitionInstance | null>(null);

  const activeTier = result.levels[tierIdx] ?? result.levels[0];
  const activePigment = TOHE_PIGMENT_STEPS[tierIdx] ?? TOHE_PIGMENT_STEPS[0];
  const riskInfo = RISK_META[activeTier.riskLevel] ?? RISK_META.safe;
  const RiskIcon = riskInfo.icon;

  // Clay figurine state reacts physically to slider notch
  const moldingProgress = Math.min(1, 0.2 + tierIdx * 0.2);
  const artifactState: ArtifactState = loading
    ? 'molding'
    : activeTier.riskLevel === 'danger'
      ? 'awkward'
      : tierIdx >= 3
        ? 'happy'
        : 'idle';

  const handleTierSelect = (nextIdx: number) => {
    if (nextIdx === tierIdx) return;
    setTierIdx(nextIdx);
    setCopied(false);
    const tier = result.levels[nextIdx];
    if (tier?.riskLevel === 'danger') {
      playSoftWarning();
    } else if (nextIdx === 4) {
      playSuccessChime();
    } else {
      playTileTap();
    }
  };

  const handleSculpt = async (textOverride?: string) => {
    const query = (textOverride ?? inputText).trim();
    if (query.length < 2 || loading) return;
    playButtonPress();
    setLoading(true);
    setCopied(false);
    setMicError(null);

    try {
      const sculpted = await sculptRealSentence(query, trackId);
      setResult(sculpted);
      setTierIdx(3);
      if (sculpted.mode === 'llm') {
        playToTeWhistle();
      } else {
        playSuccessChime();
      }
      onSculptComplete?.(sculpted);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetClick = (presetIdx: number) => {
    const p = presets[presetIdx];
    if (!p) return;
    playTileTap();
    setInputText(p.sourceInput);
    setResult(p.result);
    setTierIdx(3);
    setCopied(false);
  };

  const handleToggleVoice = () => {
    if (isListening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const rec = createSpeechRecognizer('vi');
    if (!rec) {
      setMicError('Trình duyệt hiện chưa hỗ trợ nhận dạng giọng nói Web Speech.');
      return;
    }
    rec.lang = 'vi-VN';
    recRef.current = rec;
    setMicError(null);

    rec.onstart = () => {
      setIsListening(true);
      playTileTap();
    };
    rec.onresult = (ev) => {
      const spoken = ev?.results?.[0]?.[0]?.transcript?.trim() ?? '';
      if (spoken) {
        setInputText(spoken);
        void handleSculpt(spoken);
      }
    };
    rec.onerror = () => {
      setIsListening(false);
      setMicError('Không thu được giọng nói — kiểm tra quyền Micro hoặc gõ trực tiếp nhé.');
    };
    rec.onend = () => {
      setIsListening(false);
    };
    try {
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleCopySentence = async () => {
    try {
      await navigator.clipboard.writeText(activeTier.text);
      setCopied(true);
      playSuccessChime();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSpeak = () => {
    if (speakInLanguage(activeTier.text, trackId)) {
      playTileTap();
    }
  };

  return (
    <section
      aria-label="Thanh Trượt Nặn Sắc Thái Sống"
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* Left column (7 cols): Input + Live 5-Color Clay Slider + Sculpted Output */}
      <div className="bento-card space-y-4 p-4 sm:p-5 lg:col-span-7">
        {/* Input bar */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-bold tracking-tight text-[#0F172A] sm:text-xl">
                Nặn sắc thái câu nói đời thực của bạn
              </h2>
              <p className="text-xs text-[#475569]">
                Gõ hoặc nói bất kỳ câu khó xử nào (tiếng Việt hoặc {figurine.code}) → kéo thanh 5 màu Tò He để đổi độ lịch sự &amp; tránh bẫy văn hóa.
              </p>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-semibold',
                result.mode === 'llm'
                  ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                  : result.mode === 'curated'
                    ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                    : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#475569]',
              )}
            >
              <Sparkles className="size-3 shrink-0" aria-hidden="true" />
              <span>
                {result.mode === 'llm'
                  ? `Workers AI${result.latencyMs ? ` · ${(result.latencyMs / 1000).toFixed(1)}s` : ''}`
                  : result.mode === 'curated'
                    ? 'Tình huống Festival · 0ms'
                    : 'Khung ngoại tuyến · <5ms'}
              </span>
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSculpt();
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <div className="relative flex-1">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                maxLength={240}
                placeholder="VD: Thầy ơi cho em lùi deadline báo cáo sang thứ Sáu được không ạ?"
                aria-label="Nhập câu muốn nặn sắc thái"
                className="min-h-11 w-full rounded-xl border border-[var(--border-control)] bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#0F172A] placeholder:text-[#64748B] outline-none transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              <button
                type="button"
                onClick={handleToggleVoice}
                aria-label={isListening ? 'Dừng thu giọng nói' : 'Nói bằng giọng tiếng Việt'}
                title="Bấm để nói câu của bạn bằng micro"
                className={cn(
                  'absolute right-1.5 top-1/2 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8]',
                  isListening
                    ? 'bg-[#E11D48] text-white'
                    : 'bg-[#F7F5EE] text-[#475569] hover:bg-[#EFECE3] hover:text-[#0F172A]',
                )}
              >
                {isListening ? (
                  <MicOff className="size-4" aria-hidden="true" />
                ) : (
                  <Mic className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              variant="tohe"
              disabled={loading || inputText.trim().length < 2}
              className="shrink-0 px-4 text-xs sm:text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Đang nặn…</span>
                </>
              ) : (
                <>
                  <Wand2 className="size-4" aria-hidden="true" />
                  <span>Nặn 5 sắc thái</span>
                </>
              )}
            </Button>
          </form>

          {micError && (
            <p className="text-xs font-medium text-[#BE123C]" role="alert">
              {micError}
            </p>
          )}

          {/* One-tap Festival real-life dilemma presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B]">Thử nhanh:</span>
            {presets.map((preset, idx) => {
              const isCurrent = result.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(idx)}
                  className={cn(
                    'min-h-8 cursor-pointer rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8]',
                    isCurrent
                      ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#334155] hover:border-[#94A3B8] hover:bg-white',
                  )}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5-Color Botanical Clay Slider */}
        <div className="paper-craft-surface space-y-3 rounded-xl border border-[#E2DFD5] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0F172A]">
              Thanh trượt 5 màu bột Tò He thảo mộc
            </span>
            <span
              className="rounded-md px-2 py-0.5 font-mono text-xs font-bold"
              style={{ backgroundColor: activePigment.bg, color: activePigment.hex }}
            >
              {activePigment.level} · {activePigment.label} ({activePigment.meaning})
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={4}
            step={1}
            value={tierIdx}
            onChange={(e) => handleTierSelect(Number(e.target.value))}
            aria-label="Kéo chọn mức độ trang trọng từ A2 đến C2"
            style={
              {
                accentColor: activePigment.hex,
                '--slider-accent': activePigment.hex,
                '--slider-fill': `${(tierIdx / 4) * 100}%`,
              } as CSSProperties
            }
            className="eq-volume-range nuance-pigment-range h-2.5 w-full cursor-pointer rounded-full bg-[var(--track-control)]"
          />

          <div className="grid grid-cols-5 gap-1.5">
            {TOHE_PIGMENT_STEPS.map((step, idx) => {
              const selected = idx === tierIdx;
              return (
                <button
                  key={step.level}
                  type="button"
                  onClick={() => handleTierSelect(idx)}
                  aria-pressed={selected}
                  style={{
                    borderColor: selected ? step.hex : '#E2DFD5',
                    backgroundColor: selected ? step.bg : '#FFFFFF',
                  }}
                  className={cn(
                    'flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-1 py-1.5 text-center transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]',
                    selected ? 'scale-[1.02] shadow-xs' : 'hover:border-[#CBD5E1]',
                  )}
                >
                  <span
                    className="font-mono text-xs font-black leading-none"
                    style={{ color: selected ? step.hex : '#475569' }}
                  >
                    {step.level}
                  </span>
                  <span className="mt-1 truncate text-[10px] font-semibold text-[#334155]">
                    {step.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sculpted Target-Language Output Card */}
        <div
          className="rounded-2xl border-2 bg-white p-4 sm:p-5 transition-colors duration-200"
          style={{ borderColor: activePigment.hex }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-xs font-bold"
              style={{ backgroundColor: activePigment.bg, color: activePigment.hex }}
            >
              <span>{figurine.code} · {activeTier.level}</span>
              <span>·</span>
              <span>{activeTier.audience}</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSpeak}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                <Volume2 className="size-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>Nghe bản ngữ</span>
              </button>
              <button
                type="button"
                onClick={handleCopySentence}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E2DFD5] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#059669] hover:text-[#059669]"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-[#059669]" aria-hidden="true" />
                    <span className="text-[#059669]">Đã chép</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="size-3.5 text-[#475569]" aria-hidden="true" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="mt-3 text-lg font-bold leading-relaxed text-[#0F172A] sm:text-xl">
            {activeTier.text}
          </p>

          {activeTier.reading && (
            <p className="mt-1.5 text-xs font-medium text-[#475569]">
              {activeTier.reading}
            </p>
          )}

          <p className="mt-2.5 border-t border-[#E2DFD5] pt-2.5 text-xs leading-relaxed text-[#334155]">
            <strong className="text-[#0F172A]">Sắc thái tiếng Việt:</strong> {activeTier.literalVi}
          </p>
        </div>
      </div>

      {/* Right column (5 cols): Living Tò He Clay Stage + 3-Axis Cultural X-Ray + Stage Showdown Bridge */}
      <div className="bento-card flex flex-col justify-between space-y-4 p-4 sm:p-5 lg:col-span-5">
        <div className="space-y-3.5">
          {/* Live figurine reaction card */}
          <div className="paper-craft-surface flex items-center gap-3.5 rounded-2xl border border-[#E2DFD5] p-3.5">
            <div className="clay-pedestal relative flex shrink-0 flex-col items-center justify-center rounded-2xl p-1">
              <ToHeArtifact
                trackId={trackId}
                variant="stage"
                size={96}
                moldingProgress={moldingProgress}
                state={artifactState}
                interactiveTilt
                priority
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-serif text-base font-bold text-[#0F172A]">
                  {result.scenarioTitle}
                </p>
                {tierIdx >= 3 && <ToHeSealStamp label="Chuẩn bản ngữ" tone="emerald" />}
              </div>
              <p className="text-xs leading-relaxed text-[#475569]">
                {result.culturalTrapSummary}
              </p>
            </div>
          </div>

          {/* 3-Axis Pragmatic X-Ray */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[#0F172A]">
              Soi X-Quang Ngữ Dụng (Bậc {activeTier.level})
            </p>

            <div className={cn('rounded-xl border p-3 text-xs', riskInfo.cardClass)}>
              <div className="flex items-center gap-1.5 font-bold">
                <RiskIcon className="size-4 shrink-0" aria-hidden="true" />
                <span>{riskInfo.label}</span>
              </div>
              <p className="mt-1 leading-relaxed text-[#0F172A]">{activeTier.riskNote}</p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                  <Users className="size-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  <span>Đối tượng phù hợp</span>
                </p>
                <p className="mt-1 text-[#334155]">{activeTier.audience}</p>
              </div>

              <div className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                  <Sparkles className="size-3.5 text-[#E11D48]" aria-hidden="true" />
                  <span>Bí quyết bản ngữ Tò He</span>
                </p>
                <p className="mt-1 leading-relaxed text-[#334155]">{activeTier.craftTip}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom action bridge: Practice or Live Classroom QR */}
        <div className="space-y-2 border-t border-[#E2DFD5] pt-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {onSwitchToPractice && (
              <Button
                variant="primary"
                onClick={() => {
                  playButtonPress();
                  onSwitchToPractice();
                }}
                className="min-h-10 px-3 text-xs"
              >
                Luyện xếp 5 bậc A2→C2
              </Button>
            )}
            {onOpenRoom && (
              <Button
                variant="outline"
                onClick={() => {
                  playButtonPress();
                  onOpenRoom();
                }}
                className="min-h-10 gap-1.5 border-[#E11D48]/35 px-3 text-xs text-[#E11D48] hover:border-[#E11D48] hover:bg-[#FFF1F2] hover:text-[#BE123C]"
              >
                <Radio className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Phát Phòng QR lớp</span>
              </Button>
            )}
          </div>
          <p className="text-[11px] text-[#64748B]">
            Mẹo sân khấu: Thử kéo từ <strong>A2</strong> sang <strong>C2</strong> và bấm <strong>Nghe bản ngữ</strong> để cảm nhận ngay khoảng cách văn hóa.
          </p>
        </div>
      </div>
    </section>
  );
}
