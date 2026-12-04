import React, { useState } from 'react';
import {
  AMULET_KINDS,
  AMULET_META,
  BEEQUIPS,
  BOSSES,
  BUFF_META,
  FIELDS,
  MOBS,
  PLANTERS,
  STICKERS,
  TOKEN_META,
} from '../game/catalog';
import type {
  AbilityKind,
  BossKind,
  BuffId,
  FieldId,
  MobKind,
  PollenColor,
} from '../game/types';
import {
  AmuletSvgIcon,
  BeequipSvgIcon,
  PlanterSvgIcon,
  StickerSvgIcon,
} from './Icons';

const OUTLINE = '#23170F';

export type DispenserIconKind =
  | 'honeystorm'
  | 'wind_shrine'
  | 'blender'
  | 'ant_pass'
  | 'robo_pass'
  | 'memory_match'
  | 'sprout'
  | 'stick_bug'
  | 'meteor_shower'
  | 'gumdrop_rain';

export type StatIconKind =
  | 'pollen'
  | 'honey'
  | 'attack'
  | 'defense'
  | 'speed'
  | 'crit_chance'
  | 'crit_power'
  | 'convert_rate'
  | 'capacity'
  | 'instant_convert'
  | 'energy'
  | 'ability_rate';

export const DISPENSER_ICON_LIST: Array<{ id: DispenserIconKind; label: string }> = [
  { id: 'honeystorm', label: 'Медовый шторм' },
  { id: 'wind_shrine', label: 'Алтарь Ветра' },
  { id: 'blender', label: 'Блендер' },
  { id: 'ant_pass', label: 'Муравьиный пропуск' },
  { id: 'robo_pass', label: 'Робо-пропуск' },
  { id: 'memory_match', label: 'Memory Match' },
  { id: 'sprout', label: 'Росток' },
  { id: 'stick_bug', label: 'Палочник' },
  { id: 'meteor_shower', label: 'Метеоритный дождь' },
  { id: 'gumdrop_rain', label: 'Дождь гамдропов' },
];

export const STAT_ICON_LIST: Array<{ id: StatIconKind; label: string }> = [
  { id: 'pollen', label: 'Пыльца' },
  { id: 'honey', label: 'Мёд' },
  { id: 'attack', label: 'Атака' },
  { id: 'defense', label: 'Защита' },
  { id: 'speed', label: 'Скорость' },
  { id: 'crit_chance', label: 'Шанс крита' },
  { id: 'crit_power', label: 'Сила крита' },
  { id: 'convert_rate', label: 'Конвертация' },
  { id: 'capacity', label: 'Вместимость' },
  { id: 'instant_convert', label: 'Мгн. конвертация' },
  { id: 'energy', label: 'Энергия' },
  { id: 'ability_rate', label: 'Способности' },
];

export const POLLEN_COLOR_ICON_LIST: Array<{ id: PollenColor | 'mixed'; label: string }> = [
  { id: 'white', label: 'Белая пыльца' },
  { id: 'blue', label: 'Синяя пыльца' },
  { id: 'red', label: 'Красная пыльца' },
  { id: 'mixed', label: 'Смешанная пыльца' },
];

