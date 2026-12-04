import React from 'react';
import type {
  AmuletKind,
  BackpackId,
  BeeSpeciesId,
  BeequipId,
  BeltId,
  BootsId,
  EggId,
  GuardId,
  HotbarAssignableId,
  ItemId,
  MaskId,
  PlanterId,
  SprinklerId,
  StickerId,
  ToolId,
} from '../game/types';
import {
  AMULET_META,
  BACKPACK_BY_ID,
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  BELT_BY_ID,
  BOOTS_BY_ID,
  EGG_BY_ID,
  GUARD_BY_ID,
  MASK_BY_ID,
  PLANTER_BY_ID,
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
      <ellipse cx="20" cy="36" rx="9" ry="2.2" fill="rgba(35,23,15,0.24)" />
      {eggId === 'mythic_egg' && (
        <ellipse
          cx="20"
          cy="21"
          rx="15"
          ry="5.5"
          transform="rotate(-18 20 21)"
          fill="none"
          stroke="#F0ABFC"
          strokeWidth="1.6"
          strokeDasharray="4 2"
          opacity="0.85"
        />
      )}
      <path
        d="M20 4C13.3 4 8.2 14.5 8.2 23.6C8.2 31.1 13.3 36 20 36C26.7 36 31.8 31.1 31.8 23.6C31.8 14.5 26.7 4 20 4Z"
        fill={egg.shellColor}
        stroke={OUTLINE}
        strokeWidth="2.2"
      />
      {/* Shadow crescent */}
      <path
        d="M23.5 6.8C27.2 10.8 29.5 17.5 29.5 23.5C29.5 29.5 25.8 33.8 20.5 34.4C26.2 33.5 28.4 28.5 28.2 22.8C28 16.5 26.2 10.6 23.5 6.8Z"
        fill="rgba(0,0,0,0.16)"
      />
      {eggId === 'basic_egg' && (
        <>
          <circle cx="15.2" cy="18.2" r="2.7" fill={egg.spotColor} stroke={OUTLINE} strokeWidth="0.9" />
          <circle cx="24.2" cy="24.2" r="3.4" fill={egg.spotColor} stroke={OUTLINE} strokeWidth="0.9" />
          <circle cx="17.2" cy="29" r="2.1" fill={egg.spotColor} stroke={OUTLINE} strokeWidth="0.8" />
        </>
      )}
      {eggId === 'silver_egg' && (
        <>
          <path d="M10 21C14 19 26 19 30 21" fill="none" stroke="#94A3B8" strokeWidth="2.2" />
          <path d="M9.5 24.5C14 26.5 26 26.5 30.5 24.5" fill="none" stroke="#38BDF8" strokeWidth="1.5" opacity="0.85" />
          <polygon points="20,11 21.4,14.2 24.8,14.5 22.2,16.8 23,20 20,18.2 17,20 17.8,16.8 15.2,14.5 18.6,14.2" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="0.9" />
        </>
      )}
      {eggId === 'gold_egg' && (
        <>
          <path d="M9.2 22C13 25 27 25 30.8 22" fill="none" stroke="#B45309" strokeWidth="2" />
          <polygon points="15,13 17,9 20,12 23,9 25,13 23.5,17 16.5,17" fill="#FEF9C3" stroke={OUTLINE} strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="15.5" cy="27.5" r="2.2" fill="#D97706" stroke={OUTLINE} strokeWidth="0.9" />
          <circle cx="24" cy="27" r="2" fill="#D97706" stroke={OUTLINE} strokeWidth="0.9" />
        </>
      )}
      {eggId === 'diamond_egg' && (
        <>
          <polygon
            points="20,7.5 27,19.5 20,31 13,19.5"
            fill="#E0F2FE"
            opacity="0.52"
            stroke="#0284C7"
            strokeWidth="1.2"
          />
          <polygon points="20,11.5 24,19.5 20,26.8 16,19.5" fill="#FFFFFF" opacity="0.55" />
          <path d="M10.5 20H29.5" stroke="#0284C7" strokeWidth="1" opacity="0.5" />
        </>
      )}
      {eggId === 'mythic_egg' && (
        <>
          <polygon
            points="20,9 24.5,17 20,25.5 15.5,17"
            fill="#FDE047"
            stroke={OUTLINE}
            strokeWidth="1.1"
          />
          <circle cx="14" cy="26" r="2.1" fill="#7E22CE" stroke="#F0ABFC" strokeWidth="0.9" />
          <circle cx="25.5" cy="24.5" r="2.5" fill="#7E22CE" stroke="#F0ABFC" strokeWidth="0.9" />
          <polygon points="32,9 33,11.2 35.2,12 33,12.8 32,15 31,12.8 28.8,12 31,11.2" fill="#FEF08A" />
        </>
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

type BeeAvatarAccessory =
  | 'none'
  | 'antenna'
  | 'speed_crest'
  | 'fluff_collar'
  | 'bomber_cap'
  | 'headband'
  | 'spark_brow'
  | 'bandit_crest'
  | 'bubble_crown'
  | 'honey_drip'
  | 'bolt'
  | 'music_note'
  | 'gold_crown'
  | 'mythic_crown'
  | 'flame_plumes'
  | 'tadpole_fin'
  | 'cat_ears'
  | 'halo'
  | 'vicious_horns'
  | 'gummy_ears'
  | 'crimson_cape'
  | 'cobalt_cape'
  | 'cloud_tuft'
  | 'festive_hat'
  | 'cyber_antenna';

type BeeAvatarFace =
  | 'smile'
  | 'cool_shades'
  | 'rad_shades'
  | 'goofy'
  | 'wide_eyes'
  | 'determined'
  | 'smirk'
  | 'shocked'
  | 'bubble'
  | 'cat'
  | 'visor_gold'
  | 'visor_cyan'
  | 'cyber_screen'
  | 'vicious_slash'
  | 'tadpole_eyes'
  | 'serene';

interface BeeAvatarVisualDef {
  accessory: BeeAvatarAccessory;
  face: BeeAvatarFace;
  roundedBody?: boolean;
  translucent?: boolean;
  cheeksColor?: string;
}

const BEE_AVATAR_TRAITS: Record<BeeSpeciesId, BeeAvatarVisualDef> = {
  basic: { accessory: 'antenna', face: 'smile', cheeksColor: '#FB923C' },
  bomber: { accessory: 'bomber_cap', face: 'determined' },
  brave: { accessory: 'headband', face: 'determined' },
  bumble: { accessory: 'fluff_collar', face: 'smile', roundedBody: true, cheeksColor: '#93C5FD' },
  cool: { accessory: 'none', face: 'cool_shades' },
  hasty: { accessory: 'speed_crest', face: 'smirk' },
  looker: { accessory: 'none', face: 'wide_eyes' },
  rad: { accessory: 'spark_brow', face: 'rad_shades' },
  rascal: { accessory: 'bandit_crest', face: 'smirk' },
  stubborn: { accessory: 'none', face: 'determined' },
  bubble: { accessory: 'bubble_crown', face: 'bubble', roundedBody: true },
  honey: { accessory: 'honey_drip', face: 'goofy' },
  shocked: { accessory: 'bolt', face: 'shocked' },
  music: { accessory: 'music_note', face: 'serene', cheeksColor: '#F9A8D4' },
  royal: { accessory: 'gold_crown', face: 'smile' },
  fuzzy: { accessory: 'fluff_collar', face: 'smile', roundedBody: true, cheeksColor: '#E9D5FF' },
  spicy: { accessory: 'flame_plumes', face: 'determined' },
  tadpole: { accessory: 'tadpole_fin', face: 'tadpole_eyes' },
  tabby: { accessory: 'cat_ears', face: 'cat' },
  photon: { accessory: 'halo', face: 'visor_gold' },
  vicious: { accessory: 'vicious_horns', face: 'vicious_slash' },
  gummy: { accessory: 'gummy_ears', face: 'smile', translucent: true, cheeksColor: '#F472B6' },
  crimson: { accessory: 'crimson_cape', face: 'visor_gold' },
  cobalt: { accessory: 'cobalt_cape', face: 'visor_cyan' },
  windy: { accessory: 'cloud_tuft', face: 'serene' },
  festive: { accessory: 'festive_hat', face: 'smile', cheeksColor: '#FCA5A5' },
  digital: { accessory: 'cyber_antenna', face: 'cyber_screen' },
};

function renderBeeAccessory(acc: BeeAvatarAccessory, speciesId: BeeSpeciesId, rarity: string): React.ReactNode {
  switch (acc) {
    case 'none':
      return null;
    case 'antenna':
      return (
        <>
          <path d="M22 13Q21 8.5 18.5 7.5" fill="none" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M27 13Q28.5 8.5 31 7.5" fill="none" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="18.2" cy="7.5" r="1.4" fill="#FDE047" stroke={OUTLINE} strokeWidth="1" />
          <circle cx="31.2" cy="7.5" r="1.4" fill="#FDE047" stroke={OUTLINE} strokeWidth="1" />
        </>
      );
    case 'speed_crest':
      return (
        <>
          <polygon points="15,13 10,8 20,10.5 17,6 26,12" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M4 17H7.5M3 21H6.5" stroke="#FEF08A" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'fluff_collar':
      return (
        <g fill={speciesId === 'bumble' ? '#DBEAFE' : '#FFFFFF'} stroke={OUTLINE} strokeWidth="1.1">
          <circle cx="11" cy="14" r="3" />
          <circle cx="16" cy="12.5" r="3.2" />
          <circle cx="22" cy="13" r="3" />
          {speciesId === 'bumble' && <circle cx="27" cy="13.5" r="2.4" />}
        </g>
      );
    case 'bomber_cap':
      return (
        <>
          <path d="M18 13C18.5 8.5 27.5 8.5 28 13Z" fill="#334155" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M23 9.2Q25 6 27.5 7.2" fill="none" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="28" cy="7.2" r="1.9" fill="#FACC15" />
        </>
      );
    case 'headband':
      return (
        <>
          <path d="M19 15.2H34" stroke="#EF4444" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M19 15.2L15 12.2M19 15.8L14.8 18.2" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'spark_brow':
      return (
        <polygon points="20,13 22.5,7.2 25,11.5 28.5,6.8 30,13" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.2" strokeLinejoin="round" />
      );
    case 'bandit_crest':
      return (
        <path d="M19.5 13L22 8.5L26 11.5L29.5 8L31.5 13Z" fill="#881337" stroke={OUTLINE} strokeWidth="1.3" strokeLinejoin="round" />
      );
    case 'bubble_crown':
      return (
        <>
          <circle cx="20" cy="11.5" r="2.5" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.1" />
          <circle cx="25" cy="9.8" r="3.1" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.1" />
          <circle cx="30" cy="11.5" r="2.2" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.1" />
        </>
      );
    case 'honey_drip':
      return (
        <path d="M19 13.2H32V15.5Q29.5 18.5 28.2 15.5Q26 19.2 24.5 15.2Q22 17.5 19 15.5Z" fill="#FDE047" stroke={OUTLINE} strokeWidth="1" />
      );
    case 'bolt':
      return (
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
      );
    case 'music_note':
      return (
        <g>
          <path d="M28 5V11M28 5L33 6.5V12" stroke="#22D3EE" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="26.5" cy="11.2" r="1.7" fill="#22D3EE" />
          <circle cx="31.5" cy="12.2" r="1.7" fill="#22D3EE" />
        </g>
      );
    case 'gold_crown':
    case 'mythic_crown':
      return (
        <path
          d="M19 13L20.8 7.5L24.2 11L27.5 7.5L29.5 13Z"
          fill={acc === 'mythic_crown' || rarity === 'mythic' ? '#E879F9' : '#FDE047'}
          stroke={OUTLINE}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      );
    case 'flame_plumes':
      return (
        <>
          <path d="M10 14L7 7L14 12Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.1" />
          <path d="M16 13L15 5L21 12Z" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.1" />
          <path d="M21 13L24 6.5L27 13Z" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.1" />
        </>
      );
    case 'tadpole_fin':
      return (
        <path d="M12 13Q15.5 6.5 21 11Q23.5 7.5 26 13Z" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.2" />
      );
    case 'cat_ears':
      return (
        <>
          <polygon points="19,13 21.5,6.8 24.5,13" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="27,13 29.8,6.8 32,13" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M23.5 16.5L25.2 14.5L26.5 16.5L27.8 14.5L29.5 16.5" fill="none" stroke="#7C2D12" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'halo':
      return <ellipse cx="21" cy="7.5" rx="7.5" ry="2.2" fill="none" stroke="#FDE047" strokeWidth="2.2" />;
    case 'vicious_horns':
      return (
        <>
          <polygon points="19,13 21.5,8.2 24,13" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.2" />
          <polygon points="25,13 27.5,7.5 30,13" fill="#F43F5E" stroke={OUTLINE} strokeWidth="1.2" />
        </>
      );
    case 'gummy_ears':
      return (
        <>
          <circle cx="20.5" cy="11.8" r="3.2" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="30" cy="11.8" r="3.2" fill="#2DD4BF" stroke={OUTLINE} strokeWidth="1.4" />
        </>
      );
    case 'crimson_cape':
    case 'cobalt_cape':
      return (
        <path
          d="M8 16L4 31L16 32Z"
          fill={acc === 'crimson_cape' ? '#991B1B' : '#1E40AF'}
          stroke={OUTLINE}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      );
    case 'cloud_tuft':
      return (
        <g fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.1">
          <circle cx="17" cy="11.5" r="3.2" />
          <circle cx="21.5" cy="10.2" r="3.8" />
          <circle cx="26" cy="11.5" r="3" />
        </g>
      );
    case 'festive_hat':
      return (
        <>
          <polygon points="18,13 24.5,4.8 30.5,13" fill="#DC2626" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="17.2" y="11.5" width="14" height="3" rx="1.4" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.1" />
          <circle cx="24.5" cy="4.8" r="2.2" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.1" />
        </>
      );
    case 'cyber_antenna':
      return (
        <>
          <line x1="15" y1="13" x2="12.5" y2="6.8" stroke="#22D3EE" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="12.5" cy="6.4" r="1.9" fill="#E879F9" />
        </>
      );
  }
}

function renderBeeFace(face: BeeAvatarFace, cheeksColor?: string): React.ReactNode {
  switch (face) {
    case 'cool_shades':
      return (
        <>
          <rect x="22" y="18" width="11.5" height="5.2" rx="1.2" fill="#0F172A" stroke={OUTLINE} strokeWidth="1.1" />
          <rect x="23.2" y="19.2" width="3.8" height="2.4" fill="#38BDF8" />
          <rect x="28.2" y="19.2" width="3.8" height="2.4" fill="#38BDF8" />
          <path d="M25.5 27Q28 28.4 30.8 26.8" fill="none" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'rad_shades':
      return (
        <>
          <polygon points="21.5,17.5 34,17.5 32.5,23 27.5,22 23,23" fill="#1C1917" stroke={OUTLINE} strokeWidth="1.1" />
          <line x1="23.5" y1="19.5" x2="26.5" y2="19.5" stroke="#FDE047" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="29" y1="19.5" x2="32" y2="19.5" stroke="#FDE047" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M25.5 27Q28.2 28.5 31 26.5" fill="none" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'cyber_screen':
      return (
        <>
          <rect x="21.5" y="17.2" width="11.8" height="6.6" rx="1.6" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.3" />
          <rect x="23.8" y="19.3" width="2.8" height="2.4" fill="#22D3EE" />
          <rect x="28.2" y="19.3" width="2.8" height="2.4" fill="#E879F9" />
          <path d="M24.5 27H30.5" stroke="#22D3EE" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'visor_gold':
    case 'visor_cyan':
      return (
        <>
          <polygon
            points="22,18 33.5,19.5 32.5,23.5 22.5,22"
            fill={face === 'visor_gold' ? '#FDE047' : '#38BDF8'}
            stroke={OUTLINE}
            strokeWidth="1.3"
          />
          <path d="M25 26.8H30.5" stroke={OUTLINE} strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
    case 'goofy':
      return (
        <>
          <ellipse cx="24.8" cy="20.2" rx="2.7" ry="2.7" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="25.2" cy="20.4" r="1.3" fill="#1C1917" />
          <ellipse cx="30.6" cy="20.2" rx="2.4" ry="2.4" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="30.9" cy="20.4" r="1.2" fill="#1C1917" />
          <path d="M24 25.4Q28 29.5 31.8 25.4Z" fill="#78350F" stroke={OUTLINE} strokeWidth="1.2" />
          <path d="M25.5 27.2Q28 28.5 30 27.2" fill="#FDE047" />
        </>
      );
    case 'cat':
      return (
        <>
          <ellipse cx="24.5" cy="20.5" rx="2.1" ry="2.6" fill="#1C1917" />
          <circle cx="25" cy="19.6" r="0.8" fill="#FFFFFF" />
          <ellipse cx="30.3" cy="20.5" rx="1.9" ry="2.5" fill="#1C1917" />
          <circle cx="30.7" cy="19.6" r="0.7" fill="#FFFFFF" />
          <path d="M25.2 26Q26.6 27.6 28 26Q29.4 27.6 30.8 26" fill="none" stroke={OUTLINE} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'vicious_slash':
      return (
        <>
          <polygon points="22.5,18.2 27,20.2 23.2,22" fill="#22D3EE" />
          <polygon points="32.5,18.2 28.5,20.2 31.8,22" fill="#22D3EE" />
          <path d="M24.2 26.8L26.2 25.3L28.2 26.8L30.2 25.3" fill="none" stroke="#F43F5E" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'wide_eyes':
      return (
        <>
          <circle cx="24.5" cy="20.4" r="3" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="25" cy="20.4" r="1.3" fill="#0F172A" />
          <circle cx="30.5" cy="20.4" r="2.7" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="30.9" cy="20.4" r="1.2" fill="#0F172A" />
          <path d="M25.8 26.5H29.8" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'tadpole_eyes':
      return (
        <>
          <circle cx="24.5" cy="17.8" r="2.8" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="24.9" cy="17.8" r="1.3" fill="#0F172A" />
          <circle cx="30.3" cy="17.8" r="2.8" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="30.7" cy="17.8" r="1.3" fill="#0F172A" />
          <path d="M24.2 25.5Q27.5 28 31 25.5" fill="none" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'bubble':
      return (
        <>
          <circle cx="24.8" cy="20.5" r="2.2" fill="#0F172A" />
          <circle cx="25.3" cy="19.8" r="0.8" fill="#FFFFFF" />
          <circle cx="30.2" cy="20.6" r="2" fill="#0F172A" />
          <circle cx="30.6" cy="19.9" r="0.7" fill="#FFFFFF" />
          <circle cx="28" cy="26" r="1.8" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.1" />
          <circle cx="34.5" cy="13" r="2.2" fill="#BAE6FD" fillOpacity="0.6" stroke="#38BDF8" strokeWidth="1" />
        </>
      );
    case 'shocked':
      return (
        <>
          <circle cx="24.8" cy="20.5" r="2.4" fill="#0F172A" />
          <circle cx="25.4" cy="19.8" r="0.8" fill="#FFFFFF" />
          <circle cx="30.4" cy="20.5" r="2.1" fill="#0F172A" />
          <circle cx="30.9" cy="19.8" r="0.7" fill="#FFFFFF" />
          <ellipse cx="27.8" cy="26.5" rx="2" ry="2.5" fill="#0F172A" />
        </>
      );
    case 'serene':
      return (
        <>
          <path d="M23 20.8Q24.8 18.8 26.6 20.8" fill="none" stroke={OUTLINE} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M28.6 20.8Q30.4 18.8 32.2 20.8" fill="none" stroke={OUTLINE} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M25.4 26Q27.8 27.8 30.2 26" fill="none" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
          {cheeksColor && (
            <>
              <circle cx="23" cy="24.2" r="1.4" fill={cheeksColor} opacity="0.75" />
              <circle cx="31.8" cy="24.2" r="1.4" fill={cheeksColor} opacity="0.75" />
            </>
          )}
        </>
      );
    case 'smirk':
      return (
        <>
          <circle cx="25" cy="20.4" r="2.2" fill="#1C1917" />
          <circle cx="25.6" cy="19.7" r="0.8" fill="#FFFFFF" />
          <circle cx="30.3" cy="20.4" r="2" fill="#1C1917" />
          <circle cx="30.8" cy="19.7" r="0.7" fill="#FFFFFF" />
          <line x1="22.8" y1="17.5" x2="26.5" y2="18.2" stroke={OUTLINE} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M25.5 26.8Q28.5 27.5 31 25.2" fill="none" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'determined':
      return (
        <>
          <circle cx="25" cy="20.5" r="2.2" fill="#1C1917" />
          <circle cx="25.6" cy="19.8" r="0.8" fill="#FFFFFF" />
          <circle cx="30.2" cy="20.6" r="2" fill="#1C1917" />
          <circle cx="30.7" cy="19.9" r="0.7" fill="#FFFFFF" />
          <line x1="22.8" y1="17.2" x2="26.4" y2="18.4" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="32" y1="17.4" x2="28.8" y2="18.5" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M25.2 26.8Q27.8 25.4 30.2 26.8" fill="none" stroke={OUTLINE} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'smile':
      return (
        <>
          <circle cx="25" cy="20.5" r="2.3" fill="#1C1917" />
          <circle cx="25.6" cy="19.8" r="0.8" fill="#FFFFFF" />
          <circle cx="30.2" cy="20.6" r="2" fill="#1C1917" />
          <circle cx="30.7" cy="19.9" r="0.7" fill="#FFFFFF" />
          {cheeksColor && (
            <>
              <circle cx="22.6" cy="24.2" r="1.4" fill={cheeksColor} opacity="0.65" />
              <circle cx="31.8" cy="24.2" r="1.4" fill={cheeksColor} opacity="0.65" />
            </>
          )}
          <path
            d="M25.2 26C26.8 27.4 29 27.4 30.2 26"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      );
  }
}

export const BeeAvatarIcon: React.FC<{
  speciesId: BeeSpeciesId;
  className?: string;
  gifted?: boolean;
}> = ({ speciesId, className = 'w-12 h-12', gifted = false }) => {
  const sp = BEE_SPECIES[speciesId];
  const visual = BEE_AVATAR_TRAITS[speciesId];
  const strokeCol = gifted ? '#B45309' : OUTLINE;
  const bodyRx = visual.roundedBody ? 7.5 : 5.2;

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
        <ellipse cx="21" cy="36.2" rx="11.5" ry="2.5" fill="rgba(35,23,15,0.16)" />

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

        <polygon points="8,24 3.8,22.5 8,20.5" fill="#1C1917" stroke={OUTLINE} strokeWidth="1.2" strokeLinejoin="round" />

        {(visual.accessory === 'crimson_cape' || visual.accessory === 'cobalt_cape' || visual.accessory === 'flame_plumes') &&
          renderBeeAccessory(visual.accessory, speciesId, sp.rarity)}

        <rect
          x="7.8"
          y="13"
          width="26.5"
          height="20"
          rx={bodyRx}
          fill={sp.bodyColor}
          stroke={strokeCol}
          strokeWidth="2.1"
        />

        <path d="M8.5 18.5H15.2V28.5H8.5Z" fill={sp.stripeColor} />
        <rect x="16.8" y="13.8" width="4.4" height="18.4" rx="1" fill={sp.stripeColor} opacity="0.92" />
        <path d="M11 15.2H31" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />

        {visual.translucent && (
          <rect x="9" y="14" width="24" height="18" rx="4.5" fill="rgba(255,255,255,0.22)" />
        )}

        {visual.accessory !== 'crimson_cape' &&
          visual.accessory !== 'cobalt_cape' &&
          visual.accessory !== 'flame_plumes' &&
          renderBeeAccessory(visual.accessory, speciesId, sp.rarity)}

        {renderBeeFace(visual.face, visual.cheeksColor)}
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

  if (backpackId === 'pouch') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M14 7L17 12H23L26 7L22 9L20 6.5L18 9Z" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M10 17C10 13 14 11 20 11C26 11 30 13 30 17C31.5 24 29.5 34 20 34C10.5 34 8.5 24 10 17Z" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <rect x="14" y="10.5" width="12" height="3.2" rx="1.5" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
        <path d="M14.5 23.5Q20 26.5 25.5 23.5" fill="none" stroke={bp.accentColor} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (backpackId === 'jar') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="12" y="6" width="16" height="5" rx="2" fill="#B45309" stroke={OUTLINE} strokeWidth="1.9" />
        <rect x="9" y="10.5" width="22" height="24" rx="6" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <path d="M11 21C14 19 17 22 20 20.5C23 19 26 22 29 20.5V29C29 31.2 27.2 32.5 25 32.5H15C12.8 32.5 11 31.2 11 29Z" fill={bp.accentColor} opacity="0.92" />
        <path d="M13 14.5V29" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  if (backpackId === 'backpack') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M15 9V6.5C15 5 25 5 25 6.5V9" fill="none" stroke={OUTLINE} strokeWidth="2.2" />
        <rect x="6.5" y="14" width="4" height="14" rx="1.8" fill="#166534" stroke={OUTLINE} strokeWidth="1.5" />
        <rect x="29.5" y="14" width="4" height="14" rx="1.8" fill="#166534" stroke={OUTLINE} strokeWidth="1.5" />
        <rect x="9" y="9" width="22" height="25" rx="6" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <path d="M9.5 16C9.5 11.5 13 9 20 9C27 9 30.5 11.5 30.5 16V18.5H9.5Z" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.6" />
        <rect x="13" y="21.5" width="14" height="9" rx="2.5" fill={bp.accentColor} opacity="0.9" stroke={OUTLINE} strokeWidth="1.5" />
        <rect x="18" y="16.5" width="4" height="4" rx="1" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.2" />
      </svg>
    );
  }
  if (backpackId === 'canister') {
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
  if (backpackId === 'compressor') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="14" y="4.5" width="12" height="5" rx="1.8" fill="#475569" stroke={OUTLINE} strokeWidth="1.7" />
        <rect x="7.5" y="9" width="25" height="25" rx="6" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <circle cx="20" cy="21.5" r="7.5" fill="#0F172A" stroke={OUTLINE} strokeWidth="1.8" />
        <path d="M20 15.5V27.5M14 21.5H26" stroke={bp.accentColor} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="20" cy="21.5" r="2.6" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
      </svg>
    );
  }
  if (backpackId === 'mega_jug') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M28.5 14C33.5 14 34.5 23.5 29 24.5" fill="none" stroke={bp.accentColor} strokeWidth="3.5" strokeLinecap="round" />
        <rect x="13.5" y="4.5" width="11" height="4.5" rx="1.6" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.8" />
        <path d="M10 12C10 9.5 13 8 19 8C25 8 28 9.5 28 12L30 25C30 31.5 26 35 19 35C12 35 8 31.5 8 25Z" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <polygon points="19,15.5 22.5,20 19,24.5 15.5,20" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
      </svg>
    );
  }
  if (backpackId === 'elite_barrel') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M10 10C10 7.5 13.5 6.5 20 6.5C26.5 6.5 30 7.5 30 10L32 22C32 30 28 34.5 20 34.5C12 34.5 8 30 8 22Z" fill={bp.color} stroke={OUTLINE} strokeWidth="2" />
        <line x1="15" y1="7" x2="14" y2="34" stroke={OUTLINE} strokeWidth="1.2" opacity="0.45" />
        <line x1="25" y1="7" x2="26" y2="34" stroke={OUTLINE} strokeWidth="1.2" opacity="0.45" />
        <rect x="8.5" y="13.5" width="23" height="3.8" rx="1.2" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
        <rect x="9" y="25" width="22" height="3.8" rx="1.2" fill={bp.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
        <circle cx="20" cy="21" r="2.8" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.3" />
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
      {toolId === 'scoop' && (
        <>
          <path
            d="M20.5 12.5C24.8 8.5 31.5 9.5 32.5 14.2C33.5 19 27.5 23.5 22.5 19.5Z"
            fill={tool.color}
            stroke={OUTLINE}
            strokeWidth="2"
          />
          <path d="M24 13C26.5 11.2 29 12 30 14" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
        </>
      )}
      {toolId === 'super_scooper' && (
        <>
          <path
            d="M19 12C24 6.5 33.5 7.5 34.5 14.5C35.5 21.5 27.5 26 21.5 20.5Z"
            fill={tool.color}
            stroke={OUTLINE}
            strokeWidth="2.1"
          />
          <polygon points="27,10 28.2,12.8 31,13 28.8,14.8 29.5,17.5 27,16 24.5,17.5 25.2,14.8 23,13 25.8,12.8" fill="#FDE047" stroke={OUTLINE} strokeWidth="0.9" />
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
        <g>
          <path d="M20 11A7 7 0 1 1 30 21" fill="none" stroke={tool.color} strokeWidth="5.2" strokeLinecap="round" />
          <circle cx="20" cy="11" r="2.2" fill="#E2E8F0" stroke={OUTLINE} strokeWidth="1.1" />
          <circle cx="30" cy="21" r="2.2" fill="#E2E8F0" stroke={OUTLINE} strokeWidth="1.1" />
        </g>
      )}
      {toolId === 'vacuum' && (
        <g>
          <path d="M18 18.5L30.5 7L35.5 16.5L23.5 23.5Z" fill={tool.color} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="33" cy="11.8" rx="2.4" ry="5.5" transform="rotate(-26 33 11.8)" fill="#0F172A" stroke="#E9D5FF" strokeWidth="1.3" />
          <circle cx="19" cy="24" r="3.4" fill="#6D28D9" stroke={OUTLINE} strokeWidth="1.5" />
        </g>
      )}
      {toolId === 'pulsar' && (
        <g>
          <circle cx="27" cy="14" r="8" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <circle cx="27" cy="14" r="4.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="27" cy="14" r="1.8" fill="#FDE047" />
          <path d="M17 7A12 12 0 0 1 34 21" fill="none" stroke="#DDD6FE" strokeWidth="1.5" strokeDasharray="3 2" />
        </g>
      )}
      {toolId === 'electro_magnet' && (
        <g>
          <path d="M19 13A7 7 0 1 1 29 23" fill="none" stroke={tool.color} strokeWidth="5.2" strokeLinecap="round" />
          <path d="M25 10L29 7L27 13L31 11" fill="none" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      )}
      {toolId === 'honey_dipper' && (
        <g>
          <rect x="21" y="7" width="12.5" height="11.5" rx="5.2" transform="rotate(-35 27 12.5)" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <line x1="22" y1="11" x2="31.5" y2="16" stroke="#92400E" strokeWidth="2.1" />
          <line x1="23.5" y1="8.5" x2="32.5" y2="13.5" stroke="#78350F" strokeWidth="1.6" />
          <path d="M29 19V23A1.4 1.4 0 1 1 26.2 23V19" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.1" />
        </g>
      )}
      {toolId === 'porcelain_dipper' && (
        <g>
          <rect x="20.5" y="6.5" width="13.5" height="12.5" rx="5.5" transform="rotate(-35 27 12.5)" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <line x1="22" y1="11" x2="31.5" y2="16" stroke="#D97706" strokeWidth="2" />
          <line x1="23.5" y1="8.5" x2="32.5" y2="13.5" stroke="#94A3B8" strokeWidth="1.6" />
          <circle cx="32" cy="7.5" r="2.2" fill="#FACC15" stroke={OUTLINE} strokeWidth="1" />
        </g>
      )}
      {toolId === 'bubble_wand' && (
        <g>
          <circle cx="27" cy="13" r="8" fill="#BAE6FD" fillOpacity="0.65" stroke={tool.color} strokeWidth="3.4" />
          <circle cx="24" cy="10" r="2.2" fill="#FFFFFF" />
          <circle cx="34.5" cy="7.5" r="2.2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.1" />
        </g>
      )}
      {toolId === 'scythe' && (
        <path
          d="M21 17C24 7.5 34.5 5.5 36.5 16.5C31.5 12 27 14 24 20.5Z"
          fill={tool.color}
          stroke={OUTLINE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {toolId === 'dark_scythe' && (
        <>
          <path
            d="M19.5 18.5C21.5 6 35 4.5 37.5 17C32 12 28 14 25.5 19.5L22.5 22Z"
            fill={tool.color}
            stroke={OUTLINE}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M24 10.5Q29.5 8 33.5 12.5" fill="none" stroke="#FDA4AF" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="24.5" cy="17.5" r="2" fill="#FDE047" stroke={OUTLINE} strokeWidth="1" />
        </>
      )}
      {toolId === 'petal_wand' && (
        <g>
          <circle cx="27" cy="7.5" r="3.4" fill={tool.color} stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="32.2" cy="11.2" r="3.4" fill={tool.color} stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="30.2" cy="17.2" r="3.4" fill={tool.color} stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="23.8" cy="17.2" r="3.4" fill={tool.color} stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="21.8" cy="11.2" r="3.4" fill={tool.color} stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="27" cy="13" r="3.6" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.4" />
        </g>
      )}
      {toolId === 'tide_popper' && (
        <g>
          <path d="M19 18L30 7L35 15L23 22Z" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <path d="M29 6L36 6L34 13Z" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M22 15L27 11" stroke="#7DD3FC" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
      {toolId === 'gummyballer' && (
        <g>
          <circle cx="27" cy="13" r="8.2" fill={tool.color} stroke={OUTLINE} strokeWidth="2" />
          <circle cx="24.5" cy="10.5" r="2.6" fill="#FDE047" />
          <circle cx="30" cy="15" r="2.1" fill="#A855F7" />
          <circle cx="28" cy="9.5" r="1.5" fill="#2DD4BF" />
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
  const [pinned, setPinned] = React.useState(false);
  const r = 16;
  const circ = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, sec / Math.max(0.1, maxSec)));
  const offset = circ * (1 - ratio);
  const remSec = Math.max(1, Math.ceil(sec));

  return (
    <div
      className="relative group pointer-events-auto"
      onBlur={() => setPinned(false)}
    >
      <button
        type="button"
        onClick={() => setPinned((v) => !v)}
        aria-expanded={pinned}
        aria-label={`${label}${stacks > 1 ? ` ×${stacks}` : ''} (${remSec}с)${shortDesc ? ` — ${shortDesc}` : ''}`}
        title={`${label}${stacks > 1 ? ` ×${stacks}` : ''} (${remSec}с)${shortDesc ? ` — ${shortDesc}` : ''}`}
        className="animate-buff-in relative w-10 h-10 rounded-full flex items-center justify-center cursor-help outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shadow-[0_2px_7px_rgba(0,0,0,0.5)] bg-transparent border-0 p-0"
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
      </button>

      {/* Hover / Focus / Tap Popover Tooltip */}
      <div
        role="tooltip"
        className={`pointer-events-none transition-[opacity,transform] duration-120 absolute top-full left-0 mt-1.5 z-40 w-56 p-2.5 rounded-xl bg-[#191512]/96 border border-white/15 shadow-[0_10px_24px_rgba(0,0,0,0.55)] text-left ${
          pinned
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0'
        }`}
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

const PLANTER_ITEM_TO_ID: Partial<Record<string, PlanterId>> = {
  planter_paper: 'paper',
  planter_ticket: 'ticket',
  planter_plastic: 'plastic',
  planter_candy: 'candy',
  planter_blue_clay: 'blue_clay',
  planter_red_clay: 'red_clay',
};

const EGG_ITEM_IDS = new Set<string>([
  'basic_egg',
  'silver_egg',
  'gold_egg',
  'diamond_egg',
  'mythic_egg',
]);

export const AmuletSvgIcon: React.FC<{
  kind: AmuletKind;
  tier?: number;
  color?: string;
  className?: string;
}> = ({ kind, tier = 1, color, className = 'w-10 h-10' }) => {
  const meta = AMULET_META[kind];
  const tierRingColor =
    color ??
    (tier >= 5
      ? '#E879F9'
      : tier === 4
        ? '#38BDF8'
        : tier === 3
          ? '#FACC15'
          : tier === 2
            ? '#CBD5E1'
            : meta?.color ?? '#D97706');
  const coreCol = meta?.color ?? '#FACC15';
  const accCol = meta?.accentColor ?? '#FEF08A';

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {/* Outer amulet frame */}
      <circle cx="20" cy="4.5" r="2.5" fill="none" stroke={tierRingColor} strokeWidth="2" />
      <polygon
        points="20,6.5 31.5,13 31.5,27 20,35.5 8.5,27 8.5,13"
        fill="#2B1A10"
        stroke={tierRingColor}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon
        points="20,9.2 28.8,14.2 28.8,25.8 20,32.5 11.2,25.8 11.2,14.2"
        fill="#1A1008"
        stroke={OUTLINE}
        strokeWidth="1.2"
      />

      {kind === 'star' && (
        <>
          <polygon
            points="20,9.5 22.8,16 29.8,16.8 24.4,21.5 26,28.5 20,24.8 14,28.5 15.6,21.5 10.2,16.8 17.2,16"
            fill={coreCol}
            stroke={OUTLINE}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="19.8" r="3" fill={accCol} />
        </>
      )}
      {kind === 'moon' && (
        <>
          <path
            d="M23 11.2A8.8 8.8 0 1 0 28.2 26.8A6.8 6.8 0 1 1 23 11.2Z"
            fill={accCol}
            stroke={OUTLINE}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <polygon points="25.5,15.5 26.5,17.5 28.5,18 26.5,18.8 25.5,21 24.5,18.8 22.5,18 24.5,17.5" fill={coreCol} />
        </>
      )}
      {kind === 'king_beetle' && (
        <>
          <path d="M16.5 14L14.5 9.5L18.5 12.5M23.5 14L25.5 9.5L21.5 12.5" stroke={accCol} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="20" cy="22" rx="6.8" ry="6.5" fill={coreCol} stroke={OUTLINE} strokeWidth="1.5" />
          <line x1="20" y1="16" x2="20" y2="28.5" stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="17.5" cy="18.5" r="1.4" fill={accCol} />
          <circle cx="22.5" cy="18.5" r="1.4" fill={accCol} />
        </>
      )}
      {kind === 'stick_bug' && (
        <>
          <path d="M20 11V29M13.5 16L20 19.2L26.5 15.5M14 24.5L20 22L26.5 25.5" stroke={accCol} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="13.5" r="2.3" fill={coreCol} stroke={OUTLINE} strokeWidth="1.1" />
        </>
      )}
      {kind === 'cog' && (
        <>
          <path
            d="M20 11L21.8 13.4L24.7 12.8L25.3 15.6L28 16.7L27 19.5L28.8 21.8L26.8 23.8L27.2 26.7L24.3 27.3L23.3 29.8L20 28.6L16.7 29.8L15.7 27.3L12.8 26.7L13.2 23.8L11.2 21.8L13 19.5L12 16.7L14.7 15.6L15.3 12.8L18.2 13.4Z"
            fill={coreCol}
            stroke={OUTLINE}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20.5" r="3.4" fill="#0F172A" stroke={accCol} strokeWidth="1.4" />
        </>
      )}
      {kind === 'ant' && (
        <>
          <circle cx="20" cy="15.5" r="3.2" fill={coreCol} stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="20" cy="21" r="2.7" fill={accCol} stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="20" cy="26.5" r="3.8" fill={coreCol} stroke={OUTLINE} strokeWidth="1.3" />
          <path d="M16 14L13 11.5M24 14L27 11.5M14 21H26" stroke={accCol} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {kind === 'shell' && (
        <>
          <ellipse cx="20" cy="22" rx="7.8" ry="6.6" fill={coreCol} stroke={OUTLINE} strokeWidth="1.5" />
          <path d="M20 15.8V28M15.5 17L17.5 27.5M24.5 17L22.5 27.5" stroke={accCol} strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="20" cy="28" rx="5.5" ry="2" fill={accCol} stroke={OUTLINE} strokeWidth="1.1" />
        </>
      )}
    </svg>
  );
};

export const PlanterSvgIcon: React.FC<{
  planterId: PlanterId;
  ready?: boolean;
  className?: string;
}> = ({ planterId, ready = false, className = 'w-10 h-10' }) => {
  const p = PLANTER_BY_ID[planterId];
  const potCol = p?.color ?? '#D97706';
  const accCol = p?.accentColor ?? '#F59E0B';
  const bloomCol =
    planterId === 'blue_clay'
      ? '#60A5FA'
      : planterId === 'red_clay'
        ? '#FB7185'
        : planterId === 'candy'
          ? '#F9A8D4'
          : planterId === 'ticket'
            ? '#FACC15'
            : planterId === 'plastic'
              ? '#7DD3FC'
              : '#FEF08A';

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {ready && (
        <circle cx="20" cy="20" r="17" fill="#3DDC6B" opacity="0.18" />
      )}
      {/* Sprout / Blossom */}
      <path d="M20 19V9" stroke="#16A34A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M20 15.5C14.5 15.5 12 11.8 13.8 9.6C16.5 9.6 19 11.8 20 15.5Z" fill="#4ADE80" stroke={OUTLINE} strokeWidth="1.3" />
      <path d="M20 13.5C25.5 13.5 28 9.8 26.2 7.6C23.5 7.6 21 9.8 20 13.5Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.3" />
      <circle cx="20" cy="7.5" r="3.2" fill={bloomCol} stroke={OUTLINE} strokeWidth="1.3" />
      <circle cx="20" cy="7.5" r="1.2" fill="#FFFBEB" />

      {/* Pot silhouettes per planter type */}
      {planterId === 'blue_clay' || planterId === 'red_clay' ? (
        <>
          <path
            d="M10.5 19H29.5C30.5 25 27.5 32.5 24 34H16C12.5 32.5 9.5 25 10.5 19Z"
            fill={potCol}
            stroke={OUTLINE}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <rect x="9" y="16.5" width="22" height="4.5" rx="2" fill={accCol} stroke={OUTLINE} strokeWidth="1.6" />
          <path d="M13 24.5H27" stroke={accCol} strokeWidth="2" strokeLinecap="round" />
          <polygon points="20,23 22.5,26 20,29 17.5,26" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1" />
        </>
      ) : planterId === 'candy' ? (
        <>
          <path
            d="M10 19H30L27 33.5H13L10 19Z"
            fill={potCol}
            stroke={OUTLINE}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M12.5 20L17 33M19 20L23.5 33M25 20L27.5 28" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
          <rect x="8.5" y="16.5" width="23" height="4.2" rx="2.1" fill={accCol} stroke={OUTLINE} strokeWidth="1.6" />
        </>
      ) : planterId === 'ticket' ? (
        <>
          <path
            d="M10 19H30L27.5 33.5H12.5L10 19Z"
            fill={potCol}
            stroke={OUTLINE}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <rect x="8.5" y="16.5" width="23" height="4" rx="1.6" fill={accCol} stroke={OUTLINE} strokeWidth="1.6" />
          <rect x="14.5" y="22.5" width="11" height="7" rx="1.5" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="20" cy="26" r="1.8" fill={accCol} />
        </>
      ) : planterId === 'plastic' ? (
        <>
          <path
            d="M10.5 19H29.5L27 33.5H13L10.5 19Z"
            fill={potCol}
            stroke={OUTLINE}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <rect x="8.5" y="16.5" width="23" height="4.2" rx="1.8" fill={accCol} stroke={OUTLINE} strokeWidth="1.6" />
          <path d="M12 24.5H28M13 28.5H27" stroke="#BAE6FD" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path
            d="M10.5 19H29.5L27 33.5H13L10.5 19Z"
            fill={potCol}
            stroke={OUTLINE}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <rect x="8.5" y="16.5" width="23" height="4" rx="1.5" fill={accCol} stroke={OUTLINE} strokeWidth="1.6" />
          <path d="M13 20L17 33M27 20L23 33" stroke="#B45309" strokeWidth="1.2" opacity="0.6" />
        </>
      )}
    </svg>
  );
};

export const BeequipSvgIcon: React.FC<{
  beequipId: BeequipId;
  className?: string;
}> = ({ beequipId, className = 'w-10 h-10' }) => {
  const bq = BEEQUIP_BY_ID[beequipId];
  const col = bq?.color ?? '#C084FC';
  const acc = bq?.accentColor ?? '#F3E8FF';

  switch (beequipId) {
    case 'thimble':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M11 30L13.5 12C14.2 8.5 25.8 8.5 26.5 12L29 30Z" fill={col} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
          <rect x="10" y="28" width="20" height="4.5" rx="2" fill={acc} stroke={OUTLINE} strokeWidth="1.6" />
          <circle cx="17" cy="16" r="1.3" fill={OUTLINE} />
          <circle cx="23" cy="16" r="1.3" fill={OUTLINE} />
          <circle cx="20" cy="21" r="1.3" fill={OUTLINE} />
          <circle cx="16" cy="24" r="1.3" fill={OUTLINE} />
          <circle cx="24" cy="24" r="1.3" fill={OUTLINE} />
        </svg>
      );
    case 'sweatband':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <ellipse cx="20" cy="20" rx="12" ry="8.5" fill={col} stroke={OUTLINE} strokeWidth="2" />
          <ellipse cx="20" cy="20" rx="7.5" ry="4.5" fill="#1C1009" stroke={OUTLINE} strokeWidth="1.5" />
          <path d="M9.5 18.5H13M27 18.5H30.5M14 25.5H26" stroke={acc} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'paper_angel':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <ellipse cx="20" cy="9" rx="7" ry="2.6" fill="none" stroke={acc} strokeWidth="2.4" />
          <path d="M17 17L6 12L10 24L17 22Z" fill={col} stroke={OUTLINE} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M23 17L34 12L30 24L23 22Z" fill={col} stroke={OUTLINE} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M16 16H24L27 32H13Z" fill={col} stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="20" cy="14" r="4" fill="#FFFBEB" stroke={OUTLINE} strokeWidth="1.6" />
        </svg>
      );
    case 'toy_drum':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <ellipse cx="20" cy="27" rx="11.5" ry="5" fill={col} stroke={OUTLINE} strokeWidth="2" />
          <rect x="8.5" y="14" width="23" height="13" fill={col} stroke={OUTLINE} strokeWidth="2" />
          <ellipse cx="20" cy="14" rx="11.5" ry="5" fill={acc} stroke={OUTLINE} strokeWidth="2" />
          <path d="M11 17L16 26L20 18L24 26L29 17" fill="none" stroke="#FEF08A" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'smiley_sticker':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="12.5" fill={col} stroke={OUTLINE} strokeWidth="2.1" />
          <circle cx="15.5" cy="17" r="2" fill={OUTLINE} />
          <circle cx="24.5" cy="17" r="2" fill={OUTLINE} />
          <path d="M14 23Q20 28.5 26 23" fill="none" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'rose_headband':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M9 28C9 15 14 11 20 11C26 11 31 15 31 28" fill="none" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="20" cy="12" r="5.5" fill={col} stroke={OUTLINE} strokeWidth="1.7" />
          <circle cx="13.5" cy="15.5" r="3.8" fill={acc} stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="26.5" cy="15.5" r="3.8" fill={acc} stroke={OUTLINE} strokeWidth="1.5" />
        </svg>
      );
    case 'bubble_light':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="21" r="10.5" fill={col} fillOpacity="0.88" stroke={OUTLINE} strokeWidth="2" />
          <circle cx="20" cy="21" r="6" fill={acc} stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="16.5" cy="17.5" r="2" fill="#FFFFFF" opacity="0.85" />
          <rect x="16" y="7" width="8" height="4.5" rx="1.5" fill="#1E293B" stroke={OUTLINE} strokeWidth="1.5" />
        </svg>
      );
    case 'icicle':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <polygon points="10,9 30,9 26,20 20,34 14,20" fill={col} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
          <polygon points="15,10 25,10 20,30" fill={acc} opacity="0.7" />
          <rect x="9" y="7" width="22" height="4" rx="2" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.5" />
        </svg>
      );
  }
};

export const ItemSvgIcon: React.FC<{
  itemId: ItemId | 'sprinkler';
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
  if (itemId === 'star_treat') {
    return <TreatSvgIcon star className={className} />;
  }
  if (EGG_ITEM_IDS.has(itemId)) {
    return <EggSvgIcon eggId={itemId as EggId} className={className} />;
  }
  const planterId = PLANTER_ITEM_TO_ID[itemId];
  if (planterId) {
    return <PlanterSvgIcon planterId={planterId} className={className} />;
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
  if (itemId === 'gumdrops') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M7.5 27C7.5 18.5 10 13.5 14 13.5C18 13.5 20.5 18.5 20.5 27Z" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.8" />
        <path d="M15.5 28.5C15.5 20 18 15 22 15C26 15 28.5 20 28.5 28.5Z" fill="#2DD4BF" stroke={OUTLINE} strokeWidth="1.8" />
        <circle cx="13" cy="19" r="1.6" fill="#FFFFFF" opacity="0.85" />
        <circle cx="21" cy="20.5" r="1.6" fill="#FFFFFF" opacity="0.85" />
      </svg>
    );
  }
  if (itemId === 'glue') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <polygon points="18,4.5 21.5,11 14.5,11" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="11" y="11" width="14" height="18.5" rx="4" fill="#F8FAFC" stroke={OUTLINE} strokeWidth="2" />
        <rect x="13" y="16" width="10" height="8.5" rx="2" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.2" />
        <circle cx="18" cy="20.2" r="2" fill="#FEF08A" />
      </svg>
    );
  }
  if (itemId === 'oil') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="14.5" y="5.5" width="7" height="4.5" rx="1.4" fill="#B45309" stroke={OUTLINE} strokeWidth="1.5" />
        <path d="M14.5 10H21.5L26 18V27.5C26 29.2 24.5 30.5 22.8 30.5H13.2C11.5 30.5 10 29.2 10 27.5V18L14.5 10Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
        <circle cx="18" cy="22" r="4.2" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.2" />
        <circle cx="18" cy="22" r="1.8" fill="#78350F" />
      </svg>
    );
  }
  if (itemId === 'enzymes') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="13" y="6" width="10" height="4" rx="1.4" fill="#78350F" stroke={OUTLINE} strokeWidth="1.5" />
        <path d="M13.5 10H22.5L27 25.5C27.5 28.2 25.5 30.5 22.8 30.5H13.2C10.5 30.5 8.5 28.2 9 25.5L13.5 10Z" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.9" />
        <polygon points="19,14 14.5,21.5 18,21.5 17,27 21.5,19.5 18,19.5" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1" strokeLinejoin="round" />
      </svg>
    );
  }
  if (itemId === 'red_extract' || itemId === 'blue_extract') {
    const isRed = itemId === 'red_extract';
    const main = isRed ? '#EF4444' : '#3B82F6';
    const hi = isRed ? '#FCA5A5' : '#93C5FD';
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="14.5" y="5.5" width="7" height="4" rx="1.4" fill="#92400E" stroke={OUTLINE} strokeWidth="1.5" />
        <polygon points="14.5,9.5 21.5,9.5 27,18 24,30 12,30 9,18" fill={main} stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
        <circle cx="18" cy="21" r="4.2" fill={hi} stroke={OUTLINE} strokeWidth="1.3" />
        <path d="M16 14L20 14" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
      </svg>
    );
  }
  if (itemId === 'glitter') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="12" y="13" width="12" height="17.5" rx="3" fill="#A78BFA" stroke={OUTLINE} strokeWidth="1.9" />
        <rect x="11" y="9" width="14" height="4.5" rx="1.5" fill="#E9D5FF" stroke={OUTLINE} strokeWidth="1.6" />
        <polygon points="18,16 19.6,19.6 23.2,20.5 19.6,21.4 18,25 16.4,21.4 12.8,20.5 16.4,19.6" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1" />
        <circle cx="27" cy="8" r="1.6" fill="#FDE047" />
        <circle cx="9" cy="11" r="1.4" fill="#38BDF8" />
      </svg>
    );
  }
  if (itemId === 'tropical_drink') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M22 12L26.5 5.5" stroke="#FB7185" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="24" cy="12" r="4.2" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.4" />
        <path d="M10.5 12H25.5L23 29.5H13L10.5 12Z" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M12 18H24L22.5 28H13.5Z" fill="#FDE047" opacity="0.7" />
      </svg>
    );
  }
  if (itemId === 'super_smoothie') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M20 11L25.5 4.5" stroke="#22D3EE" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M10.5 14C10.5 9.5 14 7.5 18 7.5C22 7.5 25.5 9.5 25.5 14Z" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.7" />
        <path d="M10 14H26L23.5 30H12.5L10 14Z" fill="#EC4899" stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M11.5 21H24.5L23.2 28.5H12.8Z" fill="#A855F7" />
        <polygon points="18,15.5 19.3,18.2 22.2,18.6 20,20.6 20.6,23.5 18,22 15.4,23.5 16,20.6 13.8,18.6 16.7,18.2" fill="#FEF08A" />
      </svg>
    );
  }
  if (itemId === 'moon_charm') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <circle cx="18" cy="18" r="11" fill="#312E81" stroke="#FDE68A" strokeWidth="2" />
        <path d="M20.5 10.5A7.5 7.5 0 1 0 25 23.8A5.8 5.8 0 1 1 20.5 10.5Z" fill="#FDE68A" stroke={OUTLINE} strokeWidth="1.2" />
        <circle cx="23.5" cy="15" r="1.4" fill="#38BDF8" />
      </svg>
    );
  }
  if (itemId === 'cloud_vial') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="14.5" y="5.5" width="7" height="4" rx="1.4" fill="#94A3B8" stroke={OUTLINE} strokeWidth="1.5" />
        <rect x="10.5" y="9.5" width="15" height="20.5" rx="6" fill="#0284C7" stroke={OUTLINE} strokeWidth="1.9" />
        <path d="M13 22H23.5A2.5 2.5 0 0 0 23.8 17A3.8 3.8 0 0 0 16.5 16A3 3 0 0 0 13 22Z" fill="#F8FAFC" stroke={OUTLINE} strokeWidth="1.2" />
      </svg>
    );
  }
  if (itemId === 'royal_jelly' || itemId === 'star_jelly') {
    const isStar = itemId === 'star_jelly';
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="11" y="6.5" width="14" height="4.5" rx="1.8" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.6" />
        <rect x="8.5" y="11" width="19" height="19" rx="5.5" fill={isStar ? '#D946EF' : '#9333EA'} stroke={OUTLINE} strokeWidth="2" />
        {isStar ? (
          <polygon points="18,14 19.8,18 24,18.5 20.8,21.5 21.6,25.5 18,23.5 14.4,25.5 15.2,21.5 12,18.5 16.2,18" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.1" />
        ) : (
          <polygon points="12.5,22 14,15.5 18,19 22,15.5 23.5,22" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.2" strokeLinejoin="round" />
        )}
      </svg>
    );
  }
  if (itemId === 'bitterberry' || itemId === 'neonberry') {
    const isNeon = itemId === 'neonberry';
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M13 11L18 7L23 11" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
        <polygon
          points="18,9.5 25,13.5 28,21 22.5,29 13.5,29 8,21 11,13.5"
          fill={isNeon ? '#06B6D4' : '#6D28D9'}
          stroke={OUTLINE}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <circle cx="15" cy="18" r="2" fill={isNeon ? '#A5F3FC' : '#C4B5FD'} />
        <circle cx="21" cy="22" r="2.2" fill={isNeon ? '#F0ABFC' : '#DDD6FE'} />
      </svg>
    );
  }
  if (
    itemId === 'soft_wax' ||
    itemId === 'hard_wax' ||
    itemId === 'swirled_wax' ||
    itemId === 'caustic_wax'
  ) {
    const col = UNIFIED_ITEM_DEFS[itemId]?.color ?? '#FDE68A';
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <polygon points="18,7 28,13 28,24 18,30 8,24 8,13" fill={col} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="18,10.5 24.5,14.2 18,18 11.5,14.2" fill="#FFFFFF" opacity="0.45" />
        {itemId === 'swirled_wax' && (
          <path d="M14 21C14 18.5 22 18.5 22 21.5C22 24 16 24.5 16 22" fill="none" stroke="#701A75" strokeWidth="1.8" strokeLinecap="round" />
        )}
        {itemId === 'caustic_wax' && (
          <path d="M18 15V22M18 24.5V25.5" stroke="#FFFBEB" strokeWidth="2.4" strokeLinecap="round" />
        )}
      </svg>
    );
  }
  if (itemId === 'turpentine') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="14.5" y="5" width="7" height="4.5" rx="1.4" fill="#0F766E" stroke={OUTLINE} strokeWidth="1.5" />
        <rect x="9.5" y="9.5" width="17" height="21" rx="4.5" fill="#2DD4BF" stroke={OUTLINE} strokeWidth="2" />
        <polygon points="18,13.5 23,20 18,26.5 13,20" fill="#CCFBF1" stroke={OUTLINE} strokeWidth="1.3" />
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

