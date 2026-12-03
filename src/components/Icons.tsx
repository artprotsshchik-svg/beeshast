import React from 'react';
import type {
  BackpackId,
  BearId,
  BeeSpeciesId,
  BeltId,
  BootsId,
  EggId,
  GuardId,
  HotbarAssignableId,
  MaskId,
  SprinklerId,
  StickerId,
  ToolId,
} from '../game/types';
import {
  BACKPACK_BY_ID,
  BEAR_BY_ID,
  BEE_SPECIES,
  BELT_BY_ID,
  BOOTS_BY_ID,
  EGG_BY_ID,
  GUARD_BY_ID,
  MASK_BY_ID,
  SPRINKLER_BY_ID,
  STICKER_BY_ID,
  TOOL_BY_ID,
  UNIFIED_ITEM_DEFS,
} from '../game/catalog';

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
      className={`relative rounded-xl overflow-hidden border-[2.5px] shadow-sm flex items-center justify-center ${
        gifted
          ? 'bg-gradient-to-br from-[#FEF08A] via-[#FFFBEB] to-[#FDE047] ring-2 ring-amber-400'
          : 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7]'
      } ${className}`}
      style={{ borderColor: gifted ? '#CA8A04' : sp.accentColor }}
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
          stroke={gifted ? '#CA8A04' : OUTLINE}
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
        ) : speciesId === 'digital' ? (
          <>
            <rect x="22" y="16.5" width="10.5" height="6" rx="1.5" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.2" />
            <rect x="24" y="18.5" width="2.5" height="2" fill="#22D3EE" />
            <rect x="28" y="18.5" width="2.5" height="2" fill="#E879F9" />
            <line x1="15" y1="13" x2="13" y2="7" stroke="#22D3EE" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="13" cy="6.5" r="1.7" fill="#E879F9" />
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
        <span className="absolute top-0.5 right-0.5 text-[10px] leading-none font-extrabold text-amber-600 drop-shadow">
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
      {toolId === 'pulsar' && (
        <g>
          <circle cx="27" cy="14" r="8" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <circle cx="27" cy="14" r="4" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
        </g>
      )}
      {toolId === 'electro_magnet' && (
        <g>
          <path d="M19 14A7 7 0 1 1 29 24" fill="none" stroke={tool.color} strokeWidth="5" strokeLinecap="round" />
          <path d="M25 11L29 8L27 14L31 12" fill="none" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {(toolId === 'honey_dipper' || toolId === 'porcelain_dipper') && (
        <g>
          <rect x="21" y="7" width="12" height="11" rx="5" transform="rotate(-35 27 12.5)" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <line x1="22" y1="11" x2="31" y2="16" stroke={toolId === 'porcelain_dipper' ? '#CBD5E1' : '#92400E'} strokeWidth="2" />
        </g>
      )}
      {toolId === 'bubble_wand' && (
        <g>
          <circle cx="27" cy="13" r="8" fill="#BAE6FD" fillOpacity="0.6" stroke={tool.color} strokeWidth="3.2" />
          <circle cx="24" cy="10" r="2" fill="#FFFFFF" />
        </g>
      )}
      {(toolId === 'scythe' || toolId === 'dark_scythe') && (
        <path
          d="M21 17C24 8 34 6 36 16C31 12 27 14 24 20Z"
          fill={tool.color}
          stroke={OUTLINE}
          strokeWidth="2"
        />
      )}
      {toolId === 'petal_wand' && (
        <g>
          <circle cx="27" cy="13" r="7.5" fill={tool.color} stroke={OUTLINE} strokeWidth="1.8" />
          <circle cx="27" cy="13" r="3" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.2" />
        </g>
      )}
      {toolId === 'tide_popper' && (
        <g>
          <path d="M19 18L30 7L35 15L23 22Z" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <path d="M29 6L36 6L34 13Z" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.4" />
        </g>
      )}
      {toolId === 'gummyballer' && (
        <g>
          <circle cx="27" cy="13" r="8" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <circle cx="24.5" cy="10.5" r="2.5" fill="#FDE047" />
          <circle cx="30" cy="15" r="2" fill="#A855F7" />
        </g>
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
      className="animate-buff-in flex items-center gap-1.5 bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[2.5px] rounded-2xl px-2 py-1 shadow-[0_3px_0_rgba(45,27,14,0.28)]"
      style={{ borderColor: color }}
      title={`${label} ×${stacks}`}
    >
      <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 38 38" className="w-8 h-8 -rotate-90" aria-hidden="true">
          <circle
            cx="19"
            cy="19"
            r={r}
            fill="#3B2313"
            stroke="rgba(255, 255, 255, 0.25)"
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
        <span className="absolute -top-1 -right-1 px-1 rounded-full bg-amber-300 text-[#2D1B0E] border-[1.5px] border-[#2D1B0E] font-num font-extrabold text-[10px] leading-tight shadow-xs">
          ×{stacks}
        </span>
      </div>
      <div className="pr-1 font-num font-extrabold text-xs text-[#3B2313] leading-none">
        {sec.toFixed(0)}с
      </div>
    </div>
  );
};

export const SquareBuffTile: React.FC<{
  label: string;
  stacks: number;
  sec: number;
  maxSec: number;
  color: string;
  icon: React.ReactNode;
}> = ({ label, stacks, sec, maxSec, color, icon }) => {
  const ratio = Math.max(0, Math.min(1, sec / Math.max(0.1, maxSec)));
  const fillPct = Math.round(ratio * 100);

  return (
    <div
      className="animate-buff-in relative w-10 h-10 rounded-lg overflow-hidden bg-[#24150B]/92 border-2 shadow-[0_2px_0_rgba(20,10,4,0.55)] flex items-center justify-center"
      style={{ borderColor: color }}
      title={`${label} ×${stacks} (${sec.toFixed(0)}с)`}
    >
      <div
        className="absolute bottom-0 inset-x-0 transition-[height] duration-150 opacity-35"
        style={{ height: `${fillPct}%`, backgroundColor: color }}
      />
      <div className="relative z-10 flex items-center justify-center drop-shadow">
        {icon}
      </div>
      {stacks > 1 && (
        <span className="absolute top-0.5 right-0.5 z-20 px-1 rounded bg-[#180E07]/90 text-[#FDE047] font-num font-extrabold text-[9px] leading-tight">
          ×{stacks}
        </span>
      )}
      <span className="absolute bottom-0.5 left-0.5 z-20 px-0.5 rounded bg-[#180E07]/85 text-white font-num font-bold text-[8px] leading-none">
        {sec.toFixed(0)}с
      </span>
    </div>
  );
};

export const TicketIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 7.5C4 6.67 4.67 6 5.5 6H18.5C19.33 6 20 6.67 20 7.5V10.2C19.1 10.45 18.5 11.15 18.5 12C18.5 12.85 19.1 13.55 20 13.8V16.5C20 17.33 19.33 18 18.5 18H5.5C4.67 18 4 17.33 4 16.5V13.8C4.9 13.55 5.5 12.85 5.5 12C5.5 11.15 4.9 10.45 4 10.2V7.5Z"
      fill="#FACC15"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path
      d="M12 8.8L12.95 10.75L15.1 11.05L13.55 12.55L13.9 14.7L12 13.7L10.1 14.7L10.45 12.55L8.9 11.05L11.05 10.75L12 8.8Z"
      fill="#B45309"
    />
  </svg>
);

export const BearAvatarIcon: React.FC<{
  bearId: BearId;
  className?: string;
}> = ({ bearId, className = 'w-12 h-12' }) => {
  const bear = BEAR_BY_ID[bearId];
  return (
    <div
      className={`rounded-2xl overflow-hidden border-[2.5px] bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] flex items-center justify-center shrink-0 shadow-sm ${className}`}
      style={{ borderColor: bear.accentColor }}
    >
      <svg viewBox="0 0 40 40" className="w-[90%] h-[90%]" aria-hidden="true">
        {/* Ears */}
        <circle cx="11" cy="12" r="5" fill={bear.furColor} stroke={OUTLINE} strokeWidth="1.8" />
        <circle cx="29" cy="12" r="5" fill={bear.furColor} stroke={OUTLINE} strokeWidth="1.8" />
        <circle cx="11" cy="12" r="2.2" fill={bear.snoutColor} opacity="0.85" />
        <circle cx="29" cy="12" r="2.2" fill={bear.snoutColor} opacity="0.85" />
        {/* Head */}
        <rect
          x="8"
          y="11"
          width="24"
          height="22"
          rx="9"
          fill={bear.furColor}
          stroke={OUTLINE}
          strokeWidth="2"
        />
        {/* Panda eye patches */}
        {bearId === 'panda_bear' && (
          <>
            <ellipse cx="14.5" cy="19.5" rx="3.4" ry="2.9" fill="#1E293B" />
            <ellipse cx="25.5" cy="19.5" rx="3.4" ry="2.9" fill="#1E293B" />
          </>
        )}
        {/* Eyes */}
        <circle cx="14.5" cy="19.5" r="1.7" fill={bearId === 'panda_bear' ? '#FFFFFF' : '#111827'} />
        <circle cx="25.5" cy="19.5" r="1.7" fill={bearId === 'panda_bear' ? '#FFFFFF' : '#111827'} />
        {/* Snout */}
        <ellipse
          cx="20"
          cy="26"
          rx="6.5"
          ry="4.8"
          fill={bearId === 'panda_bear' ? '#E2E8F0' : bear.snoutColor}
          stroke={OUTLINE}
          strokeWidth="1.3"
        />
        <ellipse cx="20" cy="24.4" rx="2.3" ry="1.6" fill="#111827" />
        <path
          d="M17.5 27.6C18.8 28.8 21.2 28.8 22.5 27.6"
          stroke={OUTLINE}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Accent Bandana/Bow */}
        <path d="M13 32.5H27" stroke={bear.accentColor} strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
};

export const SprinklerSvgIcon: React.FC<{
  sprinklerId: SprinklerId;
  className?: string;
}> = ({ sprinklerId, className = 'w-10 h-10' }) => {
  const sp = SPRINKLER_BY_ID[sprinklerId];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="17" y="18" width="6" height="15" rx="2" fill={sp.color} stroke={OUTLINE} strokeWidth="1.8" />
      <rect x="11" y="30" width="18" height="4" rx="2" fill={sp.accentColor} stroke={OUTLINE} strokeWidth="1.6" />
      <circle cx="20" cy="15" r="6" fill={sp.accentColor} stroke={OUTLINE} strokeWidth="1.8" />
      <path d="M12 12L7 8M28 12L33 8M20 8V4" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};

export const HotbarItemSvgIcon: React.FC<{
  itemId: HotbarAssignableId | 'robo_pass' | 'ant_pass';
  sprinklerId?: SprinklerId | null;
  className?: string;
}> = ({ itemId, sprinklerId, className = 'w-7 h-7' }) => {
  if (itemId === 'sprinkler') {
    return (
      <SprinklerSvgIcon
        sprinklerId={sprinklerId ?? 'basic_sprinkler'}
        className={className}
      />
    );
  }
  if (itemId === 'treat') {
    return <TreatSvgIcon className={className} />;
  }
  if (itemId === 'strawberry') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path
          d="M18 31C12 28 8 21 9 14C9.5 10.5 13 9 18 9C23 9 26.5 10.5 27 14C28 21 24 28 18 31Z"
          fill="#F43F5E"
          stroke={OUTLINE}
          strokeWidth="1.8"
        />
        <path d="M12 10L15 6L18 9L21 6L24 10Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.4" />
        <circle cx="15" cy="16" r="1" fill="#FEF08A" />
        <circle cx="21" cy="17" r="1" fill="#FEF08A" />
        <circle cx="18" cy="22" r="1" fill="#FEF08A" />
      </svg>
    );
  }
  if (itemId === 'blueberry') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <circle cx="18" cy="19" r="10" fill="#3B82F6" stroke={OUTLINE} strokeWidth="1.8" />
        <circle cx="15" cy="16" r="2.2" fill="#93C5FD" opacity="0.65" />
        <path d="M14 10L18 12L22 10L20 7.5H16L14 10Z" fill="#1D4ED8" stroke={OUTLINE} strokeWidth="1.3" />
      </svg>
    );
  }
  if (itemId === 'pineapple') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M13 11L15 5L18 9L21 5L23 11Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.4" />
        <rect x="11" y="11" width="14" height="19" rx="6" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.8" />
        <path d="M13 17L23 23M23 17L13 23" stroke="#B45309" strokeWidth="1.3" />
      </svg>
    );
  }
  if (itemId === 'sunflower_seed') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path
          d="M18 6C22 10 24 17 23 24C22.2 28 20.2 30 18 30C15.8 30 13.8 28 13 24C12 17 14 10 18 6Z"
          fill="#292524"
          stroke={OUTLINE}
          strokeWidth="1.8"
        />
        <path d="M18 9V28" stroke="#E7E5E4" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M15 14C14.5 18 14.5 22 15.5 26" stroke="#A8A29E" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (itemId === 'stinger') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path
          d="M27 7L17 24L11 29L13 19L27 7Z"
          fill="#FB7185"
          stroke={OUTLINE}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M14 21L19 25" stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (itemId === 'field_dice' || itemId === 'smooth_dice' || itemId === 'loaded_dice') {
    const diceCol = UNIFIED_ITEM_DEFS[itemId]?.color ?? '#F8FAFC';
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="7" y="7" width="22" height="22" rx="5" fill={diceCol} stroke={OUTLINE} strokeWidth="2" />
        <circle cx="13" cy="13" r="2" fill={itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
        <circle cx="23" cy="13" r="2" fill={itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
        <circle cx="18" cy="18" r="2.2" fill={itemId === 'smooth_dice' ? '#10B981' : itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
        <circle cx="13" cy="23" r="2" fill={itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
        <circle cx="23" cy="23" r="2" fill={itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
      </svg>
    );
  }
  if (itemId === 'micro_converter') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="9" y="8" width="18" height="20" rx="5" fill="#38BDF8" stroke={OUTLINE} strokeWidth="2" />
        <path d="M18 11V25M13 16L18 11L23 16" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (itemId === 'magic_bean') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M18 7C25 8 28 15 26 22C24 28 17 30 12 27C8 24 9 14 18 7Z" fill="#4ADE80" stroke={OUTLINE} strokeWidth="2" />
        <circle cx="15" cy="16" r="2" fill="#FEF08A" />
        <circle cx="21" cy="22" r="2" fill="#F472B6" />
      </svg>
    );
  }
  if (itemId === 'gumdrops' || itemId === 'glue') {
    const col = UNIFIED_ITEM_DEFS[itemId]?.color ?? '#F472B6';
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M10 26C10 15 13 9 18 9C23 9 26 15 26 26H10Z" fill={col} stroke={OUTLINE} strokeWidth="2" />
        <circle cx="15" cy="17" r="2" fill="#FFFFFF" opacity="0.7" />
      </svg>
    );
  }
  if (
    itemId === 'red_drive' ||
    itemId === 'blue_drive' ||
    itemId === 'white_drive' ||
    itemId === 'glitched_drive'
  ) {
    const col = UNIFIED_ITEM_DEFS[itemId]?.color ?? '#38BDF8';
    const isGlitch = itemId === 'glitched_drive';
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="11" y="6" width="14" height="6" rx="1.5" fill="#CBD5E1" stroke={OUTLINE} strokeWidth="1.6" />
        <rect x="8" y="11" width="20" height="19" rx="4" fill={col} stroke={OUTLINE} strokeWidth="2" />
        <rect x="12" y="15" width="12" height="7" rx="1.5" fill="#0F172A" />
        <line x1="14" y1="18.5" x2="22" y2="18.5" stroke={isGlitch ? '#22D3EE' : '#FEF08A'} strokeWidth="2" strokeLinecap="round" />
        {isGlitch && <circle cx="23" cy="25" r="2" fill="#22D3EE" />}
      </svg>
    );
  }
  if (itemId === 'robo_pass') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="5" y="9" width="26" height="18" rx="4" fill="#1E293B" stroke={OUTLINE} strokeWidth="2" />
        <rect x="8" y="13" width="8" height="10" rx="2" fill="#22D3EE" />
        <line x1="19" y1="15" x2="28" y2="15" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
        <line x1="19" y1="20" x2="26" y2="20" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (itemId === 'ant_pass') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="5" y="9" width="26" height="18" rx="4" fill="#991B1B" stroke={OUTLINE} strokeWidth="2" />
        <circle cx="12" cy="18" r="3" fill="#FCA5A5" />
        <circle cx="17" cy="18" r="2.6" fill="#FCA5A5" />
        <circle cx="22" cy="18" r="3.4" fill="#FCA5A5" />
        <line x1="11" y1="14" x2="9" y2="11.5" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="13" y1="14" x2="15" y2="11.5" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  // Potions & vials (oil, enzymes, extracts, super_smoothie, cloud_vial, tropical_drink, glitter)
  const itemColor = UNIFIED_ITEM_DEFS[itemId]?.color ?? '#FACC15';
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect x="14" y="6" width="8" height="4" rx="1.5" fill="#B45309" stroke={OUTLINE} strokeWidth="1.5" />
      <path d="M14 10H22L27 22C28 26 25.5 29 22 29H14C10.5 29 8 26 9 22L14 10Z" fill={itemColor} stroke={OUTLINE} strokeWidth="2" />
      <path d="M12.5 21H23.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
};

