import {
  BEESMAS_GIFT_COOLDOWN_SEC,
  BEE_SPECIES,
  FIELDS,
  GUMDROP_RAIN_COOLDOWN_SEC,
  GUMDROP_RAIN_REQUIRED_BEES,
  HONEYSTORM_COOLDOWN_SEC,
  HONEYSTORM_REQUIRED_BEES,
  METEOR_SHOWER_COOLDOWN_SEC,
  METEOR_SHOWER_REQUIRED_BEES,
  MONDO_CHICK_SCHEDULER_SEC,
  SPROUT_SPAWN_INTERVAL_SEC,
  SPROUT_TIER_BY_ID,
  SPROUT_TIERS,
  STICK_BUG_BASE_HP,
  STICK_BUG_COOLDOWN_SEC,
  STICK_BUG_REQUIRED_BEES,
  WINDY_WILD_SCHEDULER_SEC,
} from '../catalog';
import type {
  FieldDef,
  GameSaveState,
  ItemId,
  ScheduledEventStatus,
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

export function hasMythicOrGreaterEventAccess(state: GameSaveState): boolean {
  return (
    state.bees.length >= METEOR_SHOWER_REQUIRED_BEES ||
    state.bees.some((b) => BEE_SPECIES[b.speciesId]?.rarity === 'mythic')
  );
}

export function getMeteorShowerCooldownRemainingSec(
  state: GameSaveState,
  nowMs = Date.now(),
): number {
  return getRemainingSeconds(
    state.events?.lastMeteorShowerAtMs,
    METEOR_SHOWER_COOLDOWN_SEC,
    nowMs,
  );
}

export function canStartMeteorShower(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; reason?: 'need_bees' | 'cooldown'; remainingSec: number } {
  const remainingSec = getMeteorShowerCooldownRemainingSec(state, nowMs);
  if (!hasMythicOrGreaterEventAccess(state)) {
    return { ok: false, reason: 'need_bees', remainingSec };
  }
  if (!isCooldownReady(state.events?.lastMeteorShowerAtMs, METEOR_SHOWER_COOLDOWN_SEC, nowMs)) {
    return { ok: false, reason: 'cooldown', remainingSec };
  }
  return { ok: true, remainingSec: 0 };
}

export function startMeteorShowerSave(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; reason?: 'need_bees' | 'cooldown'; state: GameSaveState } {
  const check = canStartMeteorShower(state, nowMs);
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
        lastMeteorShowerAtMs: stamp,
      },
    },
  };
}

export interface MeteorDropReward {
  honey: number;
  treats: number;
  tickets: number;
  itemId?: ItemId;
  itemCount?: number;
}

export function computeMeteorDropReward(
  beeCount: number,
  rng = Math.random(),
): MeteorDropReward {
  const safeRng = Math.max(0, Math.min(0.999999, rng));
  const scale = 1 + Math.max(0, beeCount - 5) * 0.14;
  const honey = Math.round((85 + safeRng * 95) * scale);
  const treats = safeRng > 0.4 ? 2 : 1;
  const tickets = safeRng > 0.84 ? 1 : 0;

  let itemId: ItemId | undefined;
  let itemCount: number | undefined;
  if (safeRng > 0.96) {
    itemId = 'star_jelly';
    itemCount = 1;
  } else if (safeRng > 0.88) {
    itemId = 'gold_egg';
    itemCount = 1;
  } else if (safeRng > 0.7) {
    itemId = 'moon_charm';
    itemCount = 2;
  } else if (safeRng > 0.5) {
    itemId = 'bitterberry';
    itemCount = 1;
  } else if (safeRng > 0.34) {
    itemId = 'neonberry';
    itemCount = 1;
  }

  return { honey, treats, tickets, itemId, itemCount };
}

export function getGumdropRainCooldownRemainingSec(
  state: GameSaveState,
  nowMs = Date.now(),
): number {
  return getRemainingSeconds(
    state.events?.lastGumdropRainAtMs,
    GUMDROP_RAIN_COOLDOWN_SEC,
    nowMs,
  );
}