export const HotbarItemSvgIcon: React.FC<{
  itemId: HotbarAssignableId | 'robo_pass' | 'ant_pass';
  sprinklerId?: SprinklerId | null;
  className?: string;
}> = ({ itemId, sprinklerId, className = 'w-7 h-7' }) => (
  <ItemSvgIcon itemId={itemId} sprinklerId={sprinklerId} className={className} />
);

export const MaskSvgIcon: React.FC<{
  maskId: MaskId;
  className?: string;
}> = ({ maskId, className = 'w-10 h-10' }) => {
  const m = MASK_BY_ID[maskId];
  switch (maskId) {
    case 'honey_mask':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <line x1="15" y1="8" x2="11" y2="3.5" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="25" y1="8" x2="29" y2="3.5" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="11" cy="3.5" r="1.8" fill="#FDE047" stroke={OUTLINE} strokeWidth="1" />
          <circle cx="29" cy="3.5" r="1.8" fill="#FDE047" stroke={OUTLINE} strokeWidth="1" />
          <path d="M8 17C8 10.5 13 7 20 7C27 7 32 10.5 32 17V24.5C32 30.5 26.5 34.5 20 34.5C13.5 34.5 8 30.5 8 24.5Z" fill={m.color} stroke={OUTLINE} strokeWidth="2.1" />
          <circle cx="15" cy="18.5" r="3.8" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="25" cy="18.5" r="3.8" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="20" cy="10.5" r="2.6" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.3" />
          <path d="M15.5 27Q20 30.5 24.5 27" fill="none" stroke={OUTLINE} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'fire_mask':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M12 10L9 3.5L17 8Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M28 10L31 3.5L23 8Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M8 14L14 7.5H26L32 14L30 28L20 35.5L10 28Z" fill={m.color} stroke={OUTLINE} strokeWidth="2.1" strokeLinejoin="round" />
          <polygon points="11,16 18.5,18.5 16.5,22 11.5,20.5" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
          <polygon points="29,16 21.5,18.5 23.5,22 28.5,20.5" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
          <polygon points="20,6 22.5,11 20,14 17.5,11" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.2" />
          <path d="M15 27.5H25" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'bubble_mask':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="21" r="13.5" fill={m.color} fillOpacity="0.86" stroke={OUTLINE} strokeWidth="2.1" />
          <ellipse cx="20" cy="18.5" rx="9.5" ry="5.2" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.5" />
          <path d="M13 17H27" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          <circle cx="11" cy="10" r="2.6" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="29.5" cy="9.5" r="2" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.1" />
          <circle cx="20" cy="29.2" r="2.6" fill="#0F172A" stroke="#7DD3FC" strokeWidth="1.3" />
        </svg>
      );
    case 'gummy_mask':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="11.5" cy="10" r="4.5" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.7" />
          <circle cx="28.5" cy="10" r="4.5" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.7" />
          <rect x="8" y="10.5" width="24" height="24" rx="10" fill={m.color} stroke={OUTLINE} strokeWidth="2.1" />
          <circle cx="15" cy="20" r="3.2" fill="#2DD4BF" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="25" cy="20" r="3.2" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.3" />
          <path d="M16 26.5Q20 29.5 24 26.5" fill="none" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'demon_mask':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M11 12L4.5 3L15.5 8.5Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M29 12L35.5 3L24.5 8.5Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M7.5 13L20 7.5L32.5 13L30.5 27.5L20 36L9.5 27.5Z" fill={m.color} stroke={OUTLINE} strokeWidth="2.1" strokeLinejoin="round" />
          <polygon points="11.5,17 18.5,20 12.5,22" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.1" />
          <polygon points="28.5,17 21.5,20 27.5,22" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.1" />
          <path d="M15 28L17.5 25.5L20 28L22.5 25.5L25 28" fill="none" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'diamond_mask':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <polygon points="20,4 25,9.5 20,14 15,9.5" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.5" />
          <path d="M8.5 14.5L15.5 9.5H24.5L31.5 14.5L29.5 28.5L20 35.5L10.5 28.5Z" fill={m.color} stroke={OUTLINE} strokeWidth="2.1" strokeLinejoin="round" />
          <polygon points="11.5,17.5 18,17.5 17,22 12.5,22" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
          <polygon points="22,17.5 28.5,17.5 27.5,22 23,22" fill={m.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
          <polygon points="20,12 23,16 20,20 17,16" fill="#FFFFFF" opacity="0.7" />
          <path d="M16 27.5H24" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};

export const BootsSvgIcon: React.FC<{
  bootsId: BootsId;
  className?: string;
}> = ({ bootsId, className = 'w-10 h-10' }) => {
  const b = BOOTS_BY_ID[bootsId];
  switch (bootsId) {
    case 'beekeepers_boots':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M11 8H22V23L31 25C32.5 25.5 33.5 27 33.5 29V32H9V10C9 8.9 9.9 8 11 8Z" fill={b.color} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
          <rect x="9" y="8" width="13" height="4.5" rx="1.5" fill={b.accentColor} stroke={OUTLINE} strokeWidth="1.5" />
          <rect x="10" y="19" width="12" height="3" fill={b.accentColor} stroke={OUTLINE} strokeWidth="1.2" />
          <rect x="9" y="29.5" width="24.5" height="3.5" rx="1.5" fill={b.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
        </svg>
      );
    case 'hiking_boots':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M10 10H22V22.5L32 25.5C33.5 26 34 28 34 30V32H8.5V12C8.5 10.9 9.4 10 10 10Z" fill={b.color} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
          <rect x="8.5" y="10" width="13.5" height="4" rx="1.4" fill={b.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M19 16H22.5M19 19H22.5M19 22H23" stroke="#FFFBEB" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8.5 31.5H34M11 33.5H14M17 33.5H20M23 33.5H26M29 33.5H32" stroke={OUTLINE} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'coconut_clogs':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M9 22C9 15.5 14 12.5 21 12.5C27 12.5 32.5 16.5 33.5 24V31.5C33.5 33 32.5 34 30.5 34H10.5C9.4 34 9 33 9 31.5Z" fill="#78350F" stroke={OUTLINE} strokeWidth="2" />
          <ellipse cx="18" cy="18" rx="6" ry="3.5" fill={b.color} stroke={OUTLINE} strokeWidth="1.5" />
          <path d="M14 13L10 8L17 10.5Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="24" cy="21" r="2.6" fill={b.accentColor} stroke={OUTLINE} strokeWidth="1.2" />
          <rect x="9" y="29.5" width="24.5" height="3.5" rx="1.4" fill={b.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
        </svg>
      );
    case 'gummy_boots':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M10.5 7.5H23V22.5L32.5 24.5C34 25 34.5 27 34.5 29V32.5H8.5V9.5C8.5 8.4 9.4 7.5 10.5 7.5Z" fill={b.color} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
          <rect x="8.5" y="7.5" width="14.5" height="4.8" rx="2.2" fill="#2DD4BF" stroke={OUTLINE} strokeWidth="1.5" />
          <rect x="8.5" y="29" width="26" height="4" rx="1.8" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="14.5" cy="17.5" r="1.8" fill="#FFFFFF" opacity="0.8" />
          <circle cx="25" cy="26" r="1.5" fill="#FDE047" />
        </svg>
      );
  }
};

export const BeltSvgIcon: React.FC<{
  beltId: BeltId;
  className?: string;
}> = ({ beltId, className = 'w-10 h-10' }) => {
  const belt = BELT_BY_ID[beltId];
  switch (beltId) {
    case 'mondo_belt':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="15" width="32" height="10" rx="3" fill={belt.color} stroke={OUTLINE} strokeWidth="2" />
          <circle cx="9.5" cy="20" r="1.2" fill="#FEF08A" />
          <circle cx="30.5" cy="20" r="1.2" fill="#FEF08A" />
          <rect x="14" y="12.5" width="12" height="15" rx="3" fill={belt.accentColor} stroke={OUTLINE} strokeWidth="2" />
          <rect x="17.5" y="16" width="5" height="8" rx="1.2" fill={belt.color} stroke={OUTLINE} strokeWidth="1.2" />
        </svg>
      );
    case 'honeycomb_belt':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="15.5" width="32" height="9" rx="2.5" fill={belt.color} stroke={OUTLINE} strokeWidth="2" />
          <polygon points="10,16 13,18 13,22 10,24 7,22 7,18" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.1" />
          <polygon points="30,16 33,18 33,22 30,24 27,22 27,18" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.1" />
          <polygon points="20,10.5 27,14.5 27,25.5 20,29.5 13,25.5 13,14.5" fill={belt.accentColor} stroke={OUTLINE} strokeWidth="2" />
          <polygon points="20,15 23.5,17 23.5,23 20,25 16.5,23 16.5,17" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.2" />
        </svg>
      );
    case 'petal_belt':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="15.5" width="32" height="9" rx="4" fill={belt.color} stroke={OUTLINE} strokeWidth="2" />
          <path d="M6 15.5Q10 12 13 15.5M27 15.5Q30 12 34 15.5" fill="none" stroke="#86EFAC" strokeWidth="1.5" />
          <circle cx="20" cy="14" r="3.6" fill={belt.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="25.5" cy="18.2" r="3.6" fill={belt.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="23.4" cy="24.5" r="3.6" fill={belt.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="16.6" cy="24.5" r="3.6" fill={belt.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="14.5" cy="18.2" r="3.6" fill={belt.accentColor} stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="20" cy="20" r="3.6" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.4" />
        </svg>
      );
    case 'coconut_belt':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="15.5" width="32" height="9" rx="3" fill={belt.color} stroke={OUTLINE} strokeWidth="2" />
          <path d="M7 16L10 24M11 16L14 24M26 16L29 24M30 16L33 24" stroke="#92400E" strokeWidth="1.4" />
          <circle cx="20" cy="20" r="8" fill="#78350F" stroke={OUTLINE} strokeWidth="2" />
          <circle cx="20" cy="20" r="4.8" fill={belt.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
          <path d="M13 12L9 8L16 10.5Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.2" />
        </svg>
      );
  }
};

export const GuardSvgIcon: React.FC<{
  guardId: GuardId;
  className?: string;
}> = ({ guardId, className = 'w-10 h-10' }) => {
  const g = GUARD_BY_ID[guardId];
  const spiked = guardId === 'riley_guard' || guardId === 'crimson_guard';
  const winged = guardId === 'crimson_guard' || guardId === 'cobalt_guard';
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {winged && (
        <>
          <polygon points="6,14 3,7 13,10" fill={g.accentColor} stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="34,14 37,7 27,10" fill={g.accentColor} stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />
        </>
      )}
      <path
        d={spiked ? 'M5 14L11 7L18 9V29C11 28 6 23 5 14Z' : 'M6 15C6 10 11 7 18 8V29C11 29 6 24 6 15Z'}
        fill={g.color}
        stroke={OUTLINE}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d={spiked ? 'M35 14L29 7L22 9V29C29 28 34 23 35 14Z' : 'M34 15C34 10 29 7 22 8V29C29 29 34 24 34 15Z'}
        fill={g.color}
        stroke={OUTLINE}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {spiked ? (
        <>
          <polygon points="12,13 15.5,17.5 12,22 8.5,17.5" fill={g.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
          <polygon points="28,13 31.5,17.5 28,22 24.5,17.5" fill={g.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
        </>
      ) : (
        <>
          <rect x="9" y="12" width="6" height="9" rx="2.5" fill={g.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
          <rect x="25" y="12" width="6" height="9" rx="2.5" fill={g.accentColor} stroke={OUTLINE} strokeWidth="1.3" />
        </>
      )}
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
          <path
            d="M20 8L22 10.8L25.4 10L26.2 13.4L29.5 14.8L28.4 18.2L30.8 20.6L28.4 23L29.5 26.4L26.2 27.6L25.4 30.8L22 29.8L20 32.5L18 29.8L14.6 30.8L13.8 27.6L10.5 26.4L11.6 23L9.2 20.6L11.6 18.2L10.5 14.8L13.8 13.4L14.6 10L18 10.8Z"
            fill={col}
            stroke={OUTLINE}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20.2" r="4.2" fill={acc} stroke={OUTLINE} strokeWidth="1.5" />
        </>
      )}
      {stickerId === 'robot_bee' && (
        <>
          <rect x="10" y="13" width="20" height="15" rx="4" fill={col} stroke={OUTLINE} strokeWidth="1.8" />
          <rect x="18" y="16.5" width="9" height="4.5" rx="1" fill="#0F172A" />
          <circle cx="21" cy="18.8" r="1.3" fill="#22D3EE" />
          <circle cx="25" cy="18.8" r="1.3" fill="#E879F9" />
          <line x1="20" y1="13" x2="20" y2="8.5" stroke={OUTLINE} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="20" cy="8" r="1.8" fill="#FACC15" stroke={OUTLINE} strokeWidth="1" />
        </>
      )}
      {stickerId === 'rainbow_cloud' && (
        <>
          <path d="M11 26A9 9 0 0 1 29 26" fill="none" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M13.5 26A6.5 6.5 0 0 1 26.5 26" fill="none" stroke="#FACC15" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 28.5C9 28.5 7 26.2 7 23.4C7 20.8 9 18.7 11.8 18.4C13 15 16.5 12.8 20.5 12.8C25 12.8 28.8 15.8 29.4 19.6C31.5 20.1 33 21.8 33 24C33 26.5 30.8 28.5 28 28.5H12Z" fill={acc} stroke={OUTLINE} strokeWidth="1.7" />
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
