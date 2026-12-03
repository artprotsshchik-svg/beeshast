import type {
  AmuletKind,
  KingBeetleAmuletTierDef,
  StarAmuletTierDef,
  StickBugAmuletTierDef,
} from '../types';

export interface AmuletCatalogMeta {
  kind: AmuletKind;
  name: string;
  shortName: string;
  description: string;
  color: string;
  accentColor: string;
}

export const AMULET_META: Record<AmuletKind, AmuletCatalogMeta> = {
  star: {
    kind: 'star',
    name: 'Звёздный амулет',
    shortName: 'Звёздный',
    description:
      'Растёт от числа уникальных Одарённых видов пчёл (3 → 6 → 10 → 14 → 20). Даёт мощнейшие бонусы ко всему рою.',
    color: '#FACC15',
    accentColor: '#FEF08A',
  },
  moon: {
    kind: 'moon',
    name: 'Лунный амулет',
    shortName: 'Лунный',
    description:
      'Куётся и улучшается за Лунные талисманы. Каждый переков повышает потолок вместимости и крутит бонусы.',
    color: '#A78BFA',
    accentColor: '#FDE68A',
  },
  king_beetle: {
    kind: 'king_beetle',
    name: 'Амулет Короля жуков',
    shortName: 'Король жуков',
    description:
      'Трофей за победы над Королём жуков: повышает атаку роя, защиту и скорость конвертации.',
    color: '#3B82F6',
    accentColor: '#FACC15',
  },
  stick_bug: {
    kind: 'stick_bug',
    name: 'Амулет Жука-палочника',
    shortName: 'Жук-палочник',
    description:
      'Ранг зависит от лучшего урона в испытании Жука-палочника: усиливает атаку, красную и синюю пыльцу.',
    color: '#65A30D',
    accentColor: '#BEF264',
  },
};

export const AMULET_KINDS: AmuletKind[] = [
  'star',
  'moon',
  'king_beetle',
  'stick_bug',
];

// BSS-approx: 5 рангов Звёздного амулета (Бронзовый → Высший) адаптированы под 26 видов пчёл
export const STAR_AMULET_TIERS: StarAmuletTierDef[] = [
  {
    tier: 1,
    name: 'Бронзовый звёздный амулет',
    requiredGiftedSpecies: 3,
    honeyCost: 1200,
    color: '#D97706',
    baseBonuses: {
      capacityBonus: 0.15,
      pollenBonus: 0.08,
      convertBonus: 0.15,
      critChanceBonus: 0.02,
    },
  },
  {
    tier: 2,
    name: 'Серебряный звёздный амулет',
    requiredGiftedSpecies: 6,
    honeyCost: 6000,
    color: '#94A3B8',
    baseBonuses: {
      capacityBonus: 0.3,
      pollenBonus: 0.14,
      convertBonus: 0.25,
      critChanceBonus: 0.03,
      instantConvertRatio: 0.03,
    },
  },
  {
    tier: 3,
    name: 'Золотой звёздный амулет',
    requiredGiftedSpecies: 10,
    honeyCost: 25000,
    color: '#FACC15',
    baseBonuses: {
      capacityBonus: 0.5,
      pollenBonus: 0.22,
      convertBonus: 0.4,
      critChanceBonus: 0.05,
      instantConvertRatio: 0.05,
      whitePollenBonus: 0.15,
      bluePollenBonus: 0.15,
      redPollenBonus: 0.15,
    },
  },
  {
    tier: 4,
    name: 'Бриллиантовый звёздный амулет',
    requiredGiftedSpecies: 14,
    honeyCost: 85000,
    color: '#38BDF8',
    baseBonuses: {
      capacityBonus: 0.75,
      pollenBonus: 0.32,
      convertBonus: 0.6,
      critChanceBonus: 0.07,
      instantConvertRatio: 0.08,
      whitePollenBonus: 0.25,
      bluePollenBonus: 0.25,
      redPollenBonus: 0.25,
    },
  },
  {
    tier: 5,
    name: 'Высший звёздный амулет',
    requiredGiftedSpecies: 20,
    honeyCost: 250000,
    color: '#E879F9',
    baseBonuses: {
      capacityBonus: 1.1,
      pollenBonus: 0.45,
      convertBonus: 0.85,
      critChanceBonus: 0.1,
      critPowerBonus: 0.35,
      instantConvertRatio: 0.12,
      whitePollenBonus: 0.35,
      bluePollenBonus: 0.35,
      redPollenBonus: 0.35,
    },
  },
];

