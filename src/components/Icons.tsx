import React from 'react';
import type {
  BackpackId,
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

const OUTLINE = '#23170F';

export const HoneyJarIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="6"
      y="2.8"
      width="12"
      height="3.8"
      rx="1.4"
      fill="#B45309"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path d="M8 4.2H16" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
    <path
      d="M5.2 8.6C5.2 7.3 6.2 6.4 7.5 6.4H16.5C17.8 6.4 18.8 7.3 18.8 8.6V18.3C18.8 20.1 17.3 21.6 15.5 21.6H8.5C6.7 21.6 5.2 20.1 5.2 18.3V8.6Z"
      fill="#F59E0B"
      stroke={OUTLINE}
      strokeWidth="1.7"
    />
    <path
      d="M6.8 11.4C8.4 10.2 9.8 12.2 12 11.3C14.1 10.4 15.6 12.2 17.2 11.1V18.3C17.2 19.2 16.4 20 15.5 20H8.5C7.6 20 6.8 19.2 6.8 18.3V11.4Z"
      fill="#FDE047"
    />
    <path d="M8.5 8.8H15.5" stroke="#FEF9C3" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M8.2 13.5V17.4" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
    {/* Honey drip */}
    <path d="M14.2 6.4V9.3A1.2 1.2 0 1 1 11.8 9.3V6.4" fill="#FBBF24" stroke={OUTLINE} strokeWidth="1" />
  </svg>
);

export const PollenFlowerIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="6.2" r="3.1" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="17.5" cy="10.1" r="3.1" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="15.4" cy="16.4" r="3.1" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="8.6" cy="16.4" r="3.1" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="6.5" cy="10.1" r="3.1" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="12" cy="12" r="3.9" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="10.8" cy="10.9" r="1.2" fill="#FEF9C3" />
  </svg>
);

