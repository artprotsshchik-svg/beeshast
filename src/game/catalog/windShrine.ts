import type { ItemId, ShrineOfferingDef } from '../types';

// BSS-approx: Храм Ветра на высоком плато за воротами 35 пчёл (рядом с Вершиной горы)
export const WIND_SHRINE_POS = {
  x: -920,
  y: -3280,
  interactRadius: 128,
  requiredBees: 35,
} as const;

export const WIND_SHRINE_REQUIRED_BEES = WIND_SHRINE_POS.requiredBees;
export const WIND_SHRINE_COOLDOWN_SEC = 3600; // 60 минут между пожертвованиями
export const FIELD_WIND_DURATION_SEC = 1800; // 30 минут действия полевых ветров
export const FIELD_WIND_MAX_STACKS = 12; // Максимум стаков ветра на одном поле
export const FIELD_WIND_POLLEN_PER_STACK = 0.15; // +15% пыльцы на поле за 1 стак ветра
export const FIELD_WIND_INSTANT_PER_STACK = 0.025; // +2.5% мгновенной конвертации за стак

// BSS-approx: пороги приручения Ветреной пчелы через Флакон облака
export const WINDY_TAMING_GUARANTEED_FAVOR = 50000;
export const WINDY_TAMING_GUARANTEED_VIALS = 15;