function renderAbilityGlyph(kind: AbilityKind): React.ReactNode {
  switch (kind) {
    case 'haste':
      return (
        <>
          <polygon
            points="17,4 8,16 14,16 11,26 22,13 15.5,13"
            fill="#FACC15"
            stroke={OUTLINE}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M5 10H9M4 14H7" stroke="#FEF9C3" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'focus':
      return (
        <>
          <circle cx="15" cy="15" r="8.5" fill="none" stroke="#A3E635" strokeWidth="2.4" />
          <circle cx="15" cy="15" r="4.5" fill="none" stroke="#ECFCCB" strokeWidth="1.6" />
          <circle cx="15" cy="15" r="2.2" fill="#FDE047" stroke={OUTLINE} strokeWidth="1" />
          <path d="M15 4V8M15 22V26M4 15H8M22 15H26" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'melody':
      return (
        <>
          <path
            d="M12 20V8.5L22 6.5V18"
            fill="none"
            stroke="#F472B6"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="21" r="3.2" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="19.5" cy="19" r="3.2" fill="#F9A8D4" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M12 10.5L22 8.5" stroke="#FDF2F8" strokeWidth="1.3" strokeLinecap="round" />
        </>
      );
    case 'bomb':
      return (
        <>
          <circle cx="14" cy="17.5" r="7.2" fill="#334155" stroke={OUTLINE} strokeWidth="1.8" />
          <rect x="11.5" y="9" width="5" height="3" rx="1" fill="#64748B" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M14.5 9C15.5 6 18.5 5.5 21 7" fill="none" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
          <polygon points="22,4.5 23.2,6.8 25.5,7.2 23.6,8.8 24,11 22,9.8 20,11 20.4,8.8 18.5,7.2 20.8,6.8" fill="#FB923C" stroke="#FEF08A" strokeWidth="0.8" />
          <path d="M10.5 14.5A3.8 3.8 0 0 1 13.8 12.2" fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'honey_mark':
      return (
        <>
          <polygon
            points="15,5 22.5,9.3 22.5,17.8 15,22 7.5,17.8 7.5,9.3"
            fill="#F59E0B"
            stroke={OUTLINE}
            strokeWidth="1.7"
          />
          <path d="M15 9.5C15 9.5 19 14 19 16.5A4 4 0 1 1 11 16.5C11 14 15 9.5 15 9.5Z" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.2" />
        </>
      );
    case 'pollen_mark':
      return (
        <>
          <circle cx="15" cy="8.5" r="3.2" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="21.2" cy="13" r="3.2" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="18.8" cy="20" r="3.2" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="11.2" cy="20" r="3.2" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="8.8" cy="13" r="3.2" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="15" cy="15" r="4" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.4" />
        </>
      );
    case 'inspire':
      return (
        <>
          <polygon
            points="15,4 18,11.5 26,12 19.8,17 22,25 15,20.5 8,25 10.2,17 4,12 12,11.5"
            fill="#FDE047"
            stroke={OUTLINE}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="15" r="2.6" fill="#FFFFFF" />
        </>
      );
    case 'blue_boost':
      return (
        <>
          <polygon points="15,5 23,14 18.5,14 18.5,24 11.5,24 11.5,14 7,14" fill="#3B82F6" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M15 9V20" stroke="#BAE6FD" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'red_boost':
      return (
        <>
          <polygon points="15,5 23,14 18.5,14 18.5,24 11.5,24 11.5,14 7,14" fill="#EF4444" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M15 9V20" stroke="#FECACA" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'white_boost':
      return (
        <>
          <polygon points="15,5 23,14 18.5,14 18.5,24 11.5,24 11.5,14 7,14" fill="#F8FAFC" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M15 9V20" stroke="#CBD5E1" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'tabby_love':
      return (
        <>
          <polygon points="7,12 9.5,5.5 13,10" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.4" />
          <polygon points="23,12 20.5,5.5 17,10" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.4" />
          <path
            d="M15 24.5C15 24.5 6.5 19.2 6.5 13.5A4.4 4.4 0 0 1 15 11.5A4.4 4.4 0 0 1 23.5 13.5C23.5 19.2 15 24.5 15 24.5Z"
            fill="#FB923C"
            stroke={OUTLINE}
            strokeWidth="1.6"
          />
          <path d="M11.5 14Q13 15.5 14.5 14M15.5 14Q17 15.5 18.5 14" stroke="#7C2D12" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </>
      );
    case 'beamstorm':
      return (
        <>
          <polygon points="9,4 16,4 12,26 5,26" fill="#FEF08A" opacity="0.88" stroke={OUTLINE} strokeWidth="1.3" />
          <polygon points="18,4 25,4 21,26 14,26" fill="#FDE047" opacity="0.92" stroke={OUTLINE} strokeWidth="1.3" />
          <circle cx="15" cy="15" r="3.5" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.4" />
        </>
      );
    case 'impale':
      return (
        <>
          <polygon points="8,24 10.5,6 13,24" fill="#F43F5E" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="12.5,24 15.5,4 18.5,24" fill="#FB7185" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="17,24 19.8,7 22.5,24" fill="#E11D48" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
        </>
      );
    case 'gumdrop_barrage':
      return (
        <>
          <path d="M7.5 22C7.5 16.5 9.5 13.5 12.5 13.5C15.5 13.5 17.5 16.5 17.5 22Z" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M13 17C13 11.5 15 8.5 18 8.5C21 8.5 23 11.5 23 17Z" fill="#2DD4BF" stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="11.5" cy="16.5" r="1.1" fill="#FFFFFF" />
          <circle cx="17" cy="11.5" r="1.1" fill="#FFFFFF" />
        </>
      );
    case 'red_pulse':
      return (
        <>
          <circle cx="15" cy="15" r="9.5" fill="none" stroke="#FB7185" strokeWidth="2.2" strokeDasharray="4 2" />
          <circle cx="15" cy="15" r="5.5" fill="#EF4444" stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="15" cy="15" r="2.1" fill="#FEF08A" />
        </>
      );
    case 'blue_pulse':
      return (
        <>
          <circle cx="15" cy="15" r="9.5" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeDasharray="4 2" />
          <circle cx="15" cy="15" r="5.5" fill="#2563EB" stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="15" cy="15" r="2.1" fill="#E0F2FE" />
        </>
      );
    case 'tornado':
      return (
        <>
          <ellipse cx="15" cy="8.5" rx="8.5" ry="2.6" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.3" />
          <ellipse cx="15" cy="13.5" rx="6.2" ry="2.1" fill="#7DD3FC" stroke={OUTLINE} strokeWidth="1.3" />
          <ellipse cx="15" cy="18.5" rx="4.2" ry="1.7" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.2" />
          <path d="M15 20.5L13 25.5" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'festive_gift':
      return (
        <>
          <rect x="7" y="11" width="16" height="13" rx="2" fill="#EF4444" stroke={OUTLINE} strokeWidth="1.5" />
          <rect x="6" y="8.5" width="18" height="4" rx="1.2" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.4" />
          <rect x="13.5" y="8.5" width="3" height="15.5" fill="#FACC15" stroke={OUTLINE} strokeWidth="1" />
          <circle cx="12.5" cy="7" r="2" fill="#FACC15" stroke={OUTLINE} strokeWidth="1" />
          <circle cx="17.5" cy="7" r="2" fill="#FACC15" stroke={OUTLINE} strokeWidth="1" />
        </>
      );
    case 'mind_hack':
      return (
        <>
          <rect x="8" y="8" width="14" height="14" rx="3" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.8" />
          <rect x="11.5" y="11.5" width="7" height="7" rx="1.2" fill="#E879F9" />
          <path d="M11 4.5V8M19 4.5V8M11 22V25.5M19 22V25.5M4.5 11H8M4.5 19H8M22 11H25.5M22 19H25.5" stroke="#22D3EE" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
  }
}

export const AbilityTokenSvgIcon: React.FC<{
  kind: AbilityKind;
  withMedallion?: boolean;
  className?: string;
}> = ({ kind, withMedallion = true, className = 'w-8 h-8' }) => {
  const meta = TOKEN_META[kind];
  if (!withMedallion) {
    return (
      <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
        {renderAbilityGlyph(kind)}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="16" fill="#23140B" stroke={meta.color} strokeWidth="2.4" />
      <circle cx="18" cy="18" r="13.5" fill="#3B2616" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <g transform="translate(3,3)">{renderAbilityGlyph(kind)}</g>
    </svg>
  );
};

export const BuffSvgIcon: React.FC<{
  buffId: BuffId;
  className?: string;
}> = ({ buffId, className = 'w-6 h-6' }) => {
  switch (buffId) {
    case 'haste':
    case 'focus':
    case 'melody':
    case 'honey_mark':
    case 'pollen_mark':
    case 'inspire':
    case 'blue_boost':
    case 'red_boost':
    case 'white_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          {renderAbilityGlyph(buffId)}
        </svg>
      );
    case 'berry_red':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <path d="M10 8L15 5L20 8L17.5 11H12.5Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M8.5 12C8.5 9.5 21.5 9.5 21.5 12C21.5 19.5 17.5 25 15 25C12.5 25 8.5 19.5 8.5 12Z" fill="#FB7185" stroke={OUTLINE} strokeWidth="1.7" />
          <circle cx="12.5" cy="15" r="1" fill="#FEF08A" />
          <circle cx="17.5" cy="15" r="1" fill="#FEF08A" />
          <circle cx="15" cy="19.5" r="1" fill="#FEF08A" />
        </svg>
      );
    case 'berry_blue':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <circle cx="15" cy="16" r="8.5" fill="#3B82F6" stroke={OUTLINE} strokeWidth="1.7" />
          <polygon points="11.5,8 15,6 18.5,8 16.5,10 13.5,10" fill="#1D4ED8" stroke={OUTLINE} strokeWidth="1.3" />
          <path d="M11 13.5A4 4 0 0 1 14 11.5" stroke="#BAE6FD" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'berry_white':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <path d="M10 9L15 4L20 9L17 11H13Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.4" />
          <ellipse cx="15" cy="17.5" rx="6.5" ry="7.8" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M11 14L19 21M19 14L11 21" stroke="#B45309" strokeWidth="1.2" opacity="0.7" />
        </svg>
      );
    case 'seed_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <ellipse cx="15" cy="16" rx="5.5" ry="8.5" fill="#451A03" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M15 9.5V22.5M12 12L12 20M18 12L18 20" stroke="#FDE047" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'stinger_attack':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <polygon points="6,23 19,6 23,10" fill="#F43F5E" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="24,23 11,6 7,10" fill="#FB7185" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="15" cy="15" r="2.8" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.2" />
        </svg>
      );
    case 'field_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <rect x="4" y="6" width="22" height="18" rx="4" fill="#15803D" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M8 19L15 10L22 19" fill="none" stroke="#86EFAC" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="15" cy="17" r="2.5" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.1" />
        </svg>
      );
    case 'oil_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <rect x="12" y="4.5" width="6" height="3.5" rx="1" fill="#B45309" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M12 8L7.5 16.5A7.5 7.5 0 0 0 15 25A7.5 7.5 0 0 0 22.5 16.5L18 8Z" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M11 18.5H19" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'enzymes_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <rect x="11" y="4.5" width="8" height="3" rx="1" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M12 7.5L8 22.5C7.6 24 8.7 25.5 10.2 25.5H19.8C21.3 25.5 22.4 24 22 22.5L18 7.5Z" fill="#FBBF24" stroke={OUTLINE} strokeWidth="1.7" />
          <circle cx="13" cy="19" r="1.7" fill="#FEF9C3" />
          <circle cx="17" cy="15.5" r="1.4" fill="#FEF9C3" />
        </svg>
      );
    case 'red_extract_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <rect x="11.5" y="4.5" width="7" height="3.5" rx="1" fill="#991B1B" stroke={OUTLINE} strokeWidth="1.4" />
          <rect x="8" y="8" width="14" height="17" rx="4" fill="#EF4444" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M15 11.5L18 16.5L15 21L12 16.5Z" fill="#FECACA" stroke={OUTLINE} strokeWidth="1.1" />
        </svg>
      );
    case 'blue_extract_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <rect x="11.5" y="4.5" width="7" height="3.5" rx="1" fill="#1E40AF" stroke={OUTLINE} strokeWidth="1.4" />
          <rect x="8" y="8" width="14" height="17" rx="4" fill="#3B82F6" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M15 11.5C15 11.5 18.5 16 18.5 18.2A3.5 3.5 0 1 1 11.5 18.2C11.5 16 15 11.5 15 11.5Z" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.1" />
        </svg>
      );
    case 'glue_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <polygon points="12.5,8.5 15,4 17.5,8.5" fill="#EC4899" stroke={OUTLINE} strokeWidth="1.4" />
          <rect x="8.5" y="8.5" width="13" height="16.5" rx="3.5" fill="#F9A8D4" stroke={OUTLINE} strokeWidth="1.7" />
          <circle cx="15" cy="17" r="3.6" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
        </svg>
      );
    case 'tropical_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <circle cx="15" cy="17.5" r="8" fill="#92400E" stroke={OUTLINE} strokeWidth="1.7" />
          <ellipse cx="15" cy="13.5" rx="6.5" ry="2.6" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.3" />
          <path d="M17.5 13L21.5 5.5H24" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'gumdrops_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <path d="M6.5 23C6.5 14 10 9 15 9C20 9 23.5 14 23.5 23Z" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.7" />
          <circle cx="12" cy="16" r="1.4" fill="#FFFFFF" />
          <circle cx="17.5" cy="18" r="1.2" fill="#FEF08A" />
        </svg>
      );
    case 'cloud_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <path d="M8.5 19.5H21.5A4 4 0 0 0 22 11.6A5.5 5.5 0 0 0 11.2 10A4.3 4.3 0 0 0 8.5 19.5Z" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M11 22.5L10 25.5M15.5 22.5L14.5 25.5M20 22.5L19 25.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'festive_blessing':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <rect x="6.5" y="10.5" width="17" height="14" rx="2.5" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.6" />
          <rect x="13.2" y="10.5" width="3.6" height="14" fill="#EF4444" stroke={OUTLINE} strokeWidth="1" />
          <polygon points="15,4 16.5,7.2 20,7.5 17.3,9.5 18.2,12.5 15,10.8 11.8,12.5 12.7,9.5 10,7.5 13.5,7.2" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.1" />
        </svg>
      );
    case 'super_smoothie_boost':
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <path d="M9 10H21L19 25H11Z" fill="#EC4899" stroke={OUTLINE} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M9.6 15H20.4L19.6 20H10.4Z" fill="#38BDF8" />
          <ellipse cx="15" cy="10" rx="6" ry="2.2" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M16 10L19.5 4.5" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'red_drive_boost':
    case 'blue_drive_boost':
    case 'white_drive_boost':
    case 'glitched_drive_boost': {
      const col =
        buffId === 'red_drive_boost'
          ? '#EF4444'
          : buffId === 'blue_drive_boost'
            ? '#3B82F6'
            : buffId === 'white_drive_boost'
              ? '#F8FAFC'
              : '#D58CFF';
      return (
        <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
          <rect x="6" y="7" width="18" height="16" rx="3" fill="#1E293B" stroke={col} strokeWidth="2" />
          <rect x="10" y="11" width="10" height="8" rx="1.5" fill={col} stroke={OUTLINE} strokeWidth="1.2" />
          <path d="M10 4.5V7M15 4.5V7M20 4.5V7M10 23V25.5M15 23V25.5M20 23V25.5" stroke={col} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    }
  }
};