export const MaskSvgIcon: React.FC<{
  maskId: MaskId;
  className?: string;
}> = ({ maskId, className = 'w-10 h-10' }) => {
  const m = MASK_BY_ID[maskId];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {maskId === 'demon_mask' && (
        <>
          <path d="M11 10L6 3L15 8Z" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M29 10L34 3L25 8Z" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
        </>
      )}
      <path
        d="M8 14C8 9.5 13 6 20 6C27 6 32 9.5 32 14V25C32 30.5 26.5 35 20 35C13.5 35 8 30.5 8 25V14Z"
        fill={m.color}
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <rect x="11" y="15" width="7" height="5" rx="2" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
      <rect x="22" y="15" width="7" height="5" rx="2" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
      {maskId === 'diamond_mask' ? (
        <polygon points="20,4 24,9 20,13 16,9" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.3" />
      ) : (
        <circle cx="20" cy="9" r="3" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
      )}
      <path d="M16 26C18 28 22 28 24 26" stroke={m.accentColor} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const BootsSvgIcon: React.FC<{
  bootsId: BootsId;
  className?: string;
}> = ({ bootsId, className = 'w-10 h-10' }) => {
  const b = BOOTS_BY_ID[bootsId];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path
        d="M11 8H22V23L31 25C32.5 25.5 33.5 27 33.5 29V32H9V10C9 8.9 9.9 8 11 8Z"
        fill={b.color}
        stroke={OUTLINE}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="9" y="8" width="13" height="4.5" rx="1.5" fill={b.accentColor} stroke={OUTLINE} strokeWidth="1.5" />
      <rect x="9" y="29.5" width="24.5" height="3.5" rx="1.5" fill={b.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
    </svg>
  );
};

export const BeltSvgIcon: React.FC<{
  beltId: BeltId;
  className?: string;
}> = ({ beltId, className = 'w-10 h-10' }) => {
  const belt = BELT_BY_ID[beltId];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="4" y="15" width="32" height="10" rx="3" fill={belt.color} stroke={OUTLINE} strokeWidth="2" />
      <rect x="14" y="12.5" width="12" height="15" rx="3" fill={belt.accentColor} stroke={OUTLINE} strokeWidth="2" />
      <rect x="17.5" y="16" width="5" height="8" rx="1.2" fill={belt.color} stroke={OUTLINE} strokeWidth="1.2" />
    </svg>
  );
};

