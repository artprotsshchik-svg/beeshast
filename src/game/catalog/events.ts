import type {
  BeeMutationKind,
  EggRarityTier,
  ItemId,
  SpecialShopItemDef,
  SproutTierDef,
  SproutTierId,
} from '../types';

export interface BeeMutationMeta {
  kind: BeeMutationKind;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  minPct: number;
  maxPct: number;
}

export const BEE_MUTATION_KINDS: readonly BeeMutationKind[] = [
  'gather',
  'convert',
  'attack',
  'energy',
  'ability',
];

// BSS-approx: 5 классических категорий мутаций пчёл с процентами бонуса
export const BEE_MUTATION_META: Record<BeeMutationKind, BeeMutationMeta> = {
  gather: {
    kind: 'gather',
    label: 'Сбор пыльцы',
    shortLabel: 'Сбор',
    description: 'Увеличивает количество пыльцы, собираемое пчелой за укус.',
    color: '#4ADE80',
    minPct: 12,
    maxPct: 26,
  },
  convert: {
    kind: 'convert',
    label: 'Скорость конвертации',
    shortLabel: 'Конверт.',
    description: 'Ускоряет переработку пыльцы в мёд в улье.',
    color: '#FACC15',
    minPct: 15,
    maxPct: 32,
  },
  attack: {
    kind: 'attack',
    label: 'Атака роя',
    shortLabel: 'Атака',
    description: 'Повышает урон пчелы по мобам, боссам и Палочнику.',
    color: '#FB7185',
    minPct: 15,
    maxPct: 32,
  },
  energy: {
    kind: 'energy',
    label: 'Скорость полёта',
    shortLabel: 'Скорость',
    description: 'Повышает скорость перелётов и отдыха пчелы.',
    color: '#38BDF8',
    minPct: 12,
    maxPct: 25,
  },
  ability: {
    kind: 'ability',
    label: 'Частота способностей',
    shortLabel: 'Способн.',
    description: 'Сокращает перезарядку жетонов способностей пчелы.',
    color: '#C084FC',
    minPct: 10,
    maxPct: 22,
  },
};

export interface JellyTransformConfig {
  id: 'royal_jelly' | 'star_jelly';
  name: string;
  guaranteedGifted: boolean;
  giftedChance: number;
  rarityWeights: Record<EggRarityTier, number>;
}

// BSS-approx: Королевское и Звёздное желе (без common-пчёл)
export const JELLY_TRANSFORM_CONFIG: Record<
  'royal_jelly' | 'star_jelly',
  JellyTransformConfig
> = {
  royal_jelly: {
    id: 'royal_jelly',
    name: 'Королевское желе',
    guaranteedGifted: false,
    giftedChance: 1 / 250,
    rarityWeights: {
      common: 0,
      rare: 64,
      epic: 27,
      legendary: 8,
      mythic: 1,
    },
  },
  star_jelly: {
    id: 'star_jelly',
    name: 'Звёздное желе',
    guaranteedGifted: true,
    giftedChance: 1,
    rarityWeights: {
      common: 0,
      rare: 55,
      epic: 31,
      legendary: 12,
      mythic: 2,
    },
  },
};

export const NEONBERRY_RAD_XP = 15; // BSS-approx
export const BITTERBERRY_XP = 10; // BSS-approx
export const BITTERBERRY_MUTATION_CHANCE = 0.22; // BSS-approx
export const BITTERBERRY_RAD_MUTATION_CHANCE = 0.68; // BSS-approx

