import React from 'react';
import type { BackpackId, BeeSpeciesId, EggId, ToolId } from '../game/types';
import { BACKPACK_BY_ID, BEE_SPECIES, EGG_BY_ID, TOOL_BY_ID } from '../game/catalog';

const OUTLINE = '#2D1B0E';

export const HoneyJarIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="6"
      y="3"
      width="12"
      height="3.5"
      rx="1.2"
      fill="#B45309"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path
      d="M5.5 8.5C5.5 7.4 6.4 6.5 7.5 6.5H16.5C17.6 6.5 18.5 7.4 18.5 8.5V18.5C18.5 20.1 17.2 21.5 15.5 21.5H8.5C6.8 21.5 5.5 20.1 5.5 18.5V8.5Z"
      fill="#F59E0B"
      stroke={OUTLINE}
      strokeWidth="1.7"
    />
    <path
      d="M7 11.5C8.5 10.5 10 12.2 12 11.4C14 10.6 15.5 12 17 11.2V18.5C17 19.3 16.3 20 15.5 20H8.5C7.7 20 7 19.3 7 18.5V11.5Z"
      fill="#FDE047"
    />
    <path d="M8.5 9H15.5" stroke="#FEF9C3" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const PollenFlowerIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="6.5" r="3" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="17.2" cy="10.2" r="3" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="15.2" cy="16.2" r="3" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="8.8" cy="16.2" r="3" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="6.8" cy="10.2" r="3" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="12" cy="12" r="3.8" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.5" />
  </svg>
);

export const EggSvgIcon: React.FC<{
  eggId: EggId;
  className?: string;
}> = ({ eggId, className = 'w-12 h-12' }) => {
  const egg = EGG_BY_ID[eggId];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path
        d="M20 4C13.5 4 8.5 14.5 8.5 23.5C8.5 31 13.4 36 20 36C26.6 36 31.5 31 31.5 23.5C31.5 14.5 26.5 4 20 4Z"
        fill={egg.shellColor}
        stroke={OUTLINE}
        strokeWidth="2.2"
      />
      <circle cx="15.5" cy="18" r="2.6" fill={egg.spotColor} opacity="0.88" />
      <circle cx="24" cy="24" r="3.3" fill={egg.spotColor} opacity="0.88" />
      <circle cx="17.5" cy="28.5" r="2" fill={egg.spotColor} opacity="0.82" />
      {(eggId === 'diamond_egg' || eggId === 'mythic_egg') && (
        <path
          d="M20 8L26 19L20 30L14 19Z"
          fill="#FFFFFF"
          opacity="0.28"
          stroke="#FFFFFF"
          strokeWidth="1"
        />
      )}
      <path
        d="M14 13C14.8 9.8 16.8 7.8 18.8 7.2"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
};