// BSS-approx: Лунный амулет крафтится за 5 Лунных талисманов + мёд
export const MOON_AMULET_CHARM_COST = 5;
export const MOON_AMULET_MAX_SCALE_ROLLS = 10;

export function getMoonAmuletHoneyCost(currentRolls: number): number {
  return Math.min(3500, 500 + Math.max(0, currentRolls) * 300);
}

// BSS-approx: Амулет Короля жуков (ранги от числа побед над боссом)
export const KING_BEETLE_AMULET_TIERS: KingBeetleAmuletTierDef[] = [
  {
    tier: 1,
    name: 'Амулет жука (Бронза)',
    requiredKills: 1,
    honeyCost: 1000,
    color: '#3B82F6',
    baseBonuses: {
      attackBonus: 0.12,
      convertBonus: 0.12,
      defenseBonus: 0.05,
    },
  },
  {
    tier: 2,
    name: 'Амулет жука (Серебро)',
    requiredKills: 3,
    honeyCost: 4500,
    color: '#60A5FA',
    baseBonuses: {
      attackBonus: 0.2,
      convertBonus: 0.22,
      defenseBonus: 0.08,
      pollenBonus: 0.08,
    },
  },
  {
    tier: 3,
    name: 'Амулет жука (Золото)',
    requiredKills: 6,
    honeyCost: 16000,
    color: '#FACC15',
    baseBonuses: {
      attackBonus: 0.3,
      convertBonus: 0.32,
      defenseBonus: 0.11,
      pollenBonus: 0.14,
    },
  },
  {
    tier: 4,
    name: 'Королевский амулет жука',
    requiredKills: 10,
    honeyCost: 42000,
    color: '#A855F7',
    baseBonuses: {
      attackBonus: 0.42,
      convertBonus: 0.45,
      defenseBonus: 0.14,
      pollenBonus: 0.22,
    },
  },
];

// BSS-approx: Амулет Жука-палочника (ранги по лучшему урону за испытание)
export const STICK_BUG_AMULET_TIERS: StickBugAmuletTierDef[] = [
  {
    tier: 1,
    name: 'Бронзовый амулет Палочника',
    requiredBestDamage: 1500,
    honeyCost: 800,
    color: '#84CC16',
    baseBonuses: {
      convertBonus: 0.15,
      attackBonus: 0.1,
      redPollenBonus: 0.1,
      bluePollenBonus: 0.1,
    },
  },
  {
    tier: 2,
    name: 'Серебряный амулет Палочника',
    requiredBestDamage: 3000,
    honeyCost: 3500,
    color: '#65A30D',
    baseBonuses: {
      convertBonus: 0.25,
      attackBonus: 0.18,
      redPollenBonus: 0.18,
      bluePollenBonus: 0.18,
      defenseBonus: 0.06,
    },
  },
  {
    tier: 3,
    name: 'Золотой амулет Палочника',
    requiredBestDamage: 6500,
    honeyCost: 14000,
    color: '#EAB308',
    baseBonuses: {
      convertBonus: 0.4,
      attackBonus: 0.28,
      redPollenBonus: 0.28,
      bluePollenBonus: 0.28,
      defenseBonus: 0.1,
      critChanceBonus: 0.04,
    },
  },
  {
    tier: 4,
    name: 'Алмазный амулет Палочника',
    requiredBestDamage: 12000,
    honeyCost: 45000,
    color: '#22D3EE',
    baseBonuses: {
      convertBonus: 0.6,
      attackBonus: 0.42,
      redPollenBonus: 0.38,
      bluePollenBonus: 0.38,
      defenseBonus: 0.14,
      critChanceBonus: 0.07,
      instantConvertRatio: 0.05,
    },
  },
];