export const SHRINE_OFFERINGS: ShrineOfferingDef[] = [
  // Tier 1 — Базовые ресурсы и ягоды
  {
    itemId: 'treat',
    favorPerUnit: 8,
    maxPerDonation: 100,
    windTier: 1,
    wildWindyChance: 0.04,
    note: 'Увеличивает благосклонность и призывает лёгкий ветер на 1 поле.',
  },
  {
    itemId: 'strawberry',
    favorPerUnit: 25,
    maxPerDonation: 50,
    windTier: 1,
    wildWindyChance: 0.06,
    note: 'Ароматный дар: лёгкие ветра (чаще на красные поля).',
  },
  {
    itemId: 'blueberry',
    favorPerUnit: 25,
    maxPerDonation: 50,
    windTier: 1,
    wildWindyChance: 0.06,
    note: 'Сладкий дар: лёгкие ветра (чаще на синие поля).',
  },
  {
    itemId: 'pineapple',
    favorPerUnit: 25,
    maxPerDonation: 50,
    windTier: 1,
    wildWindyChance: 0.06,
    note: 'Тропический дар: лёгкие ветра (чаще на белые поля).',
  },
  {
    itemId: 'sunflower_seed',
    favorPerUnit: 25,
    maxPerDonation: 50,
    windTier: 1,
    wildWindyChance: 0.06,
    note: 'Семена пробуждают мягкий ветерок и дарят немного мёда.',
  },
  {
    itemId: 'gumdrops',
    favorPerUnit: 40,
    maxPerDonation: 25,
    windTier: 1,
    wildWindyChance: 0.08,
    note: 'Даёт сладкий ветер и +1–2% к благосклонности.',
  },
  {
    itemId: 'bitterberry',
    favorPerUnit: 65,
    maxPerDonation: 15,
    windTier: 1,
    wildWindyChance: 0.09,
    note: 'Бодрящая ягода усиливает потоки ветра.',
  },
  {
    itemId: 'moon_charm',
    favorPerUnit: 75,
    maxPerDonation: 15,
    windTier: 1,
    wildWindyChance: 0.1,
    note: 'Лунный свет пробуждает ночные ветра.',
  },

  // Tier 2 — Крафтовые реагенты и бобы
  {
    itemId: 'royal_jelly',
    favorPerUnit: 120,
    maxPerDonation: 15,
    windTier: 2,
    wildWindyChance: 0.14,
    note: 'Средний ветер на 1–2 поля и шанс мёда/билетов.',
  },
  {
    itemId: 'neonberry',
    favorPerUnit: 180,
    maxPerDonation: 10,
    windTier: 2,
    wildWindyChance: 0.18,
    note: 'Неоновый импульс притягивает 2 поля ветров.',
  },
  {
    itemId: 'oil',
    favorPerUnit: 260,
    maxPerDonation: 10,
    windTier: 2,
    wildWindyChance: 0.22,
    note: 'Гладкое масло даёт устойчивые порывы ветра.',
  },
  {
    itemId: 'enzymes',
    favorPerUnit: 260,
    maxPerDonation: 10,
    windTier: 2,
    wildWindyChance: 0.22,
    note: 'Ускоряет конвертацию и вызывает 2 ветра.',
  },
  {
    itemId: 'red_extract',
    favorPerUnit: 320,
    maxPerDonation: 10,
    windTier: 2,
    wildWindyChance: 0.24,
    note: 'Сильный ветер над красными и смешанными полями.',
  },
  {
    itemId: 'blue_extract',
    favorPerUnit: 320,
    maxPerDonation: 10,
    windTier: 2,
    wildWindyChance: 0.24,
    note: 'Сильный ветер над синими и смешанными полями.',
  },
  {
    itemId: 'glue',
    favorPerUnit: 340,
    maxPerDonation: 10,
    windTier: 2,
    wildWindyChance: 0.24,
    note: 'Вязкая благосклонность и мощные ветра.',
  },
  {
    itemId: 'magic_bean',
    favorPerUnit: 380,
    maxPerDonation: 5,
    windTier: 2,
    wildWindyChance: 0.28,
    note: 'Хороший шанс призвать Дикую Ветреную пчелу!',
  },
  {
    itemId: 'field_dice',
    favorPerUnit: 350,
    maxPerDonation: 5,
    windTier: 2,
    wildWindyChance: 0.25,
    note: 'Меняет потоки ветра сразу на 2 полях.',
  },

  // Tier 3 — Редкие дары и Флакон облака
  {
    itemId: 'cloud_vial',
    favorPerUnit: 2500,
    maxPerDonation: 1,
    windTier: 3,
    wildWindyChance: 0.42,
    note: 'Особый дар! Сильно растит Благосклонность и даёт шанс приручить Ветреную пчелу.',
  },
  {
    itemId: 'glitter',
    favorPerUnit: 800,
    maxPerDonation: 5,
    windTier: 3,
    wildWindyChance: 0.45,
    note: 'Сияющий дар: 2–3 поля сильного ветра и высокий шанс Дикой Ветреной.',
  },
  {
    itemId: 'tropical_drink',
    favorPerUnit: 750,
    maxPerDonation: 5,
    windTier: 3,
    wildWindyChance: 0.35,
    note: 'Мощные ветра для белых полей и мгновенной конвертации.',
  },
  {
    itemId: 'smooth_dice',
    favorPerUnit: 950,
    maxPerDonation: 3,
    windTier: 3,
    wildWindyChance: 0.38,
    note: 'Высокие стаки ветра на 2–3 полях.',
  },
  {
    itemId: 'stinger',
    favorPerUnit: 450,
    maxPerDonation: 10,
    windTier: 3,
    wildWindyChance: 0.36,
    note: 'Острый дар будит бурные ветра.',
  },
  {
    itemId: 'silver_egg',
    favorPerUnit: 1200,
    maxPerDonation: 1,
    windTier: 3,
    wildWindyChance: 0.5,
    note: 'Драгоценное яйцо: 2–3 поля сильного ветра и 50% шанс Дикой Ветреной.',
  },
  {
    itemId: 'red_drive',
    favorPerUnit: 900,
    maxPerDonation: 3,
    windTier: 3,
    wildWindyChance: 0.35,
    note: 'Высокотехнологичный дар: сильный ветер и билеты.',
  },
  {
    itemId: 'blue_drive',
    favorPerUnit: 900,
    maxPerDonation: 3,
    windTier: 3,
    wildWindyChance: 0.35,
    note: 'Высокотехнологичный дар: сильный ветер и билеты.',
  },
  {
    itemId: 'white_drive',
    favorPerUnit: 900,
    maxPerDonation: 3,
    windTier: 3,
    wildWindyChance: 0.35,
    note: 'Высокотехнологичный дар: сильный ветер и билеты.',
  },

  // Tier 4 — Высшие подношения
  {
    itemId: 'star_jelly',
    favorPerUnit: 2200,
    maxPerDonation: 1,
    windTier: 4,
    wildWindyChance: 0.65,
    note: 'Звёздный резонанс: до 3 полей высокого ветра и 65% шанс Дикой Ветреной!',
  },
  {
    itemId: 'loaded_dice',
    favorPerUnit: 2100,
    maxPerDonation: 1,
    windTier: 4,
    wildWindyChance: 0.6,
    note: 'Максимальные стаки ветра на 3 полях!',
  },
  {
    itemId: 'super_smoothie',
    favorPerUnit: 2600,
    maxPerDonation: 1,
    windTier: 4,
    wildWindyChance: 0.65,
    note: 'Элитный коктейль: буря на 3 полях + бонусный лут.',
  },
  {
    itemId: 'swirled_wax',
    favorPerUnit: 2000,
    maxPerDonation: 2,
    windTier: 4,
    wildWindyChance: 0.55,
    note: 'Вихревой воск резонирует с Храмом и призывает бурю.',
  },
  {
    itemId: 'turpentine',
    favorPerUnit: 4500,
    maxPerDonation: 1,
    windTier: 4,
    wildWindyChance: 0.85,
    note: 'Редчайший эликсир: максимальные ветра и 85% шанс Дикой Ветреной.',
  },
  {
    itemId: 'gold_egg',
    favorPerUnit: 2800,
    maxPerDonation: 1,
    windTier: 4,
    wildWindyChance: 0.72,
    note: 'Золотой дар: мощные ветра на 3 поля и богатый отклик духа.',
  },
  {
    itemId: 'diamond_egg',
    favorPerUnit: 4200,
    maxPerDonation: 1,
    windTier: 4,
    wildWindyChance: 0.85,
    note: 'Алмазный дар: штормовые ветра (до ×10–12) и почти гарантированная Ветреная пчела.',
  },
  {
    itemId: 'mythic_egg',
    favorPerUnit: 6500,
    maxPerDonation: 1,
    windTier: 4,
    wildWindyChance: 1.0,
    note: 'Мифическое подношение: максимальные ветра на 3 поля + 100% Дикая Ветреная пчела!',
  },
  {
    itemId: 'star_treat',
    favorPerUnit: 7500,
    maxPerDonation: 1,
    windTier: 4,
    wildWindyChance: 1.0,
    note: 'Величайший дар духу: гигантская Благосклонность и буря на 3 полях.',
  },
  {
    itemId: 'glitched_drive',
    favorPerUnit: 2400,
    maxPerDonation: 1,
    windTier: 4,
    wildWindyChance: 0.7,
    note: 'Аномальный драйв искажает потоки и пробуждает бурю.',
  },
];