export const GuardSvgIcon: React.FC<{
  guardId: GuardId;
  className?: string;
}> = ({ guardId, className = 'w-10 h-10' }) => {
  const g = GUARD_BY_ID[guardId];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path
        d="M6 15C6 10 11 7 18 8V29C11 29 6 24 6 15Z"
        fill={g.color}
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <path
        d="M34 15C34 10 29 7 22 8V29C29 29 34 24 34 15Z"
        fill={g.color}
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <rect x="9" y="12" width="6" height="9" rx="2" fill={g.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
      <rect x="25" y="12" width="6" height="9" rx="2" fill={g.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
    </svg>
  );
};

export const ScienceBearAvatarIcon: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <div
    className={`rounded-2xl overflow-hidden border-[2.5px] border-[#0EA5E9] bg-gradient-to-b from-[#F0F9FF] to-[#E0F2FE] flex items-center justify-center shrink-0 shadow-sm ${className}`}
  >
    <svg viewBox="0 0 40 40" className="w-[90%] h-[90%]" aria-hidden="true">
      <circle cx="11" cy="12" r="5" fill="#B45309" stroke={OUTLINE} strokeWidth="1.8" />
      <circle cx="29" cy="12" r="5" fill="#B45309" stroke={OUTLINE} strokeWidth="1.8" />
      <rect x="8" y="11" width="24" height="22" rx="9" fill="#D97706" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="14.5" cy="19.5" r="4" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.5" />
      <circle cx="25.5" cy="19.5" r="4" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.5" />
      <line x1="18.5" y1="19.5" x2="21.5" y2="19.5" stroke={OUTLINE} strokeWidth="1.6" />
      <circle cx="14.5" cy="19.5" r="1.4" fill="#111827" />
      <circle cx="25.5" cy="19.5" r="1.4" fill="#111827" />
      <ellipse cx="20" cy="26.5" rx="6" ry="4.2" fill="#FDE68A" stroke={OUTLINE} strokeWidth="1.3" />
      <ellipse cx="20" cy="25" rx="2.1" ry="1.4" fill="#111827" />
      <path d="M12 33H28" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  </div>
);

