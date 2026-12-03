import {
  FIELDS,
  HONEYSTORM_COOLDOWN_SEC,
  HONEYSTORM_REQUIRED_BEES,
  SPROUT_TIER_BY_ID,
  SPROUT_TIERS,
  STICK_BUG_BASE_HP,
  STICK_BUG_COOLDOWN_SEC,
  STICK_BUG_REQUIRED_BEES,
} from '../catalog';
import type {
  FieldDef,
  GameSaveState,
  ItemId,
  SproutTierDef,
  SproutTierId,
} from '../types';
import { addDirectHoney } from './economy';
import { addInventoryItem } from './items';
import { clampNowMs, getRemainingSeconds, isCooldownReady } from './realtime';

export interface SproutRewardSummary {
  tierId: SproutTierId;
  honey: number;
  treats: number;
  tickets: number;
  items: Array<{ itemId: ItemId; count: number }>;
}

export interface StickBugRewardSummary {
  honey: number;
  treats: number;
  tickets: number;
  rankLabel: string;
  isNewRecord: boolean;
  items: Array<{ itemId: ItemId; count: number }>;
}

export function rollSproutTier(
  rng = Math.random(),
  specialWeightMult = 1,
): SproutTierDef {
  const safeRng = Math.max(0, Math.min(0.999999, rng));
  const weighted = SPROUT_TIERS.map((tier) => ({
    tier,
    weight: tier.id === 'normal' ? tier.weight : tier.weight * Math.max(1, specialWeightMult),
  }));
  const total = weighted.reduce((acc, entry) => acc + entry.weight, 0);
  if (total <= 0) return SPROUT_TIERS[0];

  let cursor = safeRng * total;
  for (const entry of weighted) {
    cursor -= entry.weight;
    if (cursor <= 0) return entry.tier;
  }
  return SPROUT_TIERS[0];
}

export function computeSproutPollenTarget(
  field: FieldDef,
  tierId: SproutTierId,
): number {
  const tier = SPROUT_TIER_BY_ID[tierId] ?? SPROUT_TIERS[0];
  const fieldFactor = Math.pow(Math.max(1, field.pollenMult), 1.35);
  return Math.max(300, Math.round(900 * fieldFactor * tier.pollenMult));
}

export function computeSproutRewards(
  tierId: SproutTierId,
  field: FieldDef,
  rng = Math.random(),
): SproutRewardSummary {
  const tier = SPROUT_TIER_BY_ID[tierId] ?? SPROUT_TIERS[0];
  const fieldFactor = Math.pow(Math.max(1, field.pollenMult), 1.3);
  const honey = Math.max(150, Math.round(280 * fieldFactor * tier.rewardMult));
  const treats = Math.max(3, Math.round(4 * tier.rewardMult));
  const tickets =
    tierId === 'supreme'
      ? 12
      : tierId === 'legendary'
        ? 6
        : tierId === 'epic'
          ? 3
          : tierId === 'rare'
            ? 2
            : 1;

  const fieldBerry: ItemId =
    field.dominantColor === 'red'
      ? 'strawberry'
      : field.dominantColor === 'blue'
        ? 'blueberry'
        : 'pineapple';

  const items: Array<{ itemId: ItemId; count: number }> = [];

  switch (tierId) {
    case 'normal':
      items.push({ itemId: 'royal_jelly', count: 1 });
      items.push({ itemId: fieldBerry, count: 2 });
      items.push({ itemId: 'sunflower_seed', count: 2 });
      break;
    case 'rare':
      items.push({ itemId: 'royal_jelly', count: 2 });
      items.push({ itemId: 'bitterberry', count: 1 });
      items.push({ itemId: 'soft_wax', count: 1 });
      items.push({ itemId: fieldBerry, count: 3 });
      break;
    case 'epic':
      items.push({ itemId: 'royal_jelly', count: 3 });
      items.push({ itemId: 'bitterberry', count: 2 });
      items.push({ itemId: 'magic_bean', count: 1 });
      items.push({ itemId: rng < 0.5 ? 'oil' : 'enzymes', count: 1 });
      break;
    case 'legendary':
      items.push({ itemId: 'royal_jelly', count: 5 });
      items.push({ itemId: 'bitterberry', count: 3 });
      items.push({ itemId: 'neonberry', count: 2 });
      items.push({ itemId: 'magic_bean', count: 1 });
      items.push({ itemId: rng < 0.25 ? 'diamond_egg' : 'gold_egg', count: 1 });
      break;
    case 'supreme':
      items.push({ itemId: 'star_jelly', count: 1 });
      items.push({ itemId: 'royal_jelly', count: 6 });
      items.push({ itemId: 'bitterberry', count: 4 });
      items.push({ itemId: 'neonberry', count: 3 });
      items.push({ itemId: 'magic_bean', count: 2 });
      items.push({ itemId: 'diamond_egg', count: 1 });
      break;
    case 'gummy':
      items.push({ itemId: 'gumdrops', count: 6 });
      items.push({ itemId: 'glue', count: 1 });
      items.push({ itemId: 'royal_jelly', count: 2 });
      items.push({ itemId: 'bitterberry', count: 1 });
      break;
    case 'moon':
      items.push({ itemId: 'moon_charm', count: 5 });
      items.push({ itemId: 'glitter', count: 1 });
      items.push({ itemId: 'royal_jelly', count: 2 });
      items.push({ itemId: 'neonberry', count: 1 });
      break;
  }

  return {
    tierId,
    honey,
    treats,
    tickets,
    items,
  };
}