export function canStartGumdropRain(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; reason?: 'need_bees' | 'cooldown'; remainingSec: number } {
  const remainingSec = getGumdropRainCooldownRemainingSec(state, nowMs);
  if (state.bees.length < GUMDROP_RAIN_REQUIRED_BEES) {
    return { ok: false, reason: 'need_bees', remainingSec };
  }
  if (!isCooldownReady(state.events?.lastGumdropRainAtMs, GUMDROP_RAIN_COOLDOWN_SEC, nowMs)) {
    return { ok: false, reason: 'cooldown', remainingSec };
  }
  return { ok: true, remainingSec: 0 };
}

export function startGumdropRainSave(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; reason?: 'need_bees' | 'cooldown'; state: GameSaveState } {
  const check = canStartGumdropRain(state, nowMs);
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
        lastGumdropRainAtMs: stamp,
      },
    },
  };
}

export function computeGumdropDropReward(
  beeCount: number,
  rng = Math.random(),
): { honey: number; gumdrops: number; glue: number } {
  const safeRng = Math.max(0, Math.min(0.999999, rng));
  const scale = 1 + Math.max(0, beeCount - 5) * 0.08;
  return {
    honey: Math.round((25 + safeRng * 40) * scale),
    gumdrops: safeRng > 0.72 ? 2 : 1,
    glue: safeRng > 0.93 ? 1 : 0,
  };
}

export function isBeesmasSeason(nowMs = Date.now()): boolean {
  const d = new Date(nowMs);
  const month = d.getUTCMonth(); // 0 = Jan, 11 = Dec
  return month === 11 || month === 0;
}

export function isBeesmasActive(state: GameSaveState, nowMs = Date.now()): boolean {
  if (typeof state.events?.beesmasEnabled === 'boolean') {
    return state.events.beesmasEnabled;
  }
  return isBeesmasSeason(nowMs);
}

export function toggleBeesmasMode(
  state: GameSaveState,
  enabled?: boolean,
  nowMs = Date.now(),
): GameSaveState {
  const current = isBeesmasActive(state, nowMs);
  const nextEnabled = typeof enabled === 'boolean' ? enabled : !current;
  return {
    ...state,
    events: {
      ...(state.events ?? {}),
      beesmasEnabled: nextEnabled,
    },
  };
}

export function getBeesmasGiftCooldownRemainingSec(
  state: GameSaveState,
  nowMs = Date.now(),
): number {
  return getRemainingSeconds(
    state.events?.lastBeesmasGiftAtMs,
    BEESMAS_GIFT_COOLDOWN_SEC,
    nowMs,
  );
}

export function canClaimBeesmasGift(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; reason?: 'inactive' | 'cooldown'; remainingSec: number } {
  const remainingSec = getBeesmasGiftCooldownRemainingSec(state, nowMs);
  if (!isBeesmasActive(state, nowMs)) {
    return { ok: false, reason: 'inactive', remainingSec };
  }
  if (!isCooldownReady(state.events?.lastBeesmasGiftAtMs, BEESMAS_GIFT_COOLDOWN_SEC, nowMs)) {
    return { ok: false, reason: 'cooldown', remainingSec };
  }
  return { ok: true, remainingSec: 0 };
}

export interface BeesmasGiftSummary {
  honey: number;
  treats: number;
  tickets: number;
  giftedFestiveBee: boolean;
  items: Array<{ itemId: ItemId; count: number }>;
}

