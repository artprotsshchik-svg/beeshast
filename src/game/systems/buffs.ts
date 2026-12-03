import { BUFF_META } from '../catalog';
import type { ActiveBuffs, BuffHudEntry, BuffId } from '../types';

export const BUFF_IDS: BuffId[] = [
  'haste',
  'focus',
  'melody',
  'honey_mark',
  'pollen_mark',
  'inspire',
  'blue_boost',
  'red_boost',
  'white_boost',
  'berry_red',
  'berry_blue',
  'berry_white',
  'seed_boost',
  'stinger_attack',
  'field_boost',
  'oil_boost',
  'enzymes_boost',
  'red_extract_boost',
  'blue_extract_boost',
  'glue_boost',
  'tropical_boost',
  'gumdrops_boost',
  'cloud_boost',
  'festive_blessing',
  'super_smoothie_boost',
  'red_drive_boost',
  'blue_drive_boost',
  'white_drive_boost',
  'glitched_drive_boost',
  'beesmas_cheer',
];

export function createInitialActiveBuffs(): ActiveBuffs {
  const result = {} as ActiveBuffs;
  for (const id of BUFF_IDS) {
    const meta = BUFF_META[id];
    result[id] = {
      stacks: 0,
      maxStacks: meta.maxStacks,
      until: 0,
      maxDuration: meta.durationSec,
    };
  }
  return result;
}

export function applyBuffStack(
  buffs: ActiveBuffs,
  id: BuffId,
  nowSec: number,
  durationSec = BUFF_META[id].durationSec,
): ActiveBuffs {
  const cur = buffs[id];
  const isActive = cur.until > nowSec && cur.stacks > 0;
  const nextStacks = isActive
    ? Math.min(cur.maxStacks, cur.stacks + 1)
    : 1;
  return {
    ...buffs,
    [id]: {
      ...cur,
      stacks: nextStacks,
      maxDuration: durationSec,
      until: nowSec + durationSec,
    },
  };
}

export function getActiveBuffStacks(
  buffs: ActiveBuffs | undefined,
  id: BuffId,
  nowSec: number,
): number {
  if (!buffs) return 0;
  const entry = buffs[id];
  if (!entry || entry.until <= nowSec || entry.stacks <= 0) return 0;
  return entry.stacks;
}

export function getBuffHudEntries(
  buffs: ActiveBuffs,
  nowSec: number,
): BuffHudEntry[] {
  const list: BuffHudEntry[] = [];
  for (const id of BUFF_IDS) {
    const state = buffs[id];
    const meta = BUFF_META[id];
    const sec = Math.max(0, state.until - nowSec);
    if (sec > 0 && state.stacks > 0) {
      list.push({
        id,
        label: meta.label,
        shortDesc: meta.shortDesc,
        stacks: state.stacks,
        sec,
        maxSec: state.maxDuration,
        color: meta.color,
      });
    }
  }
  return list;
}