export function applySproutRewards(
  state: GameSaveState,
  rewards: SproutRewardSummary,
  nowMs = Date.now(),
): GameSaveState {
  let next = addDirectHoney(state, rewards.honey);
  next = addInventoryItem(next, 'treat', rewards.treats);
  next = {
    ...next,
    tickets: next.tickets + rewards.tickets,
    events: {
      ...(next.events ?? {}),
      lastSproutAtMs: clampNowMs(nowMs, next.lastSavedAtMs ?? 0),
    },
  };
  for (const drop of rewards.items) {
    next = addInventoryItem(next, drop.itemId, drop.count);
  }
  return next;
}

export function pickSproutField(
  state: GameSaveState,
  rng = Math.random(),
): FieldDef {
  const unlocked = FIELDS.filter((f) => state.bees.length >= f.requiredBees);
  const pool = unlocked.length > 0 ? unlocked : [FIELDS[0]];
  const idx = Math.min(
    pool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rng)) * pool.length),
  );
  return pool[idx] ?? FIELDS[0];
}

export function getHoneystormCooldownRemainingSec(
  state: GameSaveState,
  nowMs = Date.now(),
): number {
  return getRemainingSeconds(
    state.events?.lastHoneystormAtMs,
    HONEYSTORM_COOLDOWN_SEC,
    nowMs,
  );
}

export function canStartHoneystorm(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; reason?: 'need_bees' | 'cooldown'; remainingSec: number } {
  if (state.bees.length < HONEYSTORM_REQUIRED_BEES) {
    return {
      ok: false,
      reason: 'need_bees',
      remainingSec: getHoneystormCooldownRemainingSec(state, nowMs),
    };
  }
  const remainingSec = getHoneystormCooldownRemainingSec(state, nowMs);
  if (!isCooldownReady(state.events?.lastHoneystormAtMs, HONEYSTORM_COOLDOWN_SEC, nowMs)) {
    return { ok: false, reason: 'cooldown', remainingSec };
  }
  return { ok: true, remainingSec: 0 };
}

export function startHoneystormSave(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; reason?: 'need_bees' | 'cooldown'; state: GameSaveState } {
  const check = canStartHoneystorm(state, nowMs);
  if (!check.ok) {
    return { ok: false, reason: check.reason, state };
  }
  const stamp = clampNowMs(nowMs, state.lastSavedAtMs ?? 0);
  return {
    ok: true,
    state: {
      ...state,
      events: {
        ...(state.events ?? {}),
        lastHoneystormAtMs: stamp,
      },
    },
  };
}

