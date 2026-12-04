import { BUFF_META, INSPIRE_MAX_DURATION_SEC } from '../catalog';
import type { ActiveBuffs, BuffHudEntry, BuffId, BuffStackState } from '../types';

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
];

function resolveActiveExpiries(cur: BuffStackState | undefined, nowSec: number): number[] {
  if (!cur) return [];
  if (Array.isArray(cur.expiries)) {
    return cur.expiries.filter((t) => Number.isFinite(t) && t > nowSec).sort((a, b) => a - b);
  }
  if (cur.until > nowSec && cur.stacks > 0) {
    return Array.from({ length: cur.stacks }, () => cur.until);
  }
  return [];
}

export function createInitialActiveBuffs(): ActiveBuffs {
  const result = {} as ActiveBuffs;
  for (const id of BUFF_IDS) {
    const meta = BUFF_META[id];
    result[id] = {
      stacks: 0,
      maxStacks: meta.maxStacks,
      until: 0,
      maxDuration: meta.durationSec,
      expiries: [],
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
  const active = resolveActiveExpiries(cur, nowSec);
  const addSec = Math.max(0, durationSec);
  if (cur.maxStacks <= 0) {
    return buffs;
  }

  // Вдохновение фиксировано ×2; повторный подбор продлевает активную длительность до потолка
  if (id === 'inspire') {
    const baseUntil = active.length > 0 ? active[active.length - 1] : nowSec;
    const maxAllowedUntil = nowSec + Math.max(addSec, INSPIRE_MAX_DURATION_SEC);
    const extendedUntil = Math.min(maxAllowedUntil, baseUntil + addSec);
    return {
      ...buffs,
      [id]: {
        ...cur,
        stacks: 1,
        maxDuration: Math.max(cur.maxDuration, extendedUntil - nowSec),
        until: extendedUntil,
        expiries: [extendedUntil],
      },
    };
  }

  const newExpiry = nowSec + addSec;
  const nextExpiries =
    active.length >= cur.maxStacks
      ? [...active.slice(active.length - cur.maxStacks + 1), newExpiry]
      : [...active, newExpiry];
  nextExpiries.sort((a, b) => a - b);

  const nextUntil = nextExpiries[nextExpiries.length - 1] ?? 0;
  return {
    ...buffs,
    [id]: {
      ...cur,
      stacks: nextExpiries.length,
      maxDuration: Math.max(cur.maxDuration, durationSec),
      until: nextUntil,
      expiries: nextExpiries,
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
  return resolveActiveExpiries(entry, nowSec).length;
}

export function getBuffHudEntries(
  buffs: ActiveBuffs,
  nowSec: number,
): BuffHudEntry[] {
  const list: BuffHudEntry[] = [];
  for (const id of BUFF_IDS) {
    const state = buffs[id];
    const meta = BUFF_META[id];
    const activeExpiries = resolveActiveExpiries(state, nowSec);
    if (activeExpiries.length > 0) {
      const latestUntil = activeExpiries[activeExpiries.length - 1];
      const sec = Math.max(0, latestUntil - nowSec);
      const maxSec = Math.max(meta.durationSec, state.maxDuration, sec);
      list.push({
        id,
        label: meta.label,
        shortDesc: meta.shortDesc,
        stacks: activeExpiries.length,
        sec,
        maxSec,
        color: meta.color,
      });
    }
  }
  return list;
}
