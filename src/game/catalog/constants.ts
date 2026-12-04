import type { PollenColor } from '../types';

export const INITIAL_HIVE_SLOTS = 10;
export const MAX_HIVE_SLOTS = 100;
export const MAX_BEE_LEVEL = 25;
export const TREAT_COST_HONEY = 10;
export const TREAT_XP_VALUE = 10;
export const STAR_TREAT_COST_HONEY = 15000;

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