export const CogIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5L13.8 4.8L16.7 4.2L17.4 7.1L20.2 8.2L19.4 11L21.5 13.1L19.5 15.2L20.2 18L17.4 19.1L16.7 21.8L13.8 21.1L12 23.2L10.2 21.1L7.3 21.8L6.6 19.1L3.8 18L4.5 15.2L2.5 13.1L4.6 11L3.8 8.2L6.6 7.1L7.3 4.2L10.2 4.8L12 2.5Z"
      fill="#38BDF8"
      stroke={OUTLINE}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="13" r="4" fill="#0F172A" stroke="#E0F2FE" strokeWidth="1.5" />
  </svg>
);

export const RoboBearAvatarIcon: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <div
    className={`rounded-2xl overflow-hidden border-[2.5px] border-[#06B6D4] bg-gradient-to-b from-[#0F172A] to-[#1E293B] flex items-center justify-center shrink-0 shadow-sm ${className}`}
  >
    <svg viewBox="0 0 40 40" className="w-[90%] h-[90%]" aria-hidden="true">
      <line x1="20" y1="9" x2="20" y2="3.5" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" />
      <circle cx="20" cy="3" r="2" fill="#FACC15" />
      <circle cx="10.5" cy="12" r="4.5" fill="#475569" stroke="#22D3EE" strokeWidth="1.5" />
      <circle cx="29.5" cy="12" r="4.5" fill="#475569" stroke="#22D3EE" strokeWidth="1.5" />
      <rect x="8" y="10" width="24" height="23" rx="6" fill="#64748B" stroke="#0F172A" strokeWidth="2" />
      <rect x="11" y="15" width="18" height="7" rx="2.5" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.2" />
      <circle cx="15.5" cy="18.5" r="2" fill="#22D3EE" />
      <circle cx="24.5" cy="18.5" r="2" fill="#22D3EE" />
      <rect x="14" y="25" width="12" height="5" rx="2" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.2" />
      <line x1="16" y1="27.5" x2="24" y2="27.5" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  </div>
);

