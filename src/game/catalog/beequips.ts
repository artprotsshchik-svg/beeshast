import type {
  BeequipDef,
  BeequipId,
  BeequipStatKey,
  WaxItemId,
  WaxShopOfferDef,
} from '../types';

export const MAX_BEEQUIP_LEVEL = 5; // BSS-approx (до 5 уровней воска на биквип)
export const BEEQUIP_WAX_LEVEL_SCALE = 0.25; // +25% к бонусам за каждый уровень воска // BSS-approx
export const MAX_BEEQUIP_STORAGE = 24; // BSS-approx лимит склада биквипов

export const BEEQUIP_ROLL_POOL: Array<{
  key: BeequipStatKey;
  label: string;
  min: number;
  max: number;
}> = [
  { key: 'beeGatherBonus', label: 'сбор пчелы', min: 0.04, max: 0.12 },
  { key: 'beeConvertBonus', label: 'конверт. пчелы', min: 0.04, max: 0.14 },
  { key: 'beeAttackBonus', label: 'урон пчелы', min: 0.05, max: 0.15 },
  { key: 'beeSpeedBonus', label: 'скорость пчелы', min: 0.03, max: 0.1 },
  { key: 'beeAbilityBonus', label: 'жетоны пчелы', min: 0.03, max: 0.1 },
  { key: 'pollenBonus', label: 'пыльца роя', min: 0.02, max: 0.06 },
  { key: 'whitePollenBonus', label: 'белая пыльца', min: 0.03, max: 0.09 },
  { key: 'bluePollenBonus', label: 'синяя пыльца', min: 0.03, max: 0.09 },
  { key: 'redPollenBonus', label: 'красная пыльца', min: 0.03, max: 0.09 },
  { key: 'capacityBonus', label: 'ёмкость рюкзака', min: 0.02, max: 0.07 },
  { key: 'convertBonus', label: 'конвертация', min: 0.03, max: 0.08 },
  { key: 'speedBonus', label: 'бег героя', min: 0.01, max: 0.04 },
  { key: 'attackBonus', label: 'атака роя', min: 0.02, max: 0.07 },
  { key: 'defenseBonus', label: 'защита героя', min: 0.01, max: 0.04 },
  { key: 'critChanceBonus', label: 'крит-шанс', min: 0.01, max: 0.03 },
  { key: 'critPowerBonus', label: 'крит-урон', min: 0.04, max: 0.14 },
];

export const BEEQUIP_STAT_LABEL: Record<BeequipStatKey, string> =
  BEEQUIP_ROLL_POOL.reduce(
    (acc, item) => {
      acc[item.key] = item.label;
      return acc;
    },
    {} as Record<BeequipStatKey, string>,
  );