export function claimBeesmasGiftSave(
  state: GameSaveState,
  nowMs = Date.now(),
  rng = Math.random(),
): {
  ok: boolean;
  reason?: 'inactive' | 'cooldown';
  state: GameSaveState;
  summary?: BeesmasGiftSummary;
} {
  const check = canClaimBeesmasGift(state, nowMs);
  if (!check.ok) {
    return { ok: false, reason: check.reason, state };
  }
  const safeRng = Math.max(0, Math.min(0.999999, rng));
  const scale = 1 + Math.max(0, state.bees.length - 1) * 0.12;
  const honey = Math.round(450 * scale);
  const treats = Math.max(6, Math.round(8 + state.bees.length * 0.5));
  const tickets = 5;

  const hasFestive =
    state.bees.some((b) => b.speciesId === 'festive') ||
    (state.purchasedEventBees ?? []).includes('festive');
  const canPlaceFestive = !hasFestive && state.bees.length < state.hiveSlots;

  const items: Array<{ itemId: ItemId; count: number }> = [
    { itemId: 'magic_bean', count: 1 },
    { itemId: safeRng > 0.72 ? 'diamond_egg' : 'gold_egg', count: 1 },
  ];
  if (!canPlaceFestive) {
    items.push({ itemId: hasFestive ? 'star_jelly' : 'royal_jelly', count: 1 });
  }

  let next = addDirectHoney(state, honey);
  next = addInventoryItem(next, 'treat', treats);
  for (const drop of items) {
    next = addInventoryItem(next, drop.itemId, drop.count);
  }

  const nextBees = canPlaceFestive
    ? [
        ...next.bees,
        {
          uid: `bee-festive-${Math.floor(clampNowMs(nowMs, 0) / 1000)}`,
          speciesId: 'festive' as const,
          level: 1,
          xp: 0,
        },
      ]
    : next.bees;

  const nextPurchasedEvent =
    canPlaceFestive && !(next.purchasedEventBees ?? []).includes('festive')
      ? [...(next.purchasedEventBees ?? []), 'festive' as const]
      : next.purchasedEventBees;

  const stamp = clampNowMs(nowMs, next.lastSavedAtMs ?? 0);
  next = {
    ...next,
    tickets: next.tickets + tickets,
    bees: nextBees,
    purchasedEventBees: nextPurchasedEvent,
    events: {
      ...(next.events ?? {}),
      lastBeesmasGiftAtMs: stamp,
    },
  };

  return {
    ok: true,
    state: next,
    summary: {
      honey,
      treats,
      tickets,
      giftedFestiveBee: canPlaceFestive,
      items,
    },
  };
}

export interface ActiveWorldEventFlags {
  sproutActive?: boolean;
  sproutRemainingSec?: number;
  honeystormRemainingSec?: number;
  meteorShowerRemainingSec?: number;
  gumdropRainRemainingSec?: number;
  stickBugRemainingSec?: number;
  windyBeeActive?: boolean;
  mondoChickActive?: boolean;
}

