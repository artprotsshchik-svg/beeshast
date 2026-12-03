import type {
  BlenderRecipeDef,
  BlenderRecipeId,
  FieldId,
  NectarDef,
  NectarKind,
  PlanterDef,
  PlanterId,
} from '../types';

export const MAX_ACTIVE_PLANTERS = 3; // BSS-approx
export const NECTAR_CAP_SEC = 14400; // 4 часа макс. запас каждого нектара (BSS-approx)
export const NECTAR_DECAY_PER_SEC = 1; // 1 сек/сек

export const NECTARS: NectarDef[] = [
  {
    id: 'comforting',
    name: 'Успокаивающий нектар',
    shortName: 'Успок.',
    description: 'До +25% синей пыльцы и +20% скорости конвертации улья.',
    color: '#38BDF8',
    accentColor: '#0284C7',
  },
  {
    id: 'refreshing',
    name: 'Освежающий нектар',
    shortName: 'Освеж.',
    description: 'До +20% синей и красной пыльцы и +10% конвертации.',
    color: '#2DD4BF',
    accentColor: '#0D9488',
  },
  {
    id: 'satisfying',
    name: 'Сытный нектар',
    shortName: 'Сытн.',
    description: 'До +30% белой пыльцы и +15% скорости конвертации улья.',
    color: '#F472B6',
    accentColor: '#DB2777',
  },
  {
    id: 'motivating',
    name: 'Бодрящий нектар',
    shortName: 'Бодр.',
    description: 'До +20% синей, +15% белой пыльцы и +15% общего сбора.',
    color: '#A855F7',
    accentColor: '#7E22CE',
  },
  {
    id: 'invigorating',
    name: 'Живительный нектар',
    shortName: 'Живит.',
    description: 'До +30% красной пыльцы и +25% урона роя по врагам.',
    color: '#FB7185',
    accentColor: '#E11D48',
  },
];

export const NECTAR_BY_ID: Record<NectarKind, NectarDef> = NECTARS.reduce(
  (acc, n) => {
    acc[n.id] = n;
    return acc;
  },
  {} as Record<NectarKind, NectarDef>,
);

export const FIELD_NECTAR_MAP: Record<FieldId, NectarKind> = {
  dandelion: 'comforting',
  blue_flower: 'comforting',
  bamboo: 'comforting',
  pine_tree: 'comforting',
  clover: 'refreshing',
  strawberry: 'refreshing',
  coconut: 'refreshing',
  sunflower: 'satisfying',
  pineapple: 'satisfying',
  pumpkin: 'satisfying',
  mushroom: 'motivating',
  spider: 'motivating',
  stump: 'motivating',
  cactus: 'invigorating',
  rose: 'invigorating',
  mountain_top: 'invigorating',
  pepper: 'invigorating',
};

export const PLANTERS: PlanterDef[] = [
  {
    id: 'paper',
    itemId: 'planter_paper',
    name: 'Бумажный плантатор',
    description: 'Одноразовый дешёвый горшок: быстро созревает и даёт первый нектар.',
    consumable: true,
    costHoney: 1500, // BSS-approx
    durationSec: 90, // BSS-approx (2D ускоренный темп)
    nectarMult: 1.0,
    lootMult: 1.0,
    color: '#F5E6C8',
    accentColor: '#D97706',
  },
  {
    id: 'ticket',
    itemId: 'planter_ticket',
    name: 'Билетный плантатор',
    description: 'Одноразовый особый горшок за билеты: щедро сыплет ресурсы и нектар.',
    consumable: true,
    costHoney: 0,
    costTickets: 6, // BSS-approx
    durationSec: 120,
    nectarMult: 1.25,
    lootMult: 1.4,
    color: '#FEF08A',
    accentColor: '#F59E0B',
  },
  {
    id: 'plastic',
    itemId: 'planter_plastic',
    name: 'Пластиковый плантатор',
    description: 'Многоразовый надёжный плантатор для постоянного фарма нектара.',
    consumable: false,
    costHoney: 4500, // BSS-approx
    durationSec: 150,
    nectarMult: 1.15,
    lootMult: 1.15,
    color: '#38BDF8',
    accentColor: '#0284C7',
  },
  {
    id: 'candy',
    itemId: 'planter_candy',
    name: 'Конфетный плантатор',
    description: 'Многоразовый сладкий горшок: +25% скорости на белых полях и конфеты в луте.',
    consumable: false,
    costHoney: 14000,
    ingredients: { gumdrops: 5 },
    durationSec: 180,
    nectarMult: 1.45,
    lootMult: 1.45,
    bonusColor: 'white',
    color: '#F472B6',
    accentColor: '#DB2777',
  },
  {
    id: 'blue_clay',
    itemId: 'planter_blue_clay',
    name: 'Синий глиняный плантатор',
    description: 'Многоразовый мастер-горшок: +25% скорости на синих полях и много экстрактов.',
    consumable: false,
    costHoney: 32000,
    ingredients: { blue_extract: 2 },
    durationSec: 240,
    nectarMult: 1.75,
    lootMult: 1.75,
    bonusColor: 'blue',
    color: '#3B82F6',
    accentColor: '#1D4ED8',
  },
  {
    id: 'red_clay',
    itemId: 'planter_red_clay',
    name: 'Красный глиняный плантатор',
    description: 'Многоразовый мастер-горшок: +25% скорости на красных полях и редкие ресурсы.',
    consumable: false,
    costHoney: 32000,
    ingredients: { red_extract: 2 },
    durationSec: 240,
    nectarMult: 1.75,
    lootMult: 1.75,
    bonusColor: 'red',
    color: '#EF4444',
    accentColor: '#B91C1C',
  },
];

