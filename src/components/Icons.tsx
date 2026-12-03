import React from 'react';
import type { BeeSpeciesId } from '../game/types';
import { BEE_SPECIES } from '../game/catalog';
import { BEE_PORTRAIT_IMAGES } from '../assets/gameImages';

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

export const BeeAvatarIcon: React.FC<{
  speciesId: BeeSpeciesId;
  className?: string;
}> = ({ speciesId, className = 'w-12 h-12' }) => {
  const sp = BEE_SPECIES[speciesId];
  const src = BEE_PORTRAIT_IMAGES[speciesId];
  return (
    <div
      className={`relative rounded-xl overflow-hidden bg-[#1C1109] border-2 shadow-md ${className}`}
      style={{ borderColor: sp.accentColor }}
    >
      <img
        src={src}
        alt={sp.name}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover scale-110 select-none"
        draggable={false}
      />
    </div>
  );
};

export const CircularBuffBadge: React.FC<{
  label: string;
  sec: number;
  maxSec: number;
  color: string;
  icon: React.ReactNode;
}> = ({ label, sec, maxSec, color, icon }) => {
  const r = 16;
  const circ = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, sec / Math.max(0.1, maxSec)));
  const offset = circ * (1 - ratio);

  return (
    <div
      className="flex items-center gap-2 bg-[#120A05]/95 bg-honeycomb border-2 border-amber-400/75 rounded-2xl px-2.5 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.65)] backdrop-blur-sm"
      title={label}
    >
      <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 40 40" className="w-10 h-10 -rotate-90" aria-hidden="true">
          <circle
            cx="20"
            cy="20"
            r={r}
            fill="rgba(12, 7, 3, 0.9)"
            stroke="rgba(255, 255, 255, 0.22)"
            strokeWidth="3.5"
          />
          <circle
            cx="20"
            cy="20"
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
      </div>
      <div className="pr-1">
        <div className="text-[11px] font-bold text-white leading-tight whitespace-nowrap">
          {label}
        </div>
        <div className="text-xs font-extrabold font-num leading-tight" style={{ color }}>
          {sec.toFixed(1)}с
        </div>
      </div>
    </div>
  );
};