export const SHRINE_OFFERING_BY_ID: Partial<Record<ItemId, ShrineOfferingDef>> =
  Object.fromEntries(SHRINE_OFFERINGS.map((o) => [o.itemId, o]));

export const WIND_SHRINE_FAVOR_TITLES = [
  { minFavor: 0, title: 'Тихий шёпот', color: '#94A3B8' },
  { minFavor: 1500, title: 'Лёгкий бриз', color: '#38BDF8' },
  { minFavor: 6000, title: 'Горный порыв', color: '#0EA5E9' },
  { minFavor: 18000, title: 'Друг облаков', color: '#6366F1' },
  { minFavor: 35000, title: 'Голос бури', color: '#A855F7' },
  { minFavor: 50000, title: 'Избранник Ветра', color: '#FACC15' },
] as const;

export const WIND_SHRINE_SPIRIT_QUOTES = {
  low: [
    'Ветер тихо прошелестел в колокольчиках Храма...',
    'Тёплый горный воздух благодарно принял ваш дар.',
  ],
  mid: [
    'Серебристые облака закружились вокруг шпиля Храма!',
    'Потоки небесного ветра устремились вниз к цветущим лугам.',
  ],
  high: [
    'Небеса откликнулись гулким эхом: Храм благословляет ваш рой!',
    'Могучий шторм зазвенел в кристалле — ветра несут пыльцу и мёд!',
  ],
  wild: [
    'Из грозовой тучи вырвалась Дикая Ветреная пчела — спешите на перехват!',
  ],
  tamed: [
    'О, порыв нежности! Сама Ветреная пчела спустилась с облаков и присоединилась к вашему рою!',
  ],
} as const;
