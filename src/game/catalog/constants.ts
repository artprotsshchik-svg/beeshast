import type { PollenColor } from '../types';

export const INITIAL_HIVE_SLOTS = 5;
export const MAX_HIVE_SLOTS = 50;
export const MAX_BEE_LEVEL = 25;
export const TREAT_COST_HONEY = 10;
export const TREAT_XP_VALUE = 10;
export const STAR_TREAT_COST_HONEY = 15000;

export const TREAT_PACKS = [
  { id: 'treat_10', amount: 10, cost: 100, label: '10 угощений' },
  { id: 'treat_50', amount: 50, cost: 500, label: '50 угощений' },
  { id: 'treat_250', amount: 250, cost: 2500, label: '250 угощений' },
] as const;

export const WORLD_HALF_SIZE = 4320; // 8640x8640 px expanded mountain map
export const HIVE_PLAZA = {
  cx: 0,
  cy: -110,
  halfW: 540,
  halfH: 300,
  hiveX: 0,
  hiveY: -290,
  padX: 0,
  padY: -40,
};

export const POLLEN_COLOR_META: Record<
  PollenColor,
  { label: string; hex: string; softHex: string }
> = {
  white: { label: 'Белая', hex: '#FFFFFF', softHex: '#E5E7EB' },
  blue: { label: 'Синяя', hex: '#60A5FA', softHex: '#3B82F6' },
  red: { label: 'Красная', hex: '#FB7185', softHex: '#EF4444' },
};

export const FIELD_GATES = [5, 10, 15, 25, 35] as const;
