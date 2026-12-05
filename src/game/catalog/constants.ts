import type { PollenColor } from '../types';

export const INITIAL_HIVE_SLOTS = 10;
export const MAX_HIVE_SLOTS = 60;
export const MAX_BEE_LEVEL = 25;
export const TREAT_COST_HONEY = 10;
export const TREAT_XP_VALUE = 10;
export const STAR_TREAT_COST_HONEY = 15000;
export const STAR_TREAT_COST_TICKETS = 175;

export const PLAYER_BASE_SPEED = 270;
export const PLAYER_CLICK_SPEED_MULT = 0.96;
export const PLAYER_SWING_YIELD_MULT = 0.7;

export const BEE_BASE_SPEED = 290;
export const BEE_CONVERT_SPEED_MULT = 0.5;
export const BEE_BASE_ATTACK_COOLDOWN = 1.65;

export const TREAT_PACKS = [
  { id: 'treat_10', amount: 10, cost: 100, label: '10 угощений' },
  { id: 'treat_50', amount: 50, cost: 500, label: '50 угощений' },
  { id: 'treat_250', amount: 250, cost: 2500, label: '250 угощений' },
] as const;

export const WORLD_HALF_SIZE = 5400; // 10800x10800 px expanded mountain map
export const HIVE_PLAZA = {
  cx: 0,
  cy: -120,
  halfW: 280,
  halfH: 250,
  hiveX: 0,
  hiveY: -220,
  padX: 0,
  padY: 30,
};

export const BLENDER_STATION_POS = {
  x: -192,
  y: -26,
  interactRadius: 90,
} as const;

export const POLLEN_COLOR_META: Record<
  PollenColor,
  { label: string; hex: string; softHex: string }
> = {
  white: { label: 'Белая', hex: '#FFFFFF', softHex: '#E5E7EB' },
  blue: { label: 'Синяя', hex: '#60A5FA', softHex: '#3B82F6' },
  red: { label: 'Красная', hex: '#FB7185', softHex: '#EF4444' },
};

export const FIELD_GATES = [5, 10, 15, 25, 35] as const;

// Единая модель множителей пыльцы (K1)
export const POLLEN_COLOR_BOOST_PER_STACK = 0.25;
export const POLLEN_BERRY_BONUS = 0.3;
export const POLLEN_EXTRACT_BONUS = 0.35;
export const POLLEN_TROPICAL_WHITE_BONUS = 0.4;
export const POLLEN_GLUE_WHITE_BONUS = 0.3;
export const POLLEN_COLOR_DRIVE_BONUS = 0.4;

export const POLLEN_MARK_PER_STACK = 0.3;
export const POLLEN_SEED_BOOST_BONUS = 0.15;
export const INSPIRE_POLLEN_MULT = 2.0;
export const INSPIRE_POLLEN_BONUS = INSPIRE_POLLEN_MULT - 1;
export const POLLEN_OIL_BONUS = 0.15;
export const POLLEN_ENZYMES_BONUS = 0.15;
export const POLLEN_GLUE_GLOBAL_BONUS = 0.15;
export const POLLEN_CLOUD_BONUS = 0.2;
export const POLLEN_SUPER_SMOOTHIE_BONUS = 0.35;
export const POLLEN_GLITCHED_DRIVE_BONUS = 0.35;

export const FIELD_BOOST_DEFAULT_MULT = 2.0;

export const POLLEN_COLOR_CATEGORY_CAP = 4.0;
export const POLLEN_MARKS_CATEGORY_CAP = 3.5;
export const POLLEN_FIELD_CATEGORY_CAP = 4.0;
export const POLLEN_BUFF_SOFT_CAP = 7.0;
export const POLLEN_BUFF_OVERALL_CAP = 10.0;

// Баффы передвижения, крита, меток и Вдохновения (K3)
export const HASTE_PLAYER_SPEED_PER_STACK = 0.1;
export const HASTE_PLAYER_SWING_PER_STACK = 0.08;
export const HASTE_BEE_BONUS_PER_STACK = 0.15;
export const HASTE_MAX_STACKS = 10;
export const HASTE_DURATION_SEC = 18;

export const FOCUS_CRIT_CHANCE_PER_STACK = 0.05;
export const CRIT_CHANCE_CAP = 0.75;
export const MELODY_CRIT_POWER_BONUS = 1.0;

export const HONEY_MARK_CONVERT_SPEED_PER_STACK = 0.35;
export const HONEY_MARK_HONEY_BONUS_PER_STACK = 0.25;

export const INSPIRE_DURATION_SEC = 6;
export const INSPIRE_MAX_STACKS = 5;
export const INSPIRE_MAX_DURATION_SEC = INSPIRE_DURATION_SEC * INSPIRE_MAX_STACKS;

// Калибровка экономики и прогрессии (L2)
export const BASE_GATHER_COEFF = 0.32;
export const TOOL_COEFF_PER_POWER = 0.0025;
export const BASE_CONVERT_RATE = 48; // базовый поток мёда (пыльцы/сек)
export const BEE_CONVERT_BASE = 26;
export const BEE_CONVERT_PER_LEVEL = 12;
export const BEE_CONVERT_SWARM_BONUS_PER_BEE = 0.04;
export const HIVE_SLOT_BASE_COST = 500;
export const HIVE_SLOT_COST_SCALE = 1.26;




