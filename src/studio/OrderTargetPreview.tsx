'use client';

import { CarpModel } from './FairEntry';
import type { AccessoryId, FolkBaseId } from '@/atelier/engine/figurineDna';

export interface OrderTargetPreviewProps {
  baseId: FolkBaseId;
  accId: AccessoryId;
  recipeTitle: string;
  firstPigment: { label: string; hex: string };
  secondPigment: { label: string; hex: string };
  blendPigment: { label: string; hex: string };
  instructions: string;
}

function FigurineGlyph({ baseId, fill }: { baseId: FolkBaseId; fill: string }) {
  switch (baseId) {
    case 'carp':
      return (
        <g>
          {/* Tail fin */}
          <path d="M52 72 Q34 56 38 42 Q50 52 56 62 Z" fill={fill} opacity="0.88" />
          <path d="M52 72 Q36 82 42 94 Q54 84 58 76 Z" fill={fill} opacity="0.78" />
          {/* Curved leaping carp body */}
          <path d="M48 66 C52 38, 86 30, 102 48 C114 62, 102 88, 76 86 C60 85, 50 76, 48 66 Z" fill={fill} />
          {/* Cream belly highlight */}
          <path d="M62 72 C72 80, 92 78, 98 64 C90 70, 74 72, 62 72 Z" fill="#FFF4D8" opacity="0.78" />
          {/* Dorsal fin */}
          <path d="M68 38 Q78 24 90 36 Z" fill="#F2B84B" />
          {/* Soulful eye */}
          <circle cx="91" cy="54" r="5" fill="#23120A" />
          <circle cx="89.4" cy="52.4" r="1.7" fill="#FFFDF8" />
          <circle cx="92.8" cy="55.6" r="0.9" fill="#FFFDF8" />
        </g>
      );
    case 'lotus':
      return (
        <g>
          <ellipse cx="76" cy="84" rx="28" ry="8" fill="#5D8C48" />
          <path d="M76 34 C64 50, 62 72, 76 82 C90 72, 88 50, 76 34 Z" fill={fill} />
          <path d="M76 82 C54 74, 46 56, 56 44 C64 56, 68 70, 76 82 Z" fill={fill} opacity="0.88" />
          <path d="M76 82 C98 74, 106 56, 96 44 C88 56, 84 70, 76 82 Z" fill={fill} opacity="0.88" />
          <circle cx="76" cy="64" r="7" fill="#F5C954" />
        </g>
      );
    case 'dragon':
      return (
        <g>
          <path d="M46 76 C44 50, 64 34, 86 40 C102 44, 108 60, 96 74 C86 86, 60 88, 46 76 Z" fill={fill} />
          <path d="M56 38 L64 26 L70 38 L78 26 L84 39" fill="none" stroke="#F5C44F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="88" cy="54" r="4.8" fill="#23120A" />
          <circle cx="86.5" cy="52.5" r="1.6" fill="#FFFDF8" />
          <path d="M98 62 Q108 60 110 66" fill="none" stroke="#F5C44F" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'rabbit':
      return (
        <g>
          <ellipse cx="66" cy="34" rx="6.5" ry="18" transform="rotate(-10 66 34)" fill={fill} />
          <ellipse cx="86" cy="34" rx="6.5" ry="18" transform="rotate(10 86 34)" fill={fill} />
          <ellipse cx="76" cy="66" rx="22" ry="22" fill={fill} />
          <circle cx="68" cy="63" r="4.3" fill="#23120A" />
          <circle cx="84" cy="63" r="4.3" fill="#23120A" />
          <circle cx="66.8" cy="61.6" r="1.4" fill="#FFFDF8" />
          <circle cx="82.8" cy="61.6" r="1.4" fill="#FFFDF8" />
          <circle cx="76" cy="70" r="2.2" fill="#E87D75" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx="76" cy="72" rx="20" ry="18" fill={fill} />
          <circle cx="76" cy="50" r="17" fill={fill} />
          <circle cx="76" cy="74" r="11" fill="#FFF4D8" opacity="0.72" />
          <circle cx="70" cy="48" r="4" fill="#23120A" />
          <circle cx="82" cy="48" r="4" fill="#23120A" />
          <circle cx="68.8" cy="46.8" r="1.4" fill="#FFFDF8" />
          <circle cx="80.8" cy="46.8" r="1.4" fill="#FFFDF8" />
          <path d="M72 56 Q76 60 80 56" fill="none" stroke="#3D190C" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
  }
}

function AccessoryCrown({ accId }: { accId: AccessoryId }) {
  if (accId === 'none') return null;
  if (accId === 'nonla') {
    return (
      <g transform="translate(0, -2)">
        <path d="M46 40 L76 18 L106 40 Q76 46 46 40 Z" fill="#F0CD82" stroke="#B67C32" strokeWidth="2" />
        <line x1="76" y1="18" x2="76" y2="42" stroke="#C58B3B" strokeWidth="1.4" opacity="0.6" />
      </g>
    );
  }
  return (
    <g transform="translate(96, 22)">
      <circle cx="0" cy="0" r="11" fill="#FFF6DE" stroke="#D29B44" strokeWidth="2" />
      <path d="M0 -5 L1.8 -1.2 L6 -0.8 L2.8 2 L3.7 6 L0 3.8 L-3.7 6 L-2.8 2 L-6 -0.8 L-1.8 -1.2 Z" fill="#C83E28" />
    </g>
  );
}

export function OrderTargetPreview({
  baseId,
  accId,
  recipeTitle,
  firstPigment,
  secondPigment,
  blendPigment,
  instructions,
}: OrderTargetPreviewProps) {
  return (
    <div className="stitch-order-preview">
      <div className="stitch-order-pedestal" aria-hidden="true">
        {baseId === 'carp' && accId === 'nonla' ? <CarpModel/> : <svg viewBox="0 0 152 128" className="stitch-order-pedestal-svg" role="presentation">
          <defs>
            <radialGradient id="orderGlow" cx="50%" cy="46%" r="52%">
              <stop offset="0%" stopColor={blendPigment.hex} stopOpacity="0.34" />
              <stop offset="68%" stopColor="#F5CA78" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#F5CA78" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="orderTray" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ECC47D" />
              <stop offset="100%" stopColor="#B97B35" />
            </linearGradient>
          </defs>
          {/* Warm ambient craft glow */}
          <circle cx="76" cy="58" r="54" fill="url(#orderGlow)" />
          {/* Woven bamboo tray pedestal */}
          <ellipse cx="76" cy="108" rx="54" ry="13" fill="#8D5320" opacity="0.22" />
          <ellipse cx="76" cy="104" rx="50" ry="11" fill="url(#orderTray)" stroke="#8F5520" strokeWidth="2" />
          <ellipse cx="76" cy="103" rx="42" ry="7.5" fill="none" stroke="#F8E0A8" strokeWidth="1.2" opacity="0.6" />
          {/* Bamboo skewer */}
          <line x1="76" y1="84" x2="76" y2="106" stroke="#C59348" strokeWidth="4.5" strokeLinecap="round" />
          {/* Target folk figurine illustration */}
          <FigurineGlyph baseId={baseId} fill={blendPigment.hex} />
          {/* Target accessory crown / emblem */}
          <AccessoryCrown accId={accId} />
        </svg>}
      </div>

      <div className="stitch-order-details">
        <strong className="stitch-order-recipe">{recipeTitle}</strong>
        <p className="stitch-order-instructions">{instructions}</p>
        <div className="stitch-order-pigments" aria-label={blendPigment.label}>
          <span className="stitch-pigment-chip">
            <span className="stitch-pigment-dot" style={{ backgroundColor: firstPigment.hex }} />
            <span>{firstPigment.label}</span>
          </span>
          <span className="stitch-pigment-op" aria-hidden="true">+</span>
          <span className="stitch-pigment-chip">
            <span className="stitch-pigment-dot" style={{ backgroundColor: secondPigment.hex }} />
            <span>{secondPigment.label}</span>
          </span>
          <span className="stitch-pigment-op" aria-hidden="true">→</span>
          <span className="stitch-pigment-chip is-blend">
            <span className="stitch-pigment-dot" style={{ backgroundColor: blendPigment.hex }} />
            <strong>{blendPigment.label}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