export const EggSvgIcon: React.FC<{
  eggId: EggId;
  className?: string;
}> = ({ eggId, className = 'w-12 h-12' }) => {
  const egg = EGG_BY_ID[eggId];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <ellipse cx="20" cy="36" rx="9" ry="2.2" fill="rgba(35,23,15,0.22)" />
      <path
        d="M20 4C13.3 4 8.2 14.5 8.2 23.6C8.2 31.1 13.3 36 20 36C26.7 36 31.8 31.1 31.8 23.6C31.8 14.5 26.7 4 20 4Z"
        fill={egg.shellColor}
        stroke={OUTLINE}
        strokeWidth="2.2"
      />
      {/* Shadow crescent */}
      <path
        d="M23.5 6.8C27.2 10.8 29.5 17.5 29.5 23.5C29.5 29.5 25.8 33.8 20.5 34.4C26.2 33.5 28.4 28.5 28.2 22.8C28 16.5 26.2 10.6 23.5 6.8Z"
        fill="rgba(0,0,0,0.14)"
      />
      <circle cx="15.2" cy="18.2" r="2.7" fill={egg.spotColor} stroke={OUTLINE} strokeWidth="0.9" />
      <circle cx="24.2" cy="24.2" r="3.4" fill={egg.spotColor} stroke={OUTLINE} strokeWidth="0.9" />
      <circle cx="17.2" cy="29" r="2.1" fill={egg.spotColor} stroke={OUTLINE} strokeWidth="0.8" />
      {(eggId === 'diamond_egg' || eggId === 'mythic_egg') && (
        <path
          d="M20 7.8L26.5 19.2L20 30.2L13.5 19.2Z"
          fill="#FFFFFF"
          opacity="0.34"
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
      )}
      {eggId === 'gold_egg' && (
        <path d="M18 14L20 11L22 14L20 17Z" fill="#FEF9C3" opacity="0.85" />
      )}
      <path
        d="M13.5 13.4C14.5 9.8 16.6 7.7 18.8 7"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.9"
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
      <>
        <path
          d="M18 3L22.3 12L32.2 13.3L24.9 20.2L26.8 30.2L18 25.3L9.2 30.2L11.1 20.2L3.8 13.3L13.7 12Z"
          fill="#FACC15"
          stroke={OUTLINE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M18 6.8L20.8 13L27.5 14L22.5 18.7L23.7 25.4L18 22.1L12.3 25.4L13.5 18.7L8.5 14L15.2 13Z"
          fill="#FEF08A"
        />
        <circle cx="15" cy="14.5" r="1.4" fill="#FFFFFF" />
      </>
    ) : (
      <>
        <circle cx="18" cy="18.5" r="11.2" fill="#D97706" stroke={OUTLINE} strokeWidth="2.1" />
        <circle cx="18" cy="17.8" r="7.8" fill="#FDE68A" stroke="#B45309" strokeWidth="1" />
        <path d="M12.5 13.2A7 7 0 0 1 18.5 11" stroke="#FFFBEB" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="14.8" cy="16.2" r="1.6" fill="#78350F" />
        <circle cx="21.2" cy="16.8" r="1.5" fill="#78350F" />
        <circle cx="17.8" cy="21" r="1.7" fill="#78350F" />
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
  const strokeCol = gifted ? '#B45309' : OUTLINE;

  return (
    <div
      className={`relative rounded-xl overflow-hidden border-[1.5px] shadow-xs flex items-center justify-center ${
        gifted
          ? 'bg-gradient-to-br from-[#FEF9C3] via-[#FFFBEB] to-[#FDE68A] ring-1 ring-amber-400/80'
          : 'bg-gradient-to-b from-[#FFFDF9] to-[#FEF7E5]'
      } ${className}`}
      style={{ borderColor: gifted ? '#D97706' : `${sp.accentColor}88` }}
      title={gifted ? `Одарённая ${sp.name}` : sp.name}
    >
      <svg viewBox="0 0 42 42" className="w-[92%] h-[92%]" aria-hidden="true">
        {/* Soft drop shadow */}
        <ellipse cx="21" cy="36.2" rx="11.5" ry="2.5" fill="rgba(35,23,15,0.16)" />

        {/* Back secondary wing */}
        <ellipse
          cx="12.5"
          cy="12"
          rx="6.2"
          ry="3.8"
          transform="rotate(-24 12.5 12)"
          fill={sp.wingTint}
          stroke={OUTLINE}
          strokeWidth="1.5"
          opacity="0.9"
        />
        {/* Front primary wing */}
        <ellipse
          cx="23.5"
          cy="10.5"
          rx="7"
          ry="4.3"
          transform="rotate(14 23.5 10.5)"
          fill={sp.wingTint}
          stroke={OUTLINE}
          strokeWidth="1.6"
        />
        <path d="M19 10.5L26 9.8" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />

        {/* Stinger */}
        <polygon points="8,24 3.8,22.5 8,20.5" fill="#1C1917" stroke={OUTLINE} strokeWidth="1.2" strokeLinejoin="round" />

        {/* Crimson / Cobalt cape */}
        {(speciesId === 'crimson' || speciesId === 'cobalt') && (
          <path
            d="M8 16L4 31L16 32Z"
            fill={speciesId === 'crimson' ? '#991B1B' : '#1E40AF'}
            stroke={OUTLINE}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}

        {/* Spicy flame plumes */}
        {speciesId === 'spicy' && (
          <>
            <path d="M10 14L7 7L14 12Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.1" />
            <path d="M16 13L15 5L21 12Z" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.1" />
          </>
        )}

        {/* Cube-Bee 2.5D Body */}
        <rect
          x="7.8"
          y="13"
          width="26.5"
          height="20"
          rx="5.2"
          fill={sp.bodyColor}
          stroke={strokeCol}
          strokeWidth="2.1"
        />

        {/* Stripes on left/mid */}
        <path d="M8.5 18.5H15.2V28.5H8.5Z" fill={sp.stripeColor} />
        <rect x="16.8" y="13.8" width="4.4" height="18.4" rx="1" fill={sp.stripeColor} opacity="0.92" />

        {/* Top specular bevel */}
        <path d="M11 15.2H31" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />

        {/* Fuzzy white/violet fluff collar */}
        {speciesId === 'fuzzy' && (
          <g fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1">
            <circle cx="11" cy="14" r="3" />
            <circle cx="16" cy="12.5" r="3.2" />
            <circle cx="22" cy="13" r="3" />
          </g>
        )}

        {/* Gummy translucency sheen */}
        {speciesId === 'gummy' && (
          <rect x="9" y="14" width="24" height="18" rx="4.5" fill="rgba(255,255,255,0.18)" />
        )}

        {/* Photon glowing halo */}
        {speciesId === 'photon' && (
          <ellipse cx="21" cy="7.5" rx="7.5" ry="2.2" fill="none" stroke="#FDE047" strokeWidth="2.2" />
        )}

        {/* Windy cloud tuft */}
        {speciesId === 'windy' && (
          <g fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.1">
            <circle cx="17" cy="11.5" r="3.2" />
            <circle cx="21.5" cy="10.2" r="3.8" />
            <circle cx="26" cy="11.5" r="3" />
          </g>
        )}

        {/* Tabby cat ears + forehead M */}
        {speciesId === 'tabby' && (
          <>
            <polygon points="19,13 21.5,6.8 24.5,13" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="27,13 29.8,6.8 32,13" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M23.5 16.5L25.2 14.5L26.5 16.5L27.8 14.5L29.5 16.5" fill="none" stroke="#7C2D12" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {/* Gummy bear ears */}
        {speciesId === 'gummy' && (
          <>
            <circle cx="20.5" cy="11.8" r="3.2" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.4" />
            <circle cx="30" cy="11.8" r="3.2" fill="#2DD4BF" stroke={OUTLINE} strokeWidth="1.4" />
          </>
        )}

        {/* Bumble / Rascal / Brave / Bomber / Festive / Royal Hats */}
        {speciesId === 'bomber' && (
          <>
            <path d="M18 13C18.5 8.5 27.5 8.5 28 13Z" fill="#334155" stroke={OUTLINE} strokeWidth="1.4" />
            <path d="M23 9.2Q25 6 27.5 7.2" fill="none" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="28" cy="7.2" r="1.9" fill="#FACC15" />
          </>
        )}
        {speciesId === 'brave' && (
          <path d="M19 15.2H34" stroke="#EF4444" strokeWidth="2.8" strokeLinecap="round" />
        )}
        {speciesId === 'festive' && (
          <>
            <polygon points="18,13 24.5,4.8 30.5,13" fill="#DC2626" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
            <rect x="17.2" y="11.5" width="14" height="3" rx="1.4" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.1" />
            <circle cx="24.5" cy="4.8" r="2.2" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.1" />
          </>
        )}
        {(speciesId === 'royal' || sp.rarity === 'mythic') && (
          <path
            d="M19 13L20.8 7.5L24.2 11L27.5 7.5L29.5 13Z"
            fill={sp.rarity === 'mythic' ? '#E879F9' : '#FDE047'}
            stroke={OUTLINE}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}
        {speciesId === 'music' && (
          <g>
            <path d="M28 5V11M28 5L33 6.5V12" stroke="#22D3EE" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="26.5" cy="11.2" r="1.7" fill="#22D3EE" />
            <circle cx="31.5" cy="12.2" r="1.7" fill="#22D3EE" />
          </g>
        )}
        {speciesId === 'shocked' && (
          <>
            <polygon points="22,13 24.5,7.2 27.5,13" fill="#E2E8F0" stroke={OUTLINE} strokeWidth="1.3" />
            <path
              d="M17.5 6.8L15 12.2H18.8L16.8 16.5"
              stroke="#38BDF8"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
        {speciesId === 'vicious' && (
          <>
            <polygon points="19,13 21.5,8.2 24,13" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.2" />
            <polygon points="25,13 27.5,7.5 30,13" fill="#F43F5E" stroke={OUTLINE} strokeWidth="1.2" />
          </>
        )}

        {/* Eyes & Mouth per species */}
        {speciesId === 'cool' ? (
          <>
            <rect x="22" y="18" width="11.5" height="5.2" rx="1.2" fill="#0F172A" stroke={OUTLINE} strokeWidth="1.1" />
            <rect x="23.2" y="19.2" width="3.8" height="2.4" fill="#38BDF8" />
            <rect x="28.2" y="19.2" width="3.8" height="2.4" fill="#38BDF8" />
            <path d="M25.5 27Q28 28.4 30.8 26.8" fill="none" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
          </>
        ) : speciesId === 'digital' ? (
          <>
            <rect x="21.5" y="17.2" width="11.8" height="6.6" rx="1.6" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.3" />
            <rect x="23.8" y="19.3" width="2.8" height="2.4" fill="#22D3EE" />
            <rect x="28.2" y="19.3" width="2.8" height="2.4" fill="#E879F9" />
            <line x1="15" y1="13" x2="12.5" y2="6.8" stroke="#22D3EE" strokeWidth="1.7" strokeLinecap="round" />
            <circle cx="12.5" cy="6.4" r="1.9" fill="#E879F9" />
          </>
        ) : speciesId === 'crimson' || speciesId === 'cobalt' ? (
          <>
            <polygon
              points="22,18 33.5,19.5 32.5,23.5 22.5,22"
              fill={speciesId === 'crimson' ? '#FDE047' : '#38BDF8'}
              stroke={OUTLINE}
              strokeWidth="1.3"
            />
            <path d="M25 26.8H30.5" stroke={OUTLINE} strokeWidth="1.7" strokeLinecap="round" />
          </>
        ) : speciesId === 'honey' ? (
          <>
            {/* Classic goofy BSS Honey Bee face */}
            <ellipse cx="24.8" cy="20.2" rx="2.7" ry="2.7" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="25.2" cy="20.4" r="1.3" fill="#1C1917" />
            <ellipse cx="30.6" cy="20.2" rx="2.4" ry="2.4" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="30.9" cy="20.4" r="1.2" fill="#1C1917" />
            <path d="M24 25.4Q28 29.5 31.8 25.4Z" fill="#78350F" stroke={OUTLINE} strokeWidth="1.2" />
            <path d="M25.5 27.2Q28 28.5 30 27.2" fill="#FDE047" />
          </>
        ) : speciesId === 'tabby' ? (
          <>
            <ellipse cx="24.5" cy="20.5" rx="2.1" ry="2.6" fill="#1C1917" />
            <circle cx="25" cy="19.6" r="0.8" fill="#FFFFFF" />
            <ellipse cx="30.3" cy="20.5" rx="1.9" ry="2.5" fill="#1C1917" />
            <circle cx="30.7" cy="19.6" r="0.7" fill="#FFFFFF" />
            {/* Whiskers & :3 mouth */}
            <path d="M25.2 26Q26.6 27.6 28 26Q29.4 27.6 30.8 26" fill="none" stroke={OUTLINE} strokeWidth="1.4" strokeLinecap="round" />
          </>
        ) : speciesId === 'vicious' ? (
          <>
            <polygon points="22.5,18.2 27,20.2 23.2,22" fill="#22D3EE" />
            <polygon points="32.5,18.2 28.5,20.2 31.8,22" fill="#22D3EE" />
            <path d="M24.2 26.8L26.2 25.3L28.2 26.8L30.2 25.3" fill="none" stroke="#F43F5E" strokeWidth="1.5" strokeLinecap="round" />
          </>
        ) : speciesId === 'looker' ? (
          <>
            <circle cx="24.5" cy="20.4" r="3" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="25" cy="20.4" r="1.3" fill="#0F172A" />
            <circle cx="30.5" cy="20.4" r="2.7" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="30.9" cy="20.4" r="1.2" fill="#0F172A" />
            <path d="M25.8 26.5H29.8" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
          </>
        ) : speciesId === 'tadpole' ? (
          <>
            <circle cx="24.5" cy="17.8" r="2.8" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.3" />
            <circle cx="24.9" cy="17.8" r="1.3" fill="#0F172A" />
            <circle cx="30.3" cy="17.8" r="2.8" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.3" />
            <circle cx="30.7" cy="17.8" r="1.3" fill="#0F172A" />
            <path d="M24.2 25.5Q27.5 28 31 25.5" fill="none" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
          </>
        ) : speciesId === 'bubble' ? (
          <>
            <circle cx="24.8" cy="20.5" r="2.2" fill="#0F172A" />
            <circle cx="25.3" cy="19.8" r="0.8" fill="#FFFFFF" />
            <circle cx="30.2" cy="20.6" r="2" fill="#0F172A" />
            <circle cx="30.6" cy="19.9" r="0.7" fill="#FFFFFF" />
            <circle cx="28" cy="26" r="1.8" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.1" />
            <circle cx="34.5" cy="13" r="2.2" fill="#BAE6FD" fillOpacity="0.6" stroke="#38BDF8" strokeWidth="1" />
          </>
        ) : speciesId === 'shocked' ? (
          <>
            <circle cx="24.8" cy="20.5" r="2.4" fill="#0F172A" />
            <circle cx="25.4" cy="19.8" r="0.8" fill="#FFFFFF" />
            <circle cx="30.4" cy="20.5" r="2.1" fill="#0F172A" />
            <circle cx="30.9" cy="19.8" r="0.7" fill="#FFFFFF" />
            <ellipse cx="27.8" cy="26.5" rx="2" ry="2.5" fill="#0F172A" />
          </>
        ) : (
          <>
            <circle cx="25" cy="20.5" r="2.3" fill="#1C1917" />
            <circle cx="25.6" cy="19.8" r="0.8" fill="#FFFFFF" />
            <circle cx="30.2" cy="20.6" r="2" fill="#1C1917" />
            <circle cx="30.7" cy="19.9" r="0.7" fill="#FFFFFF" />
            {speciesId === 'stubborn' || speciesId === 'brave' ? (
              <>
                <line x1="22.8" y1="17.2" x2="26.4" y2="18.4" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
                <line x1="32" y1="17.4" x2="28.8" y2="18.5" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
                <path d="M25.2 26.8Q27.8 25.4 30.2 26.8" fill="none" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
              </>
            ) : (
              <path
                d="M25.2 26C26.8 27.4 29 27.4 30.2 26"
                stroke={OUTLINE}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            )}
          </>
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

  if (backpackId === 'jar') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="12" y="6" width="16" height="5" rx="2" fill="#B45309" stroke={OUTLINE} strokeWidth="1.9" />
        <rect x="9" y="10.5" width="22" height="24" rx="6" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <rect x="11.5" y="19" width="17" height="12.5" rx="3.5" fill={bp.accentColor} opacity="0.88" />
        <path d="M13 14.5V29" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  if (backpackId === 'canister' || backpackId === 'compressor') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="11" y="5" width="7" height="4.5" rx="1.5" fill="#94A3B8" stroke={OUTLINE} strokeWidth="1.6" />
        <rect x="22" y="5" width="7" height="4.5" rx="1.5" fill="#94A3B8" stroke={OUTLINE} strokeWidth="1.6" />
        <rect x="7.5" y="9" width="25" height="25" rx="5.5" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <rect x="10.5" y="14" width="19" height="14" rx="3" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.5" />
        <line x1="20" y1="9" x2="20" y2="34" stroke={OUTLINE} strokeWidth="1.6" />
        <circle cx="20" cy="21" r="3.2" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1" />
      </svg>
    );
  }
  if (backpackId === 'mega_jug' || backpackId === 'elite_barrel') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="13" y="4.5" width="14" height="4.5" rx="1.8" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.8" />
        <path d="M9 12C9 9.5 11.5 8 20 8C28.5 8 31 9.5 31 12L32.5 23C32.5 30.5 28 35 20 35C12 35 7.5 30.5 7.5 23Z" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <rect x="8.5" y="17.5" width="23" height="4" rx="1.2" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
        <rect x="9.5" y="25" width="21" height="3.5" rx="1.2" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
      </svg>
    );
  }
  if (backpackId === 'port_o_hive' || backpackId === 'porcelain_port_o_hive') {
    const isPorc = backpackId === 'porcelain_port_o_hive';
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <polygon points="7,12 20,4.5 33,12" fill={isPorc ? '#FACC15' : '#92400E'} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
        <rect x="8.5" y="12" width="23" height="22" rx="3.5" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <polygon points="15,17 18.5,19 18.5,23 15,25 11.5,23 11.5,19" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.2" />
        <polygon points="25,17 28.5,19 28.5,23 25,25 21.5,23 21.5,19" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.2" />
        <polygon points="20,23 23.5,25 23.5,29 20,31 16.5,29 16.5,25" fill={isPorc ? '#38BDF8' : '#F59E0B'} stroke={OUTLINE} strokeWidth="1.2" />
      </svg>
    );
  }
  if (backpackId === 'coconut_canister') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M12 10L6 6L15 8ZM28 10L34 6L25 8ZM20 9V4" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="20" cy="22.5" r="12.5" fill="#78350F" stroke={OUTLINE} strokeWidth="2.1" />
        <ellipse cx="20" cy="21" rx="9" ry="7" fill="#FEF3C7" stroke={OUTLINE} strokeWidth="1.4" />
        <circle cx="17" cy="20" r="1.4" fill="#78350F" />
        <circle cx="23" cy="20" r="1.4" fill="#78350F" />
        <circle cx="20" cy="23.8" r="1.5" fill="#FACC15" />
      </svg>
    );
  }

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
      <path d="M11.5 12H28.5" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />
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
        x1="9.5"
        y1="32.5"
        x2="25"
        y2="17"
        stroke={OUTLINE}
        strokeWidth="6.8"
        strokeLinecap="round"
      />
      <line
        x1="9.5"
        y1="32.5"
        x2="25"
        y2="17"
        stroke={tool.handleColor}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <line
        x1="10.2"
        y1="31.2"
        x2="23"
        y2="18.4"
        stroke="#FFFFFF"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.35"
      />
      {(toolId === 'scoop' || toolId === 'super_scooper') && (
        <>
          <path
            d="M20.5 12C25 7.5 32.5 8.5 33.5 14C34.5 19.5 28 24.5 22.5 20Z"
            fill={tool.color}
            stroke={OUTLINE}
            strokeWidth="2"
          />
          <path d="M24 12.5C27 10.5 30 11.5 31 14" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </>
      )}
      {toolId === 'rake' && (
        <g stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round">
          <line x1="20" y1="11" x2="32" y2="23" stroke={tool.color} strokeWidth="4" />
          <line x1="22" y1="13" x2="27.5" y2="7.5" stroke={tool.color} strokeWidth="2.8" />
          <line x1="26" y1="17" x2="31.5" y2="11.5" stroke={tool.color} strokeWidth="2.8" />
          <line x1="30" y1="21" x2="35.5" y2="15.5" stroke={tool.color} strokeWidth="2.8" />
        </g>
      )}
      {toolId === 'clippers' && (
        <g>
          <path d="M20 18L33.5 8.5L25 21Z" fill={tool.color} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M20 18L31.5 27.5L22 22Z" fill="#E2E8F0" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="22" cy="19" r="2.2" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.2" />
        </g>
      )}
      {toolId === 'magnet' && (
        <path
          d="M20 12A7 7 0 1 1 30 22"
          fill="none"
          stroke={tool.color}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
      )}
      {toolId === 'vacuum' && (
        <path
          d="M18.5 18L31 7.5L35.5 16L23.5 23.5Z"
          fill={tool.color}
          stroke={OUTLINE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {toolId === 'pulsar' && (
        <g>
          <circle cx="27" cy="14" r="8" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <circle cx="27" cy="14" r="4.2" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="27" cy="14" r="1.6" fill="#FDE047" />
        </g>
      )}
      {toolId === 'electro_magnet' && (
        <g>
          <path d="M19 14A7 7 0 1 1 29 24" fill="none" stroke={tool.color} strokeWidth="5.2" strokeLinecap="round" />
          <path d="M25 11L29 8L27 14L31 12" fill="none" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      )}
      {(toolId === 'honey_dipper' || toolId === 'porcelain_dipper') && (
        <g>
          <rect x="21" y="7" width="12.5" height="11.5" rx="5.2" transform="rotate(-35 27 12.5)" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <line x1="22" y1="11" x2="31.5" y2="16" stroke={toolId === 'porcelain_dipper' ? '#CBD5E1' : '#92400E'} strokeWidth="2.1" />
          <line x1="23.5" y1="8.5" x2="32.5" y2="13.5" stroke={toolId === 'porcelain_dipper' ? '#94A3B8' : '#78350F'} strokeWidth="1.6" />
        </g>
      )}
      {toolId === 'bubble_wand' && (
        <g>
          <circle cx="27" cy="13" r="8" fill="#BAE6FD" fillOpacity="0.65" stroke={tool.color} strokeWidth="3.4" />
          <circle cx="24" cy="10" r="2.2" fill="#FFFFFF" />
        </g>
      )}
      {(toolId === 'scythe' || toolId === 'dark_scythe') && (
        <path
          d="M21 17C24 7.5 34.5 5.5 36.5 16.5C31.5 12 27 14 24 20.5Z"
          fill={tool.color}
          stroke={OUTLINE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {toolId === 'petal_wand' && (
        <g>
          <circle cx="27" cy="13" r="7.5" fill={tool.color} stroke={OUTLINE} strokeWidth="1.9" />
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
          <circle cx="27" cy="13" r="8.2" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <circle cx="24.5" cy="10.5" r="2.6" fill="#FDE047" />
          <circle cx="30" cy="15" r="2.1" fill="#A855F7" />
        </g>
      )}
    </svg>
  );
};

export const CircularBuffBadge: React.FC<{
  label: string;
  shortDesc?: string;
  stacks: number;
  sec: number;
  maxSec: number;
  color: string;
  icon: React.ReactNode;
}> = ({ label, shortDesc, stacks, sec, maxSec, color, icon }) => {
  const r = 16;
  const circ = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, sec / Math.max(0.1, maxSec)));
  const offset = circ * (1 - ratio);
  const remSec = Math.max(1, Math.ceil(sec));

  return (
    <div className="relative group pointer-events-auto">
      <div
        tabIndex={0}
        aria-label={`${label} ×${stacks} (${remSec}с)${shortDesc ? ` — ${shortDesc}` : ''}`}
        title={`${label}${stacks > 1 ? ` ×${stacks}` : ''} (${remSec}с)${shortDesc ? ` — ${shortDesc}` : ''}`}
        className="animate-buff-in relative w-10 h-10 rounded-full flex items-center justify-center cursor-help outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shadow-[0_2px_7px_rgba(0,0,0,0.5)]"
      >
        <svg viewBox="0 0 40 40" className="w-10 h-10 -rotate-90" aria-hidden="true">
          <circle
            cx="20"
            cy="20"
            r={r}
            fill="#1D1916"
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
        <div className="absolute inset-0 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          {icon}
        </div>
        {stacks > 1 && (
          <span className="absolute -top-1 -right-1 z-20 px-1 min-w-[17px] h-[16px] flex items-center justify-center rounded-full bg-[#191512] text-[#FDE047] border border-amber-300/70 font-num font-extrabold text-[10px] leading-none shadow-xs">
            ×{stacks}
          </span>
        )}
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 z-20 px-1 rounded-full bg-[#191512]/95 border border-white/25 text-white font-num font-bold text-[9px] leading-tight whitespace-nowrap shadow-xs">
          {remSec}с
        </span>
      </div>

      {/* Hover / Focus Popover Tooltip */}
      <div
        role="tooltip"
        className="pointer-events-none opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-[opacity,transform] duration-120 absolute top-full left-0 mt-1.5 z-40 w-52 p-2.5 rounded-xl bg-[#191512]/96 border border-white/15 shadow-[0_10px_24px_rgba(0,0,0,0.55)] text-left"
        style={{ borderTopColor: color, borderTopWidth: '2.5px' }}
      >
        <div className="flex items-center justify-between gap-2 text-xs font-display font-bold leading-tight">
          <span className="truncate" style={{ color }}>
            {label}
          </span>
          <span className="font-num text-amber-200 shrink-0">
            {stacks > 1 ? `×${stacks} · ` : ''}{remSec}с
          </span>
        </div>
        {shortDesc && (
          <div className="text-[11px] font-medium text-slate-200 leading-snug mt-1">
            {shortDesc}
          </div>
        )}
      </div>
    </div>
  );
};

export const SquareBuffTile: React.FC<{
  label: string;
  shortDesc?: string;
  stacks: number;
  sec: number;
  maxSec: number;
  color: string;
  icon: React.ReactNode;
}> = ({ label, shortDesc, stacks, sec, maxSec, color, icon }) => {
  const ratio = Math.max(0, Math.min(1, sec / Math.max(0.1, maxSec)));
  const fillPct = Math.round(ratio * 100);
  const remSec = Math.max(1, Math.ceil(sec));

  return (
    <div className="relative group pointer-events-auto">
      <div
        tabIndex={0}
        aria-label={`${label} ×${stacks} (${remSec}с)${shortDesc ? ` — ${shortDesc}` : ''}`}
        className="animate-buff-in relative w-11 h-11 rounded-lg overflow-hidden bg-[#1D1916]/92 border-[1.5px] shadow-[0_2px_6px_rgba(0,0,0,0.45)] flex items-center justify-center cursor-help outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        style={{
          borderColor: color,
        }}
      >
        <div
          className="absolute bottom-0 inset-x-0 transition-[height] duration-150 opacity-35"
          style={{ height: `${fillPct}%`, backgroundColor: color }}
        />
        <div className="absolute inset-0 bss-gloss pointer-events-none" />
        <div className="relative z-10 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          {icon}
        </div>
        {stacks > 1 && (
          <span className="absolute top-0 right-0 z-20 px-1 rounded-bl bg-black/85 text-[#FDE047] font-num font-extrabold text-[10px] leading-tight">
            ×{stacks}
          </span>
        )}
        <span className="absolute bottom-0 left-0 z-20 px-1 rounded-tr bg-black/80 text-white font-num font-bold text-[8px] leading-tight">
          {remSec}с
        </span>
      </div>

      {/* Hover / Focus Popover Tooltip (opens downward from top-left buff strip) */}
      <div
        role="tooltip"
        className="pointer-events-none opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-[opacity,transform] duration-120 absolute top-full left-0 mt-1.5 z-40 w-52 p-2.5 rounded-xl bg-[#191512]/96 border border-white/15 shadow-[0_10px_24px_rgba(0,0,0,0.55)] text-left"
        style={{ borderTopColor: color, borderTopWidth: '2.5px' }}
      >
        <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold leading-tight">
          <span className="truncate" style={{ color }}>
            {label}
          </span>
          <span className="font-num text-amber-200 shrink-0">
            {stacks > 1 ? `×${stacks} · ` : ''}{remSec}с
          </span>
        </div>
        {shortDesc && (
          <div className="text-[11px] font-medium text-slate-200 leading-snug mt-1">
            {shortDesc}
          </div>
        )}
      </div>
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

export const PlanterTabSvgIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <path d="M18 17V8" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M18 13C13 13 11 9.5 12.5 7.5C15 7.5 17.5 9.5 18 13Z" fill="#4ADE80" stroke={OUTLINE} strokeWidth="1.4" />
    <path d="M18 11C23 11 25 7.5 23.5 5.5C21 5.5 18.5 7.5 18 11Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.4" />
    <path d="M9 17H27L24.5 29.5H11.5L9 17Z" fill="#D97706" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
    <rect x="7.5" y="15.5" width="21" height="4" rx="1.6" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.6" />
  </svg>
);

export const BlenderTabSvgIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <rect x="11" y="5.5" width="14" height="3.5" rx="1.5" fill="#64748B" stroke={OUTLINE} strokeWidth="1.5" />
    <path d="M10.5 9H25.5L23.5 22.5H12.5L10.5 9Z" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M12.2 15H23.8L22.8 21.8H13.2L12.2 15Z" fill="#38BDF8" />
    <circle cx="16.5" cy="17.8" r="1.4" fill="#FDE047" />
    <circle cx="20.5" cy="19.2" r="1.1" fill="#F472B6" />
    <rect x="10" y="22.5" width="16" height="7.5" rx="2.5" fill="#334155" stroke={OUTLINE} strokeWidth="1.7" />
    <circle cx="18" cy="26.2" r="1.8" fill="#22D3EE" />
  </svg>
);

export const BeequipTabSvgIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <polygon
      points="18,5 28,11 26,24 18,30.5 10,24 8,11"
      fill="#C084FC"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <polygon points="18,9 24.5,13.2 22.8,22.2 18,26.5 13.2,22.2 11.5,13.2" fill="#F3E8FF" opacity="0.65" />
    <circle cx="18" cy="17.5" r="3.5" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.4" />
  </svg>
);

export const BadgeMedalSvgIcon: React.FC<{
  color: string;
  tier: number;
  className?: string;
}> = ({ color, tier, className = 'w-9 h-9' }) => {
  const gradId = React.useId();
  const [rimStart, rimEnd, starFill] =
    tier >= 5
      ? ['#38BDF8', '#A855F7', '#F0ABFC']
      : tier === 4
        ? ['#67E8F9', '#0284C7', '#E0F2FE']
        : tier === 3
          ? ['#FEF08A', '#D97706', '#FFFBEB']
          : tier === 2
            ? ['#F8FAFC', '#94A3B8', '#FFFFFF']
            : tier === 1
              ? ['#F59E0B', '#92400E', '#FEF3C7']
              : ['#CBD5E1', '#64748B', '#E2E8F0'];
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={rimStart} />
          <stop offset="100%" stopColor={rimEnd} />
        </linearGradient>
      </defs>
      <polygon
        points="18,2.5 30,9.2 30,24.8 18,31.5 6,24.8 6,9.2"
        fill={`url(#${gradId})`}
        stroke={OUTLINE}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <polygon
        points="18,6.6 26.2,11.2 26.2,22.8 18,27.4 9.8,22.8 9.8,11.2"
        fill={color}
        stroke={OUTLINE}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <polygon
        points="18,7.8 25,11.8 25,15.5 18,12 11,15.5 11,11.8"
        fill="#FFFFFF"
        opacity="0.28"
      />
      <path
        d="M18 10.2L20.1 14.7L25 15.4L21.4 18.8L22.3 23.6L18 21.2L13.7 23.6L14.6 18.8L11 15.4L15.9 14.7Z"
        fill={starFill}
        stroke={OUTLINE}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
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
      <rect x="10.5" y="30" width="19" height="4.5" rx="2" fill={sp.accentColor} stroke={OUTLINE} strokeWidth="1.7" />
      <circle cx="20" cy="15" r="6.2" fill={sp.accentColor} stroke={OUTLINE} strokeWidth="1.9" />
      <circle cx="18.2" cy="13.4" r="1.6" fill="#FFFFFF" opacity="0.7" />
      <path d="M12 12L6.5 7.5M28 12L33.5 7.5M20 8V3.5" stroke="#38BDF8" strokeWidth="2.3" strokeLinecap="round" />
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
          d="M18 31.5C11.8 28.4 7.8 21 8.8 14C9.4 10.4 13 9 18 9C23 9 26.6 10.4 27.2 14C28.2 21 24.2 28.4 18 31.5Z"
          fill="#F43F5E"
          stroke={OUTLINE}
          strokeWidth="1.9"
        />
        <path d="M12 10L15 5.8L18 9L21 5.8L24 10Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
        <circle cx="15" cy="16" r="1.1" fill="#FEF08A" />
        <circle cx="21" cy="17" r="1.1" fill="#FEF08A" />
        <circle cx="18" cy="22" r="1.1" fill="#FEF08A" />
      </svg>
    );
  }
  if (itemId === 'blueberry') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <circle cx="18" cy="19.5" r="10.2" fill="#3B82F6" stroke={OUTLINE} strokeWidth="1.9" />
        <circle cx="14.8" cy="16.2" r="2.4" fill="#93C5FD" opacity="0.72" />
        <path d="M14 10L18 12.2L22 10L20 7.2H16L14 10Z" fill="#1D4ED8" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }
  if (itemId === 'pineapple') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M12.5 11.5L15 5L18 9L21 5L23.5 11.5Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="11" y="11" width="14" height="19.5" rx="6" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.9" />
        <path d="M13 17L23 23M23 17L13 23" stroke="#B45309" strokeWidth="1.4" />
      </svg>
    );
  }
  if (itemId === 'sunflower_seed') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path
          d="M18 5.5C22.2 10 24.2 17 23.2 24.2C22.4 28.2 20.2 30.4 18 30.4C15.8 30.4 13.6 28.2 12.8 24.2C11.8 17 13.8 10 18 5.5Z"
          fill="#292524"
          stroke={OUTLINE}
          strokeWidth="1.9"
        />
        <path d="M18 9V28.5" stroke="#E7E5E4" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M15 14C14.5 18 14.5 22 15.5 26" stroke="#A8A29E" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (itemId === 'stinger') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path
          d="M27.5 6.8L17.2 24L10.8 29.5L13 19L27.5 6.8Z"
          fill="#FB7185"
          stroke={OUTLINE}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M14 21L19 25" stroke="#FEF08A" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  }
  if (itemId === 'field_dice' || itemId === 'smooth_dice' || itemId === 'loaded_dice') {
    const diceCol = UNIFIED_ITEM_DEFS[itemId]?.color ?? '#F8FAFC';
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="7" y="7" width="22" height="22" rx="5.2" fill={diceCol} stroke={OUTLINE} strokeWidth="2" />
        <circle cx="13" cy="13" r="2" fill={itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
        <circle cx="23" cy="13" r="2" fill={itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
        <circle cx="18" cy="18" r="2.3" fill={itemId === 'smooth_dice' ? '#10B981' : itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
        <circle cx="13" cy="23" r="2" fill={itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
        <circle cx="23" cy="23" r="2" fill={itemId === 'loaded_dice' ? '#FEF08A' : OUTLINE} />
      </svg>
    );
  }
  if (itemId === 'micro_converter') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="8.8" y="7.8" width="18.4" height="20.4" rx="5" fill="#38BDF8" stroke={OUTLINE} strokeWidth="2" />
        <path d="M18 11V25M13 16L18 11L23 16" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (itemId === 'magic_bean') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M18 6.8C25.2 8 28.2 15 26.2 22C24.2 28.2 17 30.2 12 27C8 24 9 14 18 6.8Z" fill="#4ADE80" stroke={OUTLINE} strokeWidth="2" />
        <circle cx="15" cy="16" r="2.1" fill="#FEF08A" />
        <circle cx="21" cy="22" r="2.1" fill="#F472B6" />
      </svg>
    );
  }
  if (itemId === 'gumdrops' || itemId === 'glue') {
    const col = UNIFIED_ITEM_DEFS[itemId]?.color ?? '#F472B6';
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M10 26.5C10 15 13 9 18 9C23 9 26 15 26 26.5H10Z" fill={col} stroke={OUTLINE} strokeWidth="2" />
        <circle cx="15" cy="17" r="2.1" fill="#FFFFFF" opacity="0.78" />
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
      {maskId === 'honey_mask' && (
        <>
          <line x1="15" y1="7" x2="11" y2="3" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="25" y1="7" x2="29" y2="3" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="11" cy="3" r="1.8" fill="#FDE047" stroke={OUTLINE} strokeWidth="1" />
          <circle cx="29" cy="3" r="1.8" fill="#FDE047" stroke={OUTLINE} strokeWidth="1" />
        </>
      )}
      {maskId === 'fire_mask' && (
        <>
          <path d="M13 8L11 3L17 7Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.3" />
          <path d="M27 8L29 3L23 7Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.3" />
        </>
      )}
      {maskId === 'gummy_mask' && (
        <>
          <circle cx="11.5" cy="9" r="4" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.6" />
          <circle cx="28.5" cy="9" r="4" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.6" />
        </>
      )}
      {maskId === 'demon_mask' && (
        <>
          <path d="M11 10L6 3L15 8Z" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.5" />
          <path d="M29 10L34 3L25 8Z" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.5" />
        </>
      )}
      <path
        d="M8 14C8 9.5 13 6 20 6C27 6 32 9.5 32 14V25C32 30.5 26.5 35 20 35C13.5 35 8 30.5 8 25V14Z"
        fill={m.color}
        fillOpacity={maskId === 'bubble_mask' ? 0.85 : 1}
        stroke={OUTLINE}
        strokeWidth="2.1"
      />
      <rect x="11" y="15" width="7" height="5" rx="2" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
      <rect x="22" y="15" width="7" height="5" rx="2" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
      {maskId === 'diamond_mask' ? (
        <polygon points="20,4 24,9 20,13 16,9" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.4" />
      ) : (
        <circle cx="20" cy="9.5" r="3" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
      )}
      <path d="M16 26C18 28 22 28 24 26" stroke={m.accentColor} strokeWidth="2.1" strokeLinecap="round" />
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
      <path d="M13 15V26" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.4" />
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

export const StickerSvgIcon: React.FC<{
  stickerId: StickerId;
  className?: string;
}> = ({ stickerId, className = 'w-10 h-10' }) => {
  const def = STICKER_BY_ID[stickerId];
  const col = def?.color ?? '#FACC15';
  const acc = def?.accentColor ?? '#FEF08A';

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="3" y="3" width="34" height="34" rx="9" fill="#F4EBDA" stroke={col} strokeWidth="2.4" />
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
      {stickerId === 'ladybug_spot' && (
        <>
          <circle cx="20" cy="21" r="9.5" fill={col} stroke={OUTLINE} strokeWidth="1.8" />
          <path d="M12 16C14 11.5 26 11.5 28 16Z" fill={acc} stroke={OUTLINE} strokeWidth="1.4" />
          <line x1="20" y1="16" x2="20" y2="30.5" stroke={OUTLINE} strokeWidth="1.6" />
          <circle cx="15.5" cy="20" r="2.1" fill={acc} />
          <circle cx="24.5" cy="20" r="2.1" fill={acc} />
          <circle cx="16.5" cy="25.5" r="1.8" fill={acc} />
          <circle cx="23.5" cy="25.5" r="1.8" fill={acc} />
        </>
      )}
      {stickerId === 'rhino_horn' && (
        <>
          <ellipse cx="20" cy="24" rx="8.5" ry="6.5" fill={col} stroke={OUTLINE} strokeWidth="1.8" />
          <path d="M17 18.5L20 7.5L23 18.5Z" fill={acc} stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="16.5" cy="21.5" r="1.3" fill="#FEF08A" />
          <circle cx="23.5" cy="21.5" r="1.3" fill="#FEF08A" />
        </>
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
      {stickerId === 'spider_fang' && (
        <>
          <path d="M12 12C15 10 19 14 17 28L12 22Z" fill="#EFE4CE" stroke={OUTLINE} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M28 12C25 10 21 14 23 28L28 22Z" fill="#EFE4CE" stroke={OUTLINE} strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="16.5" cy="28" r="2.2" fill={acc} />
          <circle cx="23.5" cy="28" r="2.2" fill={acc} />
        </>
      )}
      {stickerId === 'mantis_blade' && (
        <>
          <path d="M11 28C11 16 19 9 30 10C26 16 20 19 16 29Z" fill={col} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M15 24L25 13" stroke={acc} strokeWidth="2" strokeLinecap="round" />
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
      {stickerId === 'scorpion_tail' && (
        <>
          <path d="M14 29C10 22 14 12 23 12C27 12 28 16 25 18" fill="none" stroke={col} strokeWidth="5.2" strokeLinecap="round" />
          <path d="M14 29C10 22 14 12 23 12C27 12 28 16 25 18" fill="none" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="25" cy="17.5" r="4" fill={acc} stroke={OUTLINE} strokeWidth="1.5" />
        </>
      )}
      {stickerId === 'stump_shroom' && (
        <>
          <rect x="16.5" y="19" width="7" height="11" rx="2.5" fill="#EDE0C9" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M9.5 20C9.5 12 14 9 20 9C26 9 30.5 12 30.5 20Z" fill="#EF4444" stroke={OUTLINE} strokeWidth="1.8" />
          <circle cx="15.5" cy="15" r="2" fill="#F4EBDA" />
          <circle cx="22.5" cy="13.5" r="1.8" fill="#F4EBDA" />
          <circle cx="25" cy="17.5" r="1.5" fill="#F4EBDA" />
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
      {stickerId === 'crystal_shard' && (
        <>
          <polygon points="20,6 28,16 24,31 16,31 12,16" fill={col} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="20,8 25,16 20,29 15,16" fill={acc} opacity="0.65" />
        </>
      )}
    </svg>
  );
};