export const FieldSvgIcon: React.FC<{
  fieldId: FieldId;
  className?: string;
}> = ({ fieldId, className = 'w-9 h-9' }) => {
  const renderArt = () => {
    switch (fieldId) {
      case 'dandelion':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#4E924A" stroke={OUTLINE} strokeWidth="2" />
            <path d="M14 31V20M26 30V18" stroke="#166534" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="14" cy="16" r="5.5" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="26" cy="14" r="6" fill="#FEF9C3" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="26" cy="14" r="2.2" fill="#FACC15" />
          </>
        );
      case 'sunflower':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#5B9444" stroke={OUTLINE} strokeWidth="2" />
            <path d="M20 33V22" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="20" cy="16" r="8.5" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.6" />
            <circle cx="20" cy="16" r="4.5" fill="#78350F" stroke={OUTLINE} strokeWidth="1.4" />
            <circle cx="18.8" cy="14.8" r="1.1" fill="#FDE68A" />
          </>
        );
      case 'mushroom':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#5B7C3B" stroke={OUTLINE} strokeWidth="2" />
            <rect x="16" y="19" width="8" height="12" rx="2.5" fill="#FEF3C7" stroke={OUTLINE} strokeWidth="1.6" />
            <path d="M8 20C8 11.5 32 11.5 32 20Z" fill="#EF4444" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="15" cy="15.5" r="2" fill="#FFFFFF" />
            <circle cx="23" cy="15" r="2.4" fill="#FFFFFF" />
            <circle cx="20" cy="18" r="1.4" fill="#FFFFFF" />
          </>
        );
      case 'blue_flower':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#458A54" stroke={OUTLINE} strokeWidth="2" />
            <circle cx="20" cy="12" r="4" fill="#60A5FA" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="27" cy="18" r="4" fill="#60A5FA" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="23" cy="26" r="4" fill="#60A5FA" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="13" cy="22" r="4" fill="#60A5FA" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="14" cy="14" r="4" fill="#60A5FA" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="20" cy="19" r="4.2" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.5" />
          </>
        );
      case 'clover':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#3E8B44" stroke={OUTLINE} strokeWidth="2" />
            <circle cx="15" cy="14" r="4.8" fill="#4ADE80" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="25" cy="14" r="4.8" fill="#86EFAC" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="15" cy="23" r="4.8" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="25" cy="23" r="4.8" fill="#4ADE80" stroke={OUTLINE} strokeWidth="1.5" />
            <path d="M20 23V32" stroke="#14532D" strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case 'spider':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#44704E" stroke={OUTLINE} strokeWidth="2" />
            <path d="M6 6L34 34M34 6L6 34M20 5V35M5 20H35" stroke="#E2E8F0" strokeWidth="1.2" opacity="0.7" />
            <circle cx="20" cy="20" r="7.5" fill="none" stroke="#F8FAFC" strokeWidth="1.3" opacity="0.85" />
            <circle cx="20" cy="20" r="3.2" fill="#F8FAFC" stroke={OUTLINE} strokeWidth="1.4" />
          </>
        );
      case 'strawberry':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#5C7C38" stroke={OUTLINE} strokeWidth="2" />
            <path d="M14 11L20 7.5L26 11L22 14H18Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.4" />
            <path d="M12 15C12 12 28 12 28 15C28 24 23 31 20 31C17 31 12 24 12 15Z" fill="#F43F5E" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="17" cy="19" r="1.1" fill="#FEF08A" />
            <circle cx="23" cy="19" r="1.1" fill="#FEF08A" />
            <circle cx="20" cy="24" r="1.1" fill="#FEF08A" />
          </>
        );
      case 'bamboo':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#3E8259" stroke={OUTLINE} strokeWidth="2" />
            <rect x="11" y="7" width="6.5" height="26" rx="2" fill="#84CC16" stroke={OUTLINE} strokeWidth="1.6" />
            <rect x="22" y="9" width="6.5" height="24" rx="2" fill="#4ADE80" stroke={OUTLINE} strokeWidth="1.6" />
            <path d="M11 16H17.5M11 24H17.5M22 18H28.5M22 26H28.5" stroke={OUTLINE} strokeWidth="1.5" />
          </>
        );
      case 'pineapple':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#6D8C34" stroke={OUTLINE} strokeWidth="2" />
            <path d="M14 13L20 6L26 13L23 15H17Z" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.5" />
            <ellipse cx="20" cy="23" rx="7.5" ry="9" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.8" />
            <path d="M15 19L25 27M25 19L15 27" stroke="#B45309" strokeWidth="1.3" />
          </>
        );
      case 'stump':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#376C4E" stroke={OUTLINE} strokeWidth="2" />
            <path d="M10 29L13 15H27L30 29Z" fill="#78350F" stroke={OUTLINE} strokeWidth="1.8" />
            <ellipse cx="20" cy="15" rx="7.2" ry="3.2" fill="#D97706" stroke={OUTLINE} strokeWidth="1.6" />
            <ellipse cx="20" cy="15" rx="3.4" ry="1.4" fill="#FEF3C7" />
          </>
        );
      case 'pumpkin':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#755A2D" stroke={OUTLINE} strokeWidth="2" />
            <rect x="18" y="8" width="4" height="5" rx="1" fill="#166534" stroke={OUTLINE} strokeWidth="1.4" />
            <ellipse cx="20" cy="21" rx="10" ry="8.5" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.8" />
            <ellipse cx="20" cy="21" rx="4.8" ry="8.5" fill="#F97316" stroke={OUTLINE} strokeWidth="1.3" />
          </>
        );
      case 'pine_tree':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#24584C" stroke={OUTLINE} strokeWidth="2" />
            <rect x="17.5" y="25" width="5" height="7" fill="#78350F" stroke={OUTLINE} strokeWidth="1.4" />
            <polygon points="20,6 29,17 11,17" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
            <polygon points="20,13 31,26 9,26" fill="#0EA5E9" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          </>
        );
      case 'cactus':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#678D3D" stroke={OUTLINE} strokeWidth="2" />
            <rect x="17" y="9" width="6" height="23" rx="3" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.7" />
            <path d="M17 21H12.5V14.5" fill="none" stroke="#22C55E" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M23 19H27.5V13" fill="none" stroke="#22C55E" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="20" cy="9" r="2.5" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.2" />
          </>
        );
      case 'rose':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#5B4535" stroke={OUTLINE} strokeWidth="2" />
            <path d="M20 22V32" stroke="#166534" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="20" cy="16" r="8" fill="#E11D48" stroke={OUTLINE} strokeWidth="1.7" />
            <path d="M16 14C16 11.5 24 11.5 24 15.5C24 18.5 18 19.5 17 16.5" fill="none" stroke="#FECDD3" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'coconut':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#6E9A46" stroke={OUTLINE} strokeWidth="2" />
            <circle cx="20" cy="20" r="9.5" fill="#78350F" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="20" cy="20" r="6" fill="#FEF3C7" stroke={OUTLINE} strokeWidth="1.3" />
            <circle cx="20" cy="20" r="2.5" fill="#E2E8F0" />
          </>
        );
      case 'mountain_top':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#4A5F70" stroke={OUTLINE} strokeWidth="2" />
            <polygon points="6,32 19.5,8 34,32" fill="#64748B" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
            <polygon points="19.5,8 25,17.5 21.5,16 19.5,18.5 17,16 14,17.5" fill="#F8FAFC" stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="29" cy="11" r="2.5" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.1" />
          </>
        );
      case 'pepper':
        return (
          <>
            <rect x="3" y="3" width="34" height="34" rx="8" fill="#694732" stroke={OUTLINE} strokeWidth="2" />
            <path d="M21 8C22 6 24.5 6 25 8" fill="none" stroke="#22C55E" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M18 11C23 9.5 27 14 25 22C23.5 28 15 31 12 28C15 26 17 20 15.5 14C15 12 16.5 11.4 18 11Z" fill="#EF4444" stroke={OUTLINE} strokeWidth="1.8" />
            <path d="M20 14.5C21.5 16.5 21 20 19 23" fill="none" stroke="#FCA5A5" strokeWidth="1.5" strokeLinecap="round" />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {renderArt()}
    </svg>
  );
};