export const BEEQUIPS: BeequipDef[] = [
  {
    id: 'thimble',
    name: 'Напёрсток',
    description: 'Защитный металлический колпачок: +12% сбора пчелы, +5% вместимости улья и +4% защиты.',
    costHoney: 900, // BSS-approx
    minBeeLevel: 1,
    color: '#94A3B8',
    accentColor: '#E2E8F0',
    beeGatherBonus: 0.12,
    capacityBonus: 0.05,
    defenseBonus: 0.04,
  },
  {
    id: 'sweatband',
    name: 'Спортивная повязка',
    description: 'Ускоряет пчелу на +14% и добавляет +6% к общему сбору пыльцы.',
    costHoney: 2200, // BSS-approx
    minBeeLevel: 2,
    color: '#F97316',
    accentColor: '#FED7AA',
    beeSpeedBonus: 0.14,
    pollenBonus: 0.06,
  },
  {
    id: 'paper_angel',
    name: 'Бумажный ангел',
    description: 'Для белых и нейтральных пчёл: +14% белой пыльцы, +8% конвертации и +12% частоты жетонов.',
    costHoney: 4500, // BSS-approx
    minBeeLevel: 2,
    requiredColor: 'white',
    color: '#F8FAFC',
    accentColor: '#FDE047',
    beeAbilityBonus: 0.12,
    whitePollenBonus: 0.14,
    convertBonus: 0.08,
  },
  {
    id: 'toy_drum',
    name: 'Барабанчик',
    description: 'Боевой ритм: +20% урона пчелы, +5% скорости игрока и +3% крит-шанса.',
    costHoney: 8500, // BSS-approx
    minBeeLevel: 3,
    color: '#EF4444',
    accentColor: '#FDE047',
    beeAttackBonus: 0.2,
    speedBonus: 0.05,
    critChanceBonus: 0.03,
  },
  {
    id: 'smiley_sticker',
    name: 'Смайл-стикер',
    description: 'Золотая наклейка: +22% конвертации этой пчелы, +10% конвертации улья и +8% пыльцы.',
    costHoney: 16000, // BSS-approx
    minBeeLevel: 4,
    color: '#FACC15',
    accentColor: '#FEF9C3',
    beeConvertBonus: 0.22,
    convertBonus: 0.1,
    pollenBonus: 0.08,
  },
  {
    id: 'rose_headband',
    name: 'Ободок розы',
    description: 'Только для красных пчёл: +20% красной пыльцы, +18% урона пчелы и +4% крит-шанса.',
    costHoney: 28000, // BSS-approx
    minBeeLevel: 4,
    requiredColor: 'red',
    color: '#E11D48',
    accentColor: '#FDA4AF',
    beeAttackBonus: 0.18,
    redPollenBonus: 0.2,
    critChanceBonus: 0.04,
  },
  {
    id: 'bubble_light',
    name: 'Пузырьковый фонарь',
    description: 'Только для синих пчёл: +20% синей пыльцы, +16% сбора пчелы и +10% вместимости.',
    costHoney: 28000, // BSS-approx
    minBeeLevel: 4,
    requiredColor: 'blue',
    color: '#0284C7',
    accentColor: '#BAE6FD',
    beeGatherBonus: 0.16,
    bluePollenBonus: 0.2,
    capacityBonus: 0.1,
  },
  {
    id: 'icicle',
    name: 'Сосулька',
    description: 'Элитный талисман для синих пчёл: +26% синей пыльцы, +25% урона пчелы, +12% атаки роя и +25% крит-урона.',
    costHoney: 65000, // BSS-approx
    minBeeLevel: 6,
    requiredColor: 'blue',
    color: '#06B6D4',
    accentColor: '#CFFAFE',
    beeAttackBonus: 0.25,
    bluePollenBonus: 0.26,
    attackBonus: 0.12,
    critPowerBonus: 0.25,
  },
];

export const BEEQUIP_BY_ID: Record<BeequipId, BeequipDef> = BEEQUIPS.reduce(
  (acc, bq) => {
    acc[bq.id] = bq;
    return acc;
  },
  {} as Record<BeequipId, BeequipDef>,
);

export const WAX_SHOP_OFFERS: WaxShopOfferDef[] = [
  {
    itemId: 'soft_wax',
    honeyCost: 650, // BSS-approx
    successChanceLabel: '100% успех',
    effectLabel: '+1 ур. биквипа (безопасно)',
  },
  {
    itemId: 'hard_wax',
    honeyCost: 2200, // BSS-approx
    successChanceLabel: '75% успех',
    effectLabel: '+1 ур. (25% шанс +2 ур.)',
  },
  {
    itemId: 'swirled_wax',
    ticketCost: 4, // BSS-approx
    successChanceLabel: '100% успех',
    effectLabel: '+1 или +2 ур. без риска',
  },
  {
    itemId: 'caustic_wax',
    ticketCost: 6, // BSS-approx
    successChanceLabel: '50% риск',
    effectLabel: '+2 ур. или сброс до Ур.1',
  },
  {
    itemId: 'turpentine',
    ticketCost: 8, // BSS-approx
    successChanceLabel: 'Очистка',
    effectLabel: 'Сброс до Ур.1 + возврат Мягкого воска',
  },
];

export const WAX_OFFER_BY_ID: Record<WaxItemId, WaxShopOfferDef> = WAX_SHOP_OFFERS.reduce(
  (acc, w) => {
    acc[w.itemId] = w;
    return acc;
  },
  {} as Record<WaxItemId, WaxShopOfferDef>,
);