export const PLANTER_BY_ID: Record<PlanterId, PlanterDef> = PLANTERS.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<PlanterId, PlanterDef>,
);

export const BLENDER_RECIPES: BlenderRecipeDef[] = [
  {
    id: 'craft_oil',
    outputItemId: 'oil',
    outputCount: 1,
    honeyCost: 400,
    durationSec: 18, // BSS-approx
    ingredients: { sunflower_seed: 5, royal_jelly: 1 },
    description: '+20% скорости и +15% сбора на 2 мин, либо ингредиент для снаряжения.',
  },
  {
    id: 'craft_enzymes',
    outputItemId: 'enzymes',
    outputCount: 1,
    honeyCost: 400,
    durationSec: 18, // BSS-approx
    ingredients: { pineapple: 5, royal_jelly: 1 },
    description: '+25% конвертации и +15% сбора на 2 мин.',
  },
  {
    id: 'craft_red_extract',
    outputItemId: 'red_extract',
    outputCount: 1,
    honeyCost: 450,
    durationSec: 20, // BSS-approx
    ingredients: { strawberry: 5, royal_jelly: 1 },
    description: '+35% красной пыльцы на 2 мин, либо материал плантатора.',
  },
  {
    id: 'craft_blue_extract',
    outputItemId: 'blue_extract',
    outputCount: 1,
    honeyCost: 450,
    durationSec: 20, // BSS-approx
    ingredients: { blueberry: 5, royal_jelly: 1 },
    description: '+35% синей пыльцы на 2 мин, либо материал плантатора.',
  },
  {
    id: 'craft_glue',
    outputItemId: 'glue',
    outputCount: 1,
    honeyCost: 600,
    durationSec: 24, // BSS-approx
    ingredients: { gumdrops: 5, royal_jelly: 1 },
    description: '+30% белой пыльцы и +15% сбора на 2 мин.',
  },
  {
    id: 'craft_glitter',
    outputItemId: 'glitter',
    outputCount: 1,
    honeyCost: 1200,
    durationSec: 30, // BSS-approx
    ingredients: { moon_charm: 2, magic_bean: 1 },
    description: 'Усиливает текущее поле на ×2 пыльцы (Бустер поля).',
  },
  {
    id: 'craft_tropical_drink',
    outputItemId: 'tropical_drink',
    outputCount: 1,
    honeyCost: 1500,
    durationSec: 35, // BSS-approx
    ingredients: { oil: 1, enzymes: 1, pineapple: 3 },
    description: '+40% белой пыльцы и +8% шанса крит-сбора на 2 мин.',
  },
  {
    id: 'craft_soft_wax',
    outputItemId: 'soft_wax',
    outputCount: 1,
    honeyCost: 700,
    durationSec: 16, // BSS-approx
    ingredients: { oil: 1, enzymes: 1 },
    description: 'Базовый воск для крафта и улучшения биквипов.',
  },
  {
    id: 'craft_hard_wax',
    outputItemId: 'hard_wax',
    outputCount: 1,
    honeyCost: 1800,
    durationSec: 28, // BSS-approx
    ingredients: { soft_wax: 3, enzymes: 1, oil: 1 },
    description: 'Прочный воск для продвинутых улучшений.',
  },
  {
    id: 'craft_micro_converter',
    outputItemId: 'micro_converter',
    outputCount: 1,
    honeyCost: 650,
    durationSec: 15, // BSS-approx
    ingredients: { moon_charm: 2, sunflower_seed: 2 },
    description: 'Мгновенно превращает весь рюкзак пыльцы в мёд прямо в поле.',
  },
  {
    id: 'craft_moon_charm',
    outputItemId: 'moon_charm',
    outputCount: 2,
    honeyCost: 500,
    durationSec: 14, // BSS-approx
    ingredients: { pineapple: 2, gumdrops: 2 },
    description: 'Лунные талисманы для блёсток и микро-конвертеров.',
  },
  {
    id: 'craft_smooth_dice',
    outputItemId: 'smooth_dice',
    outputCount: 1,
    honeyCost: 2200,
    durationSec: 32, // BSS-approx
    ingredients: { field_dice: 2, soft_wax: 2 },
    description: 'Усиливает сразу 2 случайных открытых поля на ×2.5 пыльцы!',
  },
  {
    id: 'craft_loaded_dice',
    outputItemId: 'loaded_dice',
    outputCount: 1,
    honeyCost: 5500,
    durationSec: 45, // BSS-approx
    ingredients: { smooth_dice: 2, hard_wax: 1, glue: 1 },
    description: 'Усиливает текущее или старшее открытое поле на ×3.0 пыльцы!',
  },
  {
    id: 'craft_super_smoothie',
    outputItemId: 'super_smoothie',
    outputCount: 1,
    honeyCost: 12000,
    durationSec: 75, // BSS-approx
    ingredients: {
      red_extract: 1,
      blue_extract: 1,
      enzymes: 1,
      oil: 1,
      tropical_drink: 1,
    },
    description: 'Супер-смузи: мощнейший эликсир (+35% пыльцы, +40% конверт., +10% крит, +15% бег).',
  },
];

export const BLENDER_RECIPE_BY_ID: Record<BlenderRecipeId, BlenderRecipeDef> =
  BLENDER_RECIPES.reduce(
    (acc, r) => {
      acc[r.id] = r;
      return acc;
    },
    {} as Record<BlenderRecipeId, BlenderRecipeDef>,
  );