export const TreatSvgIcon: React.FC<{
  star?: boolean;
  className?: string;
}> = ({ star = false, className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    {star ? (
      <path
        d="M18 3L22.2 12.2L32 13.4L24.8 20.1L26.7 30L18 25.1L9.3 30L11.2 20.1L4 13.4L13.8 12.2Z"
        fill="#FDE047"
        stroke={OUTLINE}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    ) : (
      <>
        <circle cx="18" cy="19" r="11" fill="#D97706" stroke={OUTLINE} strokeWidth="2" />
        <circle cx="18" cy="18" r="7.5" fill="#FDE68A" />
        <circle cx="15" cy="16" r="1.6" fill="#78350F" />
        <circle cx="21" cy="17" r="1.5" fill="#78350F" />
        <circle cx="18" cy="21" r="1.6" fill="#78350F" />
      </>
    )}
  </svg>
);

export const BeeAvatarIcon: React.FC<{
  speciesId: BeeSpeciesId;
  className?: string;
  gifted?: boolean;
}> = ({ speciesId, className = 'w-12 h-12', gifted = false }) => {
  const sp = BEE_SPECIES[speciesId];
  return (
    <div
      className={`relative rounded-xl overflow-hidden border-2 shadow-md flex items-center justify-center ${
        gifted
          ? 'bg-gradient-to-br from-[#3B2A06] via-[#1C1109] to-[#3B2A06] ring-2 ring-yellow-300/60'
          : 'bg-[#1C1109]'
      } ${className}`}
      style={{ borderColor: gifted ? '#FDE047' : sp.accentColor }}
      title={gifted ? `Одарённая ${sp.name}` : sp.name}
    >
      <svg viewBox="0 0 40 40" className="w-[88%] h-[88%]" aria-hidden="true">
        {/* Wings */}
        <ellipse
          cx="14"
          cy="11"
          rx="6.5"
          ry="4.2"
          transform="rotate(-18 14 11)"
          fill={sp.wingTint}
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        <ellipse
          cx="25"
          cy="11"
          rx="6.5"
          ry="4.2"
          transform="rotate(18 25 11)"
          fill={sp.wingTint}
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        {/* Cube-Bee Body */}
        <rect
          x="8"
          y="13"
          width="24"
          height="19"
          rx="5"
          fill={sp.bodyColor}
          stroke={gifted ? '#FEF08A' : OUTLINE}
          strokeWidth="2"
        />
        {/* Stripes */}
        <rect x="9" y="18" width="6" height="9" rx="1.2" fill={sp.stripeColor} />
        <rect x="17" y="14" width="4.5" height="17" rx="1" fill={sp.stripeColor} opacity="0.85" />
        {/* Eyes / Glasses */}
        {speciesId === 'cool' ? (
          <>
            <rect x="23" y="17.5" width="9" height="4.5" rx="1" fill="#0F172A" />
            <rect x="24" y="18.5" width="3" height="2" fill="#38BDF8" />
            <rect x="28" y="18.5" width="3" height="2" fill="#38BDF8" />
          </>
        ) : (
          <>
            <circle cx="25.5" cy="20" r="2.3" fill="#1C1917" />
            <circle cx="26.1" cy="19.3" r="0.8" fill="#FFFFFF" />
            <circle cx="30" cy="20.2" r="1.9" fill="#1C1917" />
            <circle cx="30.5" cy="19.6" r="0.65" fill="#FFFFFF" />
          </>
        )}
        <path
          d="M25.5 25.5C27 26.8 28.8 26.8 30 25.5"
          stroke={OUTLINE}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {(speciesId === 'royal' || sp.rarity === 'mythic') && (
          <path
            d="M19 13L21 8.5L24 11.5L27 8.5L29 13Z"
            fill={sp.rarity === 'mythic' ? '#E879F9' : '#FDE047'}
            stroke={OUTLINE}
            strokeWidth="1.2"
          />
        )}
        {speciesId === 'shocked' && (
          <path
            d="M18 7.5L15.5 13H19L17 17.5"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
      {gifted && (
        <span className="absolute top-0.5 right-0.5 text-[10px] leading-none font-extrabold text-yellow-300 drop-shadow">
          ★
        </span>
      )}
    </div>
  );
};

export const BackpackSvgIcon: React.FC<{
  backpackId: BackpackId;
  className?: string;
}> = ({ backpackId, className = 'w-11 h-11' }) => {
  const bp = BACKPACK_BY_ID[backpackId];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect
        x="13"
        y="5"
        width="14"
        height="5"
        rx="2"
        fill={bp.accentColor}
        stroke={OUTLINE}
        strokeWidth="1.8"
      />
      <rect
        x="8"
        y="9"
        width="24"
        height="25"
        rx="6"
        fill={bp.color}
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <rect
        x="11"
        y="17"
        width="18"
        height="13"
        rx="3"
        fill={bp.accentColor}
        opacity="0.92"
        stroke={OUTLINE}
        strokeWidth="1.5"
      />
      <line x1="15" y1="22" x2="25" y2="22" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

export const ToolSvgIcon: React.FC<{
  toolId: ToolId;
  className?: string;
}> = ({ toolId, className = 'w-11 h-11' }) => {
  const tool = TOOL_BY_ID[toolId];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <line
        x1="10"
        y1="32"
        x2="25"
        y2="17"
        stroke={tool.handleColor}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <line
        x1="10"
        y1="32"
        x2="25"
        y2="17"
        stroke={OUTLINE}
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.35"
      />
      {(toolId === 'scoop' || toolId === 'super_scooper') && (
        <path
          d="M21 12C25 8 32 9 33 14C34 19 28 24 23 20Z"
          fill={tool.color}
          stroke={OUTLINE}
          strokeWidth="2"
        />
      )}
      {toolId === 'rake' && (
        <g stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round">
          <line x1="20" y1="11" x2="32" y2="23" stroke={tool.color} strokeWidth="3.8" />
          <line x1="22" y1="13" x2="27" y2="8" stroke={tool.color} strokeWidth="2.5" />
          <line x1="26" y1="17" x2="31" y2="12" stroke={tool.color} strokeWidth="2.5" />
          <line x1="30" y1="21" x2="35" y2="16" stroke={tool.color} strokeWidth="2.5" />
        </g>
      )}
      {toolId === 'clippers' && (
        <g>
          <path
            d="M20 18L33 9L25 21Z"
            fill={tool.color}
            stroke={OUTLINE}
            strokeWidth="1.8"
          />
          <path
            d="M20 18L31 27L22 22Z"
            fill="#E2E8F0"
            stroke={OUTLINE}
            strokeWidth="1.8"
          />
        </g>
      )}
      {toolId === 'magnet' && (
        <path
          d="M20 12A7 7 0 1 1 30 22"
          fill="none"
          stroke={tool.color}
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      {toolId === 'vacuum' && (
        <path
          d="M19 18L31 8L35 16L24 23Z"
          fill={tool.color}
          stroke={OUTLINE}
          strokeWidth="2"
        />
      )}
    </svg>
  );
};

export const CircularBuffBadge: React.FC<{
  label: string;
  stacks: number;
  sec: number;
  maxSec: number;
  color: string;
  icon: React.ReactNode;
}> = ({ label, stacks, sec, maxSec, color, icon }) => {
  const r = 15;
  const circ = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, sec / Math.max(0.1, maxSec)));
  const offset = circ * (1 - ratio);

  return (
    <div
      className="flex items-center gap-2 bg-[#120A05]/95 bg-honeycomb border-2 rounded-2xl px-2.5 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.65)] backdrop-blur-sm"
      style={{ borderColor: color }}
      title={`${label} ×${stacks}`}
    >
      <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 38 38" className="w-9 h-9 -rotate-90" aria-hidden="true">
          <circle
            cx="19"
            cy="19"
            r={r}
            fill="rgba(12, 7, 3, 0.92)"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="3.5"
          />
          <circle
            cx="19"
            cy="19"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          {icon}
        </div>
        {stacks > 1 && (
          <span className="absolute -top-1 -right-1 px-1 rounded-full bg-amber-300 text-[#120A05] border border-[#120A05] font-num font-extrabold text-[10px] leading-tight">
            ×{stacks}
          </span>
        )}
      </div>
      <div className="pr-0.5 leading-tight">
        <div className="text-[11px] font-bold text-white whitespace-nowrap flex items-center gap-1">
          <span>{label}</span>
          {stacks === 1 && (
            <span className="font-num text-[10px] text-amber-200">×1</span>
          )}
        </div>
        <div className="text-xs font-extrabold font-num" style={{ color }}>
          {sec.toFixed(1)}с
        </div>
      </div>
    </div>
  );
};