export function getScheduledEventsStatus(
  state: GameSaveState,
  activeFlags: ActiveWorldEventFlags = {},
  nowMs = Date.now(),
): ScheduledEventStatus[] {
  const beesCount = state.bees.length;
  const sproutRem = getRemainingSeconds(
    state.events?.lastSproutAtMs,
    SPROUT_SPAWN_INTERVAL_SEC,
    nowMs,
  );
  const honeyRem = getHoneystormCooldownRemainingSec(state, nowMs);
  const meteorRem = getMeteorShowerCooldownRemainingSec(state, nowMs);
  const gumdropRem = getGumdropRainCooldownRemainingSec(state, nowMs);
  const stickRem = getStickBugCooldownRemainingSec(state, nowMs);
  const windyRem = getRemainingSeconds(
    state.events?.lastWindyAtMs,
    WINDY_WILD_SCHEDULER_SEC,
    nowMs,
  );
  const mondoRem = getRemainingSeconds(
    state.events?.lastMondoAtMs,
    MONDO_CHICK_SCHEDULER_SEC,
    nowMs,
  );

  return [
    {
      id: 'sprout',
      name: 'Дикий росток (Sprout)',
      unlocked: true,
      unlockHint: 'Доступен сразу',
      active: Boolean(activeFlags.sproutActive),
      ready: !activeFlags.sproutActive && sproutRem <= 0,
      remainingCooldownSec: sproutRem,
      activeRemainingSec: activeFlags.sproutRemainingSec ?? 0,
      intervalSec: SPROUT_SPAWN_INTERVAL_SEC,
      color: '#4ADE80',
    },
    {
      id: 'gumdrop_rain',
      name: 'Ливень гамдропов',
      unlocked: beesCount >= GUMDROP_RAIN_REQUIRED_BEES,
      unlockHint: `От ${GUMDROP_RAIN_REQUIRED_BEES} пчёл`,
      active: (activeFlags.gumdropRainRemainingSec ?? 0) > 0,
      ready:
        beesCount >= GUMDROP_RAIN_REQUIRED_BEES &&
        (activeFlags.gumdropRainRemainingSec ?? 0) <= 0 &&
        gumdropRem <= 0,
      remainingCooldownSec: gumdropRem,
      activeRemainingSec: activeFlags.gumdropRainRemainingSec ?? 0,
      intervalSec: GUMDROP_RAIN_COOLDOWN_SEC,
      color: '#F472B6',
    },
    {
      id: 'honeystorm',
      name: 'Медовый шторм (Honeystorm)',
      unlocked: beesCount >= HONEYSTORM_REQUIRED_BEES,
      unlockHint: `От ${HONEYSTORM_REQUIRED_BEES} пчёл`,
      active: (activeFlags.honeystormRemainingSec ?? 0) > 0,
      ready:
        beesCount >= HONEYSTORM_REQUIRED_BEES &&
        (activeFlags.honeystormRemainingSec ?? 0) <= 0 &&
        honeyRem <= 0,
      remainingCooldownSec: honeyRem,
      activeRemainingSec: activeFlags.honeystormRemainingSec ?? 0,
      intervalSec: HONEYSTORM_COOLDOWN_SEC,
      color: '#FACC15',
    },
    {
      id: 'meteor_shower',
      name: 'Метеоритный дождь',
      unlocked: hasMythicOrGreaterEventAccess(state),
      unlockHint: `От ${METEOR_SHOWER_REQUIRED_BEES} пчёл или Мифик`,
      active: (activeFlags.meteorShowerRemainingSec ?? 0) > 0,
      ready:
        hasMythicOrGreaterEventAccess(state) &&
        (activeFlags.meteorShowerRemainingSec ?? 0) <= 0 &&
        meteorRem <= 0,
      remainingCooldownSec: meteorRem,
      activeRemainingSec: activeFlags.meteorShowerRemainingSec ?? 0,
      intervalSec: METEOR_SHOWER_COOLDOWN_SEC,
      color: '#C084FC',
    },
    {
      id: 'stick_bug',
      name: 'Жук-палочник',
      unlocked: beesCount >= STICK_BUG_REQUIRED_BEES,
      unlockHint: `От ${STICK_BUG_REQUIRED_BEES} пчёл`,
      active: (activeFlags.stickBugRemainingSec ?? 0) > 0,
      ready:
        beesCount >= STICK_BUG_REQUIRED_BEES &&
        (activeFlags.stickBugRemainingSec ?? 0) <= 0 &&
        stickRem <= 0,
      remainingCooldownSec: stickRem,
      activeRemainingSec: activeFlags.stickBugRemainingSec ?? 0,
      intervalSec: STICK_BUG_COOLDOWN_SEC,
      color: '#84CC16',
    },
    {
      id: 'windy_bee',
      name: 'Дикая Ветреная пчела',
      unlocked: beesCount >= 15,
      unlockHint: 'От 15 пчёл',
      active: Boolean(activeFlags.windyBeeActive),
      ready: beesCount >= 15 && !activeFlags.windyBeeActive && windyRem <= 0,
      remainingCooldownSec: windyRem,
      activeRemainingSec: 0,
      intervalSec: WINDY_WILD_SCHEDULER_SEC,
      color: '#7DD3FC',
    },
    {
      id: 'mondo_chick',
      name: 'Мондо-цыплёнок (Mondo)',
      unlocked: beesCount >= 25,
      unlockHint: 'Вершина горы (25 пчёл)',
      active: Boolean(activeFlags.mondoChickActive),
      ready: beesCount >= 25 && !activeFlags.mondoChickActive && mondoRem <= 0,
      remainingCooldownSec: mondoRem,
      activeRemainingSec: 0,
      intervalSec: MONDO_CHICK_SCHEDULER_SEC,
      color: '#F59E0B',
    },
  ];
}