export const MobSvgIcon: React.FC<{
  kind: MobKind;
  className?: string;
}> = ({ kind, className = 'w-9 h-9' }) => {
  const renderArt = () => {
    switch (kind) {
      case 'ladybug':
        return (
          <>
            <ellipse cx="20" cy="22" rx="11" ry="10.5" fill="#EF4444" stroke={OUTLINE} strokeWidth="2" />
            <path d="M12 14.5C14 10 26 10 28 14.5Z" fill="#1C1917" stroke={OUTLINE} strokeWidth="1.8" />
            <line x1="20" y1="14.5" x2="20" y2="32.5" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="14.5" cy="20" r="2" fill="#1C1917" />
            <circle cx="25.5" cy="20" r="2" fill="#1C1917" />
            <circle cx="16" cy="26" r="1.7" fill="#1C1917" />
            <circle cx="24" cy="26" r="1.7" fill="#1C1917" />
            <circle cx="17.5" cy="12" r="1.2" fill="#FFFFFF" />
            <circle cx="22.5" cy="12" r="1.2" fill="#FFFFFF" />
          </>
        );
      case 'rhino_beetle':
        return (
          <>
            <ellipse cx="20" cy="22.5" rx="10" ry="10" fill="#3B82F6" stroke={OUTLINE} strokeWidth="2" />
            <path d="M18 13L20 5L22 13Z" fill="#1E293B" stroke={OUTLINE} strokeWidth="1.6" />
            <path d="M12 17H28" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="16.5" cy="15" r="1.5" fill="#BAE6FD" />
            <circle cx="23.5" cy="15" r="1.5" fill="#BAE6FD" />
            <path d="M14 22A5 5 0 0 1 18 19" fill="none" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'spider':
        return (
          <>
            <path d="M12 18L5 12M12 21L4 21M12 24L6 30M28 18L35 12M28 21L36 21M28 24L34 30" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="20" cy="21" r="8.5" fill="#1E293B" stroke={OUTLINE} strokeWidth="2" />
            <circle cx="17" cy="19.5" r="1.8" fill="#F43F5E" />
            <circle cx="23" cy="19.5" r="1.8" fill="#F43F5E" />
            <path d="M16.5 25L18.5 23.5L20 25L21.5 23.5L23.5 25" fill="none" stroke="#F8FAFC" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'mantis':
        return (
          <>
            <path d="M12 22L7 13L13 15M28 22L33 13L27 15" fill="none" stroke="#4ADE80" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="20,10 27,17 22,29 18,29 13,17" fill="#4ADE80" stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
            <circle cx="16" cy="16" r="2.1" fill="#14532D" />
            <circle cx="24" cy="16" r="2.1" fill="#14532D" />
          </>
        );
      case 'scorpion':
        return (
          <>
            <path d="M20 29C27 29 32 23 30 15C29 10 24 8 21 10" fill="none" stroke="#9F1239" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="21,10 18,12 22,13.5" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.2" />
            <ellipse cx="17" cy="24" rx="7" ry="6" fill="#9F1239" stroke={OUTLINE} strokeWidth="1.9" />
            <circle cx="14.5" cy="22.5" r="1.4" fill="#FDE047" />
            <circle cx="19.5" cy="22.5" r="1.4" fill="#FDE047" />
          </>
        );
      case 'werewolf':
        return (
          <>
            <polygon points="10,16 12,6 17,13" fill="#64748B" stroke={OUTLINE} strokeWidth="1.7" />
            <polygon points="30,16 28,6 23,13" fill="#64748B" stroke={OUTLINE} strokeWidth="1.7" />
            <circle cx="20" cy="21" r="10" fill="#64748B" stroke={OUTLINE} strokeWidth="2" />
            <circle cx="16.5" cy="19.5" r="1.8" fill="#F87171" />
            <circle cx="23.5" cy="19.5" r="1.8" fill="#F87171" />
            <polygon points="16,26 18,23.5 20,26 22,23.5 24,26" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1" />
          </>
        );
      case 'ant':
        return (
          <>
            <circle cx="12" cy="23" r="5" fill="#EA580C" stroke={OUTLINE} strokeWidth="1.7" />
            <circle cx="20" cy="20" r="4.5" fill="#F97316" stroke={OUTLINE} strokeWidth="1.7" />
            <circle cx="27.5" cy="17" r="5" fill="#EA580C" stroke={OUTLINE} strokeWidth="1.7" />
            <circle cx="28.5" cy="16" r="1.4" fill="#FEF08A" />
            <path d="M27 12L25 7M30 12L33 8" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
          </>
        );
      case 'cave_monster':
        return (
          <>
            <polygon points="11,14 14,6 18,12" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.5" />
            <polygon points="29,14 26,6 22,12" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.5" />
            <rect x="9" y="12" width="22" height="19" rx="6" fill="#312E81" stroke={OUTLINE} strokeWidth="2" />
            <circle cx="15.5" cy="19.5" r="2.2" fill="#38BDF8" />
            <circle cx="24.5" cy="19.5" r="2.2" fill="#38BDF8" />
            <path d="M14 25.5H26" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'mini_crab':
        return (
          <>
            <circle cx="10" cy="14" r="4" fill="#D97706" stroke={OUTLINE} strokeWidth="1.6" />
            <circle cx="30" cy="14" r="4" fill="#D97706" stroke={OUTLINE} strokeWidth="1.6" />
            <ellipse cx="20" cy="23.5" rx="10.5" ry="7.5" fill="#F59E0B" stroke={OUTLINE} strokeWidth="2" />
            <circle cx="16.5" cy="21" r="1.7" fill="#1C1917" />
            <circle cx="23.5" cy="21" r="1.7" fill="#1C1917" />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {renderArt()}
    </svg>
  );
};

export const BossSvgIcon: React.FC<{
  kind: BossKind;
  className?: string;
}> = ({ kind, className = 'w-10 h-10' }) => {
  const renderArt = () => {
    switch (kind) {
      case 'king_beetle':
        return (
          <>
            <ellipse cx="20" cy="24" rx="11.5" ry="10.5" fill="#1D4ED8" stroke={OUTLINE} strokeWidth="2" />
            <polygon points="12,14 14,6 18,11 20,5 22,11 26,6 28,14" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx="16" cy="21" r="1.9" fill="#FDE047" />
            <circle cx="24" cy="21" r="1.9" fill="#FDE047" />
            <path d="M14 27.5H26" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'tunnel_golem':
        return (
          <>
            <polygon points="9,15 14,5 26,5 31,15 29,34 11,34" fill="#334155" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
            <rect x="13" y="15" width="4.5" height="4.5" rx="1" fill="#38BDF8" />
            <rect x="22.5" y="15" width="4.5" height="4.5" rx="1" fill="#38BDF8" />
            <path d="M15 25L18 22.5L22 25.5L25 23" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'stump_snail':
        return (
          <>
            <ellipse cx="20" cy="30" rx="13" ry="4.5" fill="#A3E635" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="21" cy="19" r="10.5" fill="#10B981" stroke={OUTLINE} strokeWidth="2" />
            <path d="M21 19C21 16 25 16 25 19.5C25 23.5 18 24.5 16.5 20C15 15 21 11.5 26 14" fill="none" stroke="#ECFCCB" strokeWidth="2" strokeLinecap="round" />
            <circle cx="11" cy="24" r="1.6" fill="#1C1917" />
          </>
        );
      case 'commando_chick':
        return (
          <>
            <circle cx="20" cy="23" r="10.5" fill="#FACC15" stroke={OUTLINE} strokeWidth="2" />
            <path d="M10 17C10 9.5 30 9.5 30 17Z" fill="#15803D" stroke={OUTLINE} strokeWidth="1.8" />
            <polygon points="17.5,23 22.5,23 20,27" fill="#FB923C" stroke={OUTLINE} strokeWidth="1.3" />
            <circle cx="16" cy="20" r="1.6" fill="#1C1917" />
            <circle cx="24" cy="20" r="1.6" fill="#1C1917" />
          </>
        );
      case 'coconut_crab':
        return (
          <>
            <circle cx="8" cy="14" r="5" fill="#B45309" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="32" cy="14" r="5" fill="#B45309" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="20" cy="23" r="11" fill="#92400E" stroke={OUTLINE} strokeWidth="2" />
            <ellipse cx="20" cy="23" rx="7" ry="5.5" fill="#FEF3C7" stroke={OUTLINE} strokeWidth="1.4" />
            <circle cx="17" cy="22" r="1.6" fill="#1C1917" />
            <circle cx="23" cy="22" r="1.6" fill="#1C1917" />
          </>
        );
      case 'mondo_chick':
        return (
          <>
            <circle cx="20" cy="23" r="11.5" fill="#FDE047" stroke={OUTLINE} strokeWidth="2" />
            <polygon points="13,12 16,5 20,10 24,5 27,12" fill="#FB7185" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
            <polygon points="17,24 23,24 20,28.5" fill="#F97316" stroke={OUTLINE} strokeWidth="1.4" />
            <circle cx="15.5" cy="19.5" r="1.8" fill="#1C1917" />
            <circle cx="24.5" cy="19.5" r="1.8" fill="#1C1917" />
          </>
        );
      case 'vicious_bee':
        return (
          <>
            <ellipse cx="20" cy="22" rx="11" ry="9" fill="#1E293B" stroke={OUTLINE} strokeWidth="2" />
            <path d="M13 17H27M13 24H27" stroke="#38BDF8" strokeWidth="2.8" />
            <polygon points="14,13 16,6 19,13" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.4" />
            <polygon points="21,13 24,6 26,13" fill="#F43F5E" stroke={OUTLINE} strokeWidth="1.4" />
            <polygon points="15,19 19,21 16,22.5" fill="#22D3EE" />
            <polygon points="25,19 21,21 24,22.5" fill="#22D3EE" />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {renderArt()}
    </svg>
  );
};

export const DispenserSvgIcon: React.FC<{
  kind: DispenserIconKind;
  className?: string;
}> = ({ kind, className = 'w-9 h-9' }) => {
  const renderArt = () => {
    switch (kind) {
      case 'honeystorm':
        return (
          <>
            <path d="M9 21H31A5 5 0 0 0 32 11.2A7 7 0 0 0 18 9A5.5 5.5 0 0 0 9 21Z" fill="#FEF08A" stroke={OUTLINE} strokeWidth="2" />
            <circle cx="14" cy="29" r="3" fill="#FFC83D" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="22" cy="31" r="3" fill="#FFC83D" stroke={OUTLINE} strokeWidth="1.5" />
            <circle cx="28" cy="27" r="2.6" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.4" />
          </>
        );
      case 'wind_shrine':
        return (
          <>
            <path d="M8 33V16C8 10 13.5 6 20 6C26.5 6 32 10 32 16V33H26V17C26 13.5 23.5 11.5 20 11.5C16.5 11.5 14 13.5 14 17V33Z" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="2" />
            <path d="M14 21H25C27 21 27 18 24.5 18M15 26H23" fill="none" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case 'blender':
        return (
          <>
            <rect x="10" y="27" width="20" height="7" rx="2.5" fill="#475569" stroke={OUTLINE} strokeWidth="1.8" />
            <path d="M11.5 10H28.5L26 27H14Z" fill="#38BDF8" fillOpacity="0.82" stroke={OUTLINE} strokeWidth="1.8" />
            <rect x="14" y="6" width="12" height="4" rx="1.5" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.6" />
            <circle cx="20" cy="20" r="3.2" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.2" />
          </>
        );
      case 'ant_pass':
        return (
          <>
            <rect x="6" y="10" width="28" height="20" rx="4" fill="#DC2626" stroke={OUTLINE} strokeWidth="2" />
            <circle cx="20" cy="20" r="5.5" fill="#FEF08A" stroke={OUTLINE} strokeWidth="1.6" />
            <path d="M17.5 20L19.5 22L23 18" fill="none" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'robo_pass':
        return (
          <>
            <rect x="7" y="8" width="26" height="24" rx="4.5" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
            <circle cx="15" cy="18" r="2.5" fill="#38BDF8" />
            <circle cx="25" cy="18" r="2.5" fill="#38BDF8" />
            <path d="M14 25H26" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case 'memory_match':
        return (
          <>
            <rect x="7" y="10" width="14" height="20" rx="3" fill="#4DB8FF" stroke={OUTLINE} strokeWidth="1.8" />
            <rect x="19" y="10" width="14" height="20" rx="3" fill="#FFC83D" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="26" cy="20" r="3.2" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="14" cy="20" r="3.2" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.2" />
          </>
        );
      case 'sprout':
        return (
          <>
            <path d="M20 33V16" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="14" cy="18" rx="6" ry="3.5" fill="#4ADE80" stroke={OUTLINE} strokeWidth="1.6" />
            <ellipse cx="26" cy="16" rx="6" ry="3.5" fill="#22C55E" stroke={OUTLINE} strokeWidth="1.6" />
            <circle cx="20" cy="11" r="4.5" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.6" />
          </>
        );
      case 'stick_bug':
        return (
          <>
            <path d="M20 8V32M13 15L20 19L27 14M13 26L20 23L28 28" fill="none" stroke="#84CC16" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="18" cy="10" r="1.4" fill={OUTLINE} />
            <circle cx="22" cy="10" r="1.4" fill={OUTLINE} />
          </>
        );
      case 'meteor_shower':
        return (
          <>
            <path d="M10 30L28 10" stroke="#D58CFF" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="13" cy="27" r="6" fill="#A855F7" stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="27" cy="11" r="2.8" fill="#FDE047" />
          </>
        );
      case 'gumdrop_rain':
        return (
          <>
            <path d="M8 31C8 24 11 20 14.5 20C18 20 21 24 21 31Z" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.7" />
            <path d="M19 25C19 18 22 14 25.5 14C29 14 32 18 32 25Z" fill="#2DD4BF" stroke={OUTLINE} strokeWidth="1.7" />
            <circle cx="14" cy="12" r="2.5" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.2" />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {renderArt()}
    </svg>
  );
};

export const StatSvgIcon: React.FC<{
  kind: StatIconKind;
  className?: string;
}> = ({ kind, className = 'w-5 h-5' }) => {
  switch (kind) {
    case 'pollen':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="5" fill="#FFC83D" stroke={OUTLINE} strokeWidth="1.6" />
          <circle cx="12" cy="4.5" r="2.2" fill="#FFF4D6" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="19" cy="9.5" r="2.2" fill="#FFF4D6" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="16.5" cy="18" r="2.2" fill="#FFF4D6" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="7.5" cy="18" r="2.2" fill="#FFF4D6" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="5" cy="9.5" r="2.2" fill="#FFF4D6" stroke={OUTLINE} strokeWidth="1.2" />
        </svg>
      );
    case 'honey':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3C12 3 18.5 10.5 18.5 14.5A6.5 6.5 0 1 1 5.5 14.5C5.5 10.5 12 3 12 3Z" fill="#FFC83D" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M9.5 14.5A2.8 2.8 0 0 0 12 18" fill="none" stroke="#FFFBEB" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'attack':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 19L18 6M15 5L19 5L19 9" fill="none" stroke="#FF5A5F" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 19L6 6M9 5L5 5L5 9" fill="none" stroke="#FCA5A5" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'defense':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3L20 6.5V12C20 17 16.5 20.5 12 22C7.5 20.5 4 17 4 12V6.5Z" fill="#3DDC6B" stroke={OUTLINE} strokeWidth="1.7" />
          <path d="M9 12L11 14L15.5 9.5" fill="none" stroke="#0A2413" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'speed':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="14,3 7,13 12,13 10,21 18,10 13,10" fill="#4DB8FF" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'crit_chance':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8" fill="none" stroke="#A3E635" strokeWidth="2.2" />
          <circle cx="12" cy="12" r="3" fill="#FFC83D" stroke={OUTLINE} strokeWidth="1.2" />
        </svg>
      );
    case 'crit_power':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="12,3 14.5,9 21,9.5 16,13.8 17.5,20 12,16.5 6.5,20 8,13.8 3,9.5 9.5,9" fill="#F472B6" stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'convert_rate':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="12,3 19,7 19,15 12,19 5,15 5,7" fill="#F5B731" stroke={OUTLINE} strokeWidth="1.6" />
          <path d="M9 11H15M13 8.5L15.5 11L13 13.5" fill="none" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'capacity':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="7" width="14" height="14" rx="3.5" fill="#92400E" stroke={OUTLINE} strokeWidth="1.7" />
          <rect x="8" y="4" width="8" height="3.5" rx="1.2" fill="#FFC83D" stroke={OUTLINE} strokeWidth="1.4" />
          <path d="M8.5 13H15.5" stroke="#FFF4D6" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'instant_convert':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#FFC83D" stroke={OUTLINE} strokeWidth="1.6" />
          <polygon points="13,6 8.5,13 12,13 11,18 15.5,11 12,11" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1" />
        </svg>
      );
    case 'energy':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="7" width="13" height="10" rx="2" fill="#3DDC6B" stroke={OUTLINE} strokeWidth="1.6" />
          <rect x="18" y="10" width="2.5" height="4" rx="0.8" fill="#FFF4D6" stroke={OUTLINE} strokeWidth="1" />
          <polygon points="12,9 9.5,12.5 11.5,12.5 11,15 14,11.5 12,11.5" fill="#FFF4D6" />
        </svg>
      );
    case 'ability_rate':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" fill="#D58CFF" stroke={OUTLINE} strokeWidth="1.6" />
          <path d="M12 7V12L15.5 14" fill="none" stroke={OUTLINE} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};

export const PollenColorSvgIcon: React.FC<{
  color: PollenColor | 'mixed';
  className?: string;
}> = ({ color, className = 'w-6 h-6' }) => {
  if (color === 'mixed') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="9" cy="10" r="5" fill="#FFF4D6" stroke={OUTLINE} strokeWidth="1.5" />
        <circle cx="15.5" cy="10" r="5" fill="#4DB8FF" stroke={OUTLINE} strokeWidth="1.5" />
        <circle cx="12.2" cy="15.5" r="5" fill="#FF5A5F" stroke={OUTLINE} strokeWidth="1.5" />
      </svg>
    );
  }
  const fill =
    color === 'white' ? '#FFF4D6' : color === 'blue' ? '#4DB8FF' : '#FF5A5F';
  const center =
    color === 'white' ? '#FFC83D' : color === 'blue' ? '#E0F2FE' : '#FEF08A';
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="6.2" r="3" fill={fill} stroke={OUTLINE} strokeWidth="1.4" />
      <circle cx="17.5" cy="10.2" r="3" fill={fill} stroke={OUTLINE} strokeWidth="1.4" />
      <circle cx="15.4" cy="16.5" r="3" fill={fill} stroke={OUTLINE} strokeWidth="1.4" />
      <circle cx="8.6" cy="16.5" r="3" fill={fill} stroke={OUTLINE} strokeWidth="1.4" />
      <circle cx="6.5" cy="10.2" r="3" fill={fill} stroke={OUTLINE} strokeWidth="1.4" />
      <circle cx="12" cy="12" r="3.8" fill={center} stroke={OUTLINE} strokeWidth="1.4" />
    </svg>
  );
};

type GalleryCategory =
  | 'all'
  | 'buffs'
  | 'tokens'
  | 'fields'
  | 'mobs'
  | 'bosses'
  | 'dispensers'
  | 'amulets'
  | 'planters'
  | 'beequips'
  | 'stickers'
  | 'stats'
  | 'pollen';

export const IconGalleryPage: React.FC = () => {
  const [cat, setCat] = useState<GalleryCategory>('all');
  const buffEntries = Object.entries(BUFF_META) as Array<
    [BuffId, (typeof BUFF_META)[BuffId]]
  >;
  const tokenEntries = Object.entries(TOKEN_META) as Array<
    [AbilityKind, (typeof TOKEN_META)[AbilityKind]]
  >;
  const mobEntries = Object.values(MOBS);

  const cats: Array<[GalleryCategory, string]> = [
    ['all', 'Все'],
    ['buffs', `Баффы (${buffEntries.length})`],
    ['tokens', `Жетоны (${tokenEntries.length})`],
    ['fields', `Поля (${FIELDS.length})`],
    ['mobs', `Мобы (${mobEntries.length})`],
    ['bosses', `Боссы (${BOSSES.length})`],
    ['dispensers', `Диспенсеры (${DISPENSER_ICON_LIST.length})`],
    ['amulets', `Амулеты (${AMULET_KINDS.length})`],
    ['planters', `Плантаторы (${PLANTERS.length})`],
    ['beequips', `Биквипы (${BEEQUIPS.length})`],
    ['stickers', `Стикеры (${STICKERS.length})`],
    ['stats', `Статы (${STAT_ICON_LIST.length})`],
    ['pollen', `Цвета пыльцы (${POLLEN_COLOR_ICON_LIST.length})`],
  ];

  const show = (c: GalleryCategory) => cat === 'all' || cat === c;

  return (
    <div
      data-testid="icon-gallery-page"
      className="h-screen w-screen overflow-y-auto ui-scroll bg-[#1D1109] text-[#FFF4D6] p-4 sm:p-6 md:p-8"
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="chunky-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-display font-extrabold uppercase tracking-wider text-[#FFC83D]">
              Dev Icon Showcase · ?icons=1
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#FFF4D6]">
              Галерея иконок «Рой и Мёд»
            </h1>
            <p className="text-sm text-[#CDB68A] mt-1">
              {buffEntries.length} баффов · {tokenEntries.length} жетонов · {FIELDS.length} полей ·{' '}
              {mobEntries.length} мобов · {BOSSES.length} боссов · {DISPENSER_ICON_LIST.length}{' '}
              диспенсеров · {AMULET_KINDS.length} амулетов · {PLANTERS.length} плантаторов ·{' '}
              {BEEQUIPS.length} биквипов · {STICKERS.length} стикеров
            </p>
          </div>
          <a
            href="?"
            className="px-4 py-2 rounded-xl bg-gradient-to-b from-[#FFD85E] to-[#FFC83D] border-2 border-[#8F5300] border-b-4 text-[#1E1108] font-display font-extrabold text-sm hover:brightness-105"
          >
            Вернуться в игру
          </a>
        </header>

        <nav aria-label="Категории иконок" className="flex flex-wrap gap-2">
          {cats.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCat(id)}
              className={`px-3 py-1.5 rounded-xl border-2 text-xs font-display font-bold cursor-pointer transition-colors ${
                cat === id
                  ? 'bg-[#FFC83D] border-[#8F5300] text-[#1E1108]'
                  : 'bg-[#2B1A10] border-[#6E4B2E] text-[#CDB68A] hover:text-[#FFF4D6]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {show('buffs') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Баффы ({buffEntries.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {buffEntries.map(([id, meta]) => (
                <div
                  key={id}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#1C1009] border border-[#6E4B2E] flex items-center justify-center">
                    <BuffSvgIcon buffId={id} className="w-8 h-8" />
                  </div>
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {meta.label}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{id}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('amulets') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Амулеты ({AMULET_KINDS.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
              {AMULET_KINDS.map((kind) => {
                const meta = AMULET_META[kind];
                return (
                  <div
                    key={kind}
                    className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#1C1009] border border-[#6E4B2E] flex items-center justify-center">
                      <AmuletSvgIcon kind={kind} tier={3} className="w-9 h-9" />
                    </div>
                    <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                      {meta.shortName}
                    </div>
                    <div className="text-[11px] font-num text-[#CDB68A]">{kind}</div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {show('planters') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Плантаторы ({PLANTERS.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {PLANTERS.map((pl) => (
                <div
                  key={pl.id}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#1C1009] border border-[#6E4B2E] flex items-center justify-center">
                    <PlanterSvgIcon planterId={pl.id} className="w-10 h-10" />
                  </div>
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {pl.name}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{pl.id}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('beequips') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Биквипы ({BEEQUIPS.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2.5">
              {BEEQUIPS.map((bq) => (
                <div
                  key={bq.id}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#1C1009] border border-[#6E4B2E] flex items-center justify-center">
                    <BeequipSvgIcon beequipId={bq.id} className="w-9 h-9" />
                  </div>
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {bq.name}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{bq.id}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('stickers') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Стикеры ({STICKERS.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {STICKERS.map((st) => (
                <div
                  key={st.id}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <StickerSvgIcon stickerId={st.id} className="w-11 h-11" />
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {st.name}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{st.id}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('tokens') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Жетоны способностей ({tokenEntries.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {tokenEntries.map(([kind, meta]) => (
                <div
                  key={kind}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <AbilityTokenSvgIcon kind={kind} className="w-11 h-11" />
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {meta.label}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{kind}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('fields') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Поля горы ({FIELDS.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {FIELDS.map((field) => (
                <div
                  key={field.id}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <FieldSvgIcon fieldId={field.id} className="w-12 h-12" />
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {field.name}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{field.id}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('mobs') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Мобы ({mobEntries.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {mobEntries.map((mob) => (
                <div
                  key={mob.kind}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#1C1009] border border-[#6E4B2E] flex items-center justify-center">
                    <MobSvgIcon kind={mob.kind} className="w-10 h-10" />
                  </div>
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {mob.name}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{mob.kind}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('bosses') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Боссы ({BOSSES.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 gap-2.5">
              {BOSSES.map((boss) => (
                <div
                  key={boss.kind}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <div className="w-13 h-13 rounded-xl bg-[#1C1009] border border-[#F5B731]/60 flex items-center justify-center">
                    <BossSvgIcon kind={boss.kind} className="w-11 h-11" />
                  </div>
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {boss.name}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{boss.kind}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('dispensers') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Диспенсеры и события ({DISPENSER_ICON_LIST.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {DISPENSER_ICON_LIST.map((item) => (
                <div
                  key={item.id}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#1C1009] border border-[#6E4B2E] flex items-center justify-center">
                    <DispenserSvgIcon kind={item.id} className="w-10 h-10" />
                  </div>
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {item.label}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{item.id}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('stats') && (
          <section className="space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Статы ({STAT_ICON_LIST.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {STAT_ICON_LIST.map((item) => (
                <div
                  key={item.id}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#1C1009] border border-[#6E4B2E] flex items-center justify-center">
                    <StatSvgIcon kind={item.id} className="w-7 h-7" />
                  </div>
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {item.label}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{item.id}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {show('pollen') && (
          <section className="space-y-2.5 pb-6">
            <h2 className="font-display font-extrabold text-lg text-[#FFC83D]">
              Цвета пыльцы ({POLLEN_COLOR_ICON_LIST.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {POLLEN_COLOR_ICON_LIST.map((item) => (
                <div
                  key={item.id}
                  className="chunky-card rounded-xl p-3 flex flex-col items-center text-center gap-2"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#1C1009] border border-[#6E4B2E] flex items-center justify-center">
                    <PollenColorSvgIcon color={item.id} className="w-8 h-8" />
                  </div>
                  <div className="text-xs font-display font-bold text-[#FFF4D6] leading-tight">
                    {item.label}
                  </div>
                  <div className="text-[11px] font-num text-[#CDB68A]">{item.id}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