export const StickerSvgIcon: React.FC<{
  stickerId: StickerId;
  className?: string;
}> = ({ stickerId, className = 'w-10 h-10' }) => {
  const def = STICKER_BY_ID[stickerId];
  const col = def?.color ?? '#FACC15';
  const acc = def?.accentColor ?? '#FEF08A';

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="3" y="3" width="34" height="34" rx="9" fill="#FFFFFF" stroke={col} strokeWidth="2.4" />
      {stickerId === 'simple_sun' && (
        <>
          <circle cx="20" cy="20" r="7.5" fill={col} stroke={OUTLINE} strokeWidth="1.6" />
          <path d="M20 7V10M20 30V33M7 20H10M30 20H33M11 11L13 13M27 27L29 29M29 11L27 13M13 27L11 29" stroke={col} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {stickerId === 'golden_flower' && (
        <>
          <circle cx="20" cy="12" r="4" fill={acc} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="27.5" cy="18" r="4" fill={acc} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="24.5" cy="27" r="4" fill={acc} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="15.5" cy="27" r="4" fill={acc} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="12.5" cy="18" r="4" fill={acc} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="20" cy="20" r="4.5" fill={col} stroke={OUTLINE} strokeWidth="1.5" />
        </>
      )}
      {stickerId === 'honey_drop' && (
        <path
          d="M20 8C24 15 28 19.5 28 24.5C28 29 24.5 32 20 32C15.5 32 12 29 12 24.5C12 19.5 16 15 20 8Z"
          fill={col}
          stroke={OUTLINE}
          strokeWidth="1.8"
        />
      )}
      {stickerId === 'blue_hive' && (
        <>
          <polygon points="20,9 29,14 29,26 20,31 11,26 11,14" fill={col} stroke={OUTLINE} strokeWidth="1.8" />
          <polygon points="20,14 24.5,16.8 24.5,23.2 20,26 15.5,23.2 15.5,16.8" fill={acc} />
        </>
      )}
      {stickerId === 'crimson_flame' && (
        <path
          d="M20 8C24 13 28 17 27.5 23.5C27 28.5 23.8 32 20 32C16.2 32 12.5 28.5 12.5 23.5C12.5 19.5 15 16.5 16.5 14C17.5 16 19 16.5 20 8Z"
          fill={col}
          stroke={OUTLINE}
          strokeWidth="1.8"
        />
      )}
      {stickerId === 'cobalt_star' && (
        <path
          d="M20 7L23.5 15L32 16L25.5 22L27.2 31L20 26.8L12.8 31L14.5 22L8 16L16.5 15Z"
          fill={col}
          stroke={OUTLINE}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      )}
      {stickerId === 'rubber_duck' && (
        <>
          <ellipse cx="20" cy="25" rx="9" ry="6" fill={col} stroke={OUTLINE} strokeWidth="1.7" />
          <circle cx="17" cy="15" r="5" fill={col} stroke={OUTLINE} strokeWidth="1.7" />
          <polygon points="10,15 13,13.5 13,17.5" fill={acc} stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="16" cy="14" r="1.2" fill="#0F172A" />
        </>
      )}
      {stickerId === 'traffic_light' && (
        <>
          <rect x="14" y="7" width="12" height="26" rx="3" fill="#1E293B" stroke={OUTLINE} strokeWidth="1.7" />
          <circle cx="20" cy="12.5" r="2.7" fill="#EF4444" />
          <circle cx="20" cy="20" r="2.7" fill="#FACC15" />
          <circle cx="20" cy="27.5" r="2.7" fill="#22C55E" />
        </>
      )}
      {stickerId === 'tiny_house' && (
        <>
          <polygon points="20,8 31,18 9,18" fill={col} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="12" y="18" width="16" height="13" rx="1.5" fill={acc} stroke={OUTLINE} strokeWidth="1.8" />
          <rect x="17.5" y="23" width="5" height="8" rx="1" fill="#92400E" />
        </>
      )}
      {stickerId === 'cog_gear' && (
        <>
          <circle cx="20" cy="20" r="10" fill={col} stroke={OUTLINE} strokeWidth="2" />
          <circle cx="20" cy="20" r="4.5" fill={acc} stroke={OUTLINE} strokeWidth="1.6" />
        </>
      )}
      {stickerId === 'robot_bee' && (
        <>
          <rect x="10" y="13" width="20" height="15" rx="4" fill={col} stroke={OUTLINE} strokeWidth="1.8" />
          <rect x="18" y="16.5" width="9" height="4.5" rx="1" fill="#0F172A" />
          <circle cx="21" cy="18.8" r="1.3" fill="#22D3EE" />
          <circle cx="25" cy="18.8" r="1.3" fill="#E879F9" />
        </>
      )}
      {stickerId === 'rainbow_cloud' && (
        <>
          <path d="M12 27C9 27 7 24.5 7 21.5C7 18.8 9 16.5 11.8 16.2C13 12.5 16.5 10 20.5 10C25 10 28.8 13.2 29.4 17.5C31.5 18 33 20 33 22.3C33 25 30.8 27 28 27H12Z" fill={acc} stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M13 24H27" stroke={col} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {stickerId === 'glitch_cube' && (
        <>
          <rect x="10" y="10" width="20" height="20" rx="3" fill="#0F172A" stroke={col} strokeWidth="2" />
          <rect x="13" y="13" width="6" height="6" fill={acc} />
          <rect x="21" y="21" width="6" height="6" fill={col} />
          <rect x="21" y="13" width="5" height="3" fill="#FACC15" />
        </>
      )}
      {stickerId === 'diamond_crown' && (
        <path
          d="M9 28L11 14L16.5 20L20 11L23.5 20L29 14L31 28H9Z"
          fill={col}
          stroke={OUTLINE}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {stickerId === 'mythic_egg_sticker' && (
        <>
          <path
            d="M20 8C14.5 8 11 16 11 23C11 28.5 14.8 32 20 32C25.2 32 29 28.5 29 23C29 16 25.5 8 20 8Z"
            fill={col}
            stroke={OUTLINE}
            strokeWidth="1.8"
          />
          <circle cx="17" cy="21" r="2.2" fill={acc} />
          <circle cx="23" cy="24" r="2.5" fill={acc} />
        </>
      )}
    </svg>
  );
};