// BSS-approx: товары для трансформации, мутаций и запуска ростков
export const SPECIAL_SHOP_ITEMS: SpecialShopItemDef[] = [
  {
    id: 'royal_jelly',
    name: 'Королевское желе',
    description: 'Меняет вид пчелы на редкий, эпический, легендарный или мифический.',
    honeyCost: 850,
    color: '#A855F7',
  },
  {
    id: 'magic_bean',
    name: 'Волшебный боб',
    description: 'Сажает Росток с богатым дождём наград на текущем поле.',
    ticketCost: 5,
    color: '#4ADE80',
  },
  {
    id: 'bitterberry',
    name: 'Горькая ягода',
    description: 'Даёт пчеле шанс получить постоянную мутацию.',
    honeyCost: 1200,
    color: '#7C3AED',
  },
  {
    id: 'neonberry',
    name: 'Неоновая ягода',
    description: 'Делает пчелу радиоактивной (×3 шанс мутации от Горькой ягоды).',
    ticketCost: 4,
    color: '#22D3EE',
  },
  {
    id: 'star_jelly',
    name: 'Звёздное желе',
    description: 'Превращает пчелу в случайный Одарённый (Gifted) вид.',
    ticketCost: 24,
    color: '#E879F9',
  },
];

export const SPECIAL_SHOP_BY_ID: Partial<Record<ItemId, SpecialShopItemDef>> =
  Object.fromEntries(SPECIAL_SHOP_ITEMS.map((item) => [item.id, item]));

export const SPROUT_SPAWN_INTERVAL_SEC = 95; // BSS-approx: авто-росток каждые ~95 сек
export const SPROUT_LIFETIME_SEC = 180; // BSS-approx: 3 минуты на созревание ростка

// BSS-approx: уровни Ростков (как в BSS: Обычный → Высший, Жвачный, Лунный)
export const SPROUT_TIERS: SproutTierDef[] = [
  {
    id: 'normal',
    name: 'Зелёный росток',
    weight: 46,
    pollenMult: 1,
    rewardMult: 1,
    color: '#4ADE80',
    glowColor: 'rgba(74, 222, 128, 0.34)',
  },
  {
    id: 'rare',
    name: 'Редкий росток',
    weight: 23,
    pollenMult: 1.85,
    rewardMult: 1.75,
    color: '#38BDF8',
    glowColor: 'rgba(56, 189, 248, 0.36)',
  },
  {
    id: 'epic',
    name: 'Эпический росток',
    weight: 12,
    pollenMult: 3.1,
    rewardMult: 2.9,
    color: '#FBBF24',
    glowColor: 'rgba(251, 191, 36, 0.38)',
  },
  {
    id: 'legendary',
    name: 'Легендарный росток',
    weight: 5,
    pollenMult: 5.2,
    rewardMult: 5.0,
    color: '#22D3EE',
    glowColor: 'rgba(34, 211, 238, 0.42)',
  },
  {
    id: 'supreme',
    name: 'Высший росток',
    weight: 2,
    pollenMult: 8.5,
    rewardMult: 9.0,
    color: '#E879F9',
    glowColor: 'rgba(232, 121, 249, 0.44)',
  },
  {
    id: 'gummy',
    name: 'Жвачный росток',
    weight: 6,
    pollenMult: 2.4,
    rewardMult: 2.3,
    color: '#F472B6',
    glowColor: 'rgba(244, 114, 182, 0.38)',
  },
  {
    id: 'moon',
    name: 'Лунный росток',
    weight: 6,
    pollenMult: 2.6,
    rewardMult: 2.4,
    color: '#FEF08A',
    glowColor: 'rgba(254, 240, 138, 0.40)',
  },
];

export const SPROUT_TIER_BY_ID: Record<SproutTierId, SproutTierDef> =
  Object.fromEntries(SPROUT_TIERS.map((tier) => [tier.id, tier])) as Record<
    SproutTierId,
    SproutTierDef
  >;

export const HONEYSTORM_REQUIRED_BEES = 5; // BSS-approx
export const HONEYSTORM_COOLDOWN_SEC = 120; // BSS-approx
export const HONEYSTORM_DURATION_SEC = 22; // BSS-approx
export const HONEYSTORM_DROP_INTERVAL_SEC = 0.65; // BSS-approx

export const STICK_BUG_REQUIRED_BEES = 10; // BSS-approx
export const STICK_BUG_COOLDOWN_SEC = 180; // BSS-approx
export const STICK_BUG_DURATION_SEC = 60; // BSS-approx
export const STICK_BUG_BASE_HP = 1800; // BSS-approx
export const STICK_BUG_RELOCATE_INTERVAL_SEC = 16; // BSS-approx