export function getStickBugCooldownRemainingSec(
  state: GameSaveState,
  nowMs = Date.now(),
): number {
  return getRemainingSeconds(
    state.events?.lastStickBugAtMs,
    STICK_BUG_COOLDOWN_SEC,
    nowMs,
  );
}

export function canStartStickBug(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; reason?: 'need_bees' | 'cooldown'; remainingSec: number } {
  if (state.bees.length < STICK_BUG_REQUIRED_BEES) {
    return {
      ok: false,
      reason: 'need_bees',
      remainingSec: getStickBugCooldownRemainingSec(state, nowMs),
    };
  }
  const remainingSec = getStickBugCooldownRemainingSec(state, nowMs);
  if (!isCooldownReady(state.events?.lastStickBugAtMs, STICK_BUG_COOLDOWN_SEC, nowMs)) {
    return { ok: false, reason: 'cooldown', remainingSec };
  }
  return { ok: true, remainingSec: 0 };
}

export function startStickBugSave(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; reason?: 'need_bees' | 'cooldown'; state: GameSaveState } {
  const check = canStartStickBug(state, nowMs);
  if (!check.ok) {
    return { ok: false, reason: check.reason, state };
  }
  const stamp = clampNowMs(nowMs, state.lastSavedAtMs ?? 0);
  return {
    ok: true,
    state: {
      ...state,
      events: {
        ...(state.events ?? {}),
        lastStickBugAtMs: stamp,
      },
    },
  };
}

export function computeStickBugMaxHp(beeCount: number): number {
  const extraBees = Math.max(0, beeCount - 5);
  return Math.round(STICK_BUG_BASE_HP * (1 + extraBees * 0.24));
}

export function computeStickBugRewards(
  totalDamage: number,
  bestPrev: number,
  beeCount: number,
): StickBugRewardSummary {
  const dmg = Math.max(0, Math.round(totalDamage));
  const isNewRecord = dmg > bestPrev;
  const scale = 1 + Math.max(0, beeCount - 5) * 0.08;
  const honey = Math.max(250, Math.round((450 + dmg * 0.85) * scale));
  const treats = Math.max(5, Math.round(8 + dmg / 260));
  const tickets = dmg >= 5000 ? 10 : dmg >= 2500 ? 6 : dmg >= 1000 ? 3 : 2;
  const rankLabel =
    dmg >= 5000
      ? 'Золотой трофей'
      : dmg >= 2500
        ? 'Серебряный трофей'
        : dmg >= 1000
          ? 'Бронзовый трофей'
          : 'Участник испытания';

  const items: Array<{ itemId: ItemId; count: number }> = [
    { itemId: 'bitterberry', count: dmg >= 2500 ? 3 : 1 },
    { itemId: 'soft_wax', count: dmg >= 1500 ? 2 : 1 },
  ];
  if (dmg >= 1200) {
    items.push({ itemId: 'neonberry', count: dmg >= 4000 ? 2 : 1 });
  }
  if (dmg >= 3200) {
    items.push({ itemId: 'star_jelly', count: 1 });
  } else if (dmg >= 1000) {
    items.push({ itemId: 'royal_jelly', count: 2 });
  }

  return {
    honey,
    treats,
    tickets,
    rankLabel,
    isNewRecord,
    items,
  };
}

export function applyStickBugRewards(
  state: GameSaveState,
  totalDamage: number,
  nowMs = Date.now(),
): { state: GameSaveState; summary: StickBugRewardSummary } {
  const prevBest = state.events?.bestStickBugDamage ?? 0;
  const summary = computeStickBugRewards(totalDamage, prevBest, state.bees.length);

  let next = addDirectHoney(state, summary.honey);
  next = addInventoryItem(next, 'treat', summary.treats);
  for (const drop of summary.items) {
    next = addInventoryItem(next, drop.itemId, drop.count);
  }

  const stamp = clampNowMs(nowMs, next.lastSavedAtMs ?? 0);
  next = {
    ...next,
    tickets: next.tickets + summary.tickets,
    events: {
      ...(next.events ?? {}),
      lastStickBugAtMs: stamp,
      bestStickBugDamage: Math.max(prevBest, Math.round(totalDamage)),
    },
  };

  return { state: next, summary };
}
