import {
  BEE_SPECIES,
  FIELD_BY_ID,
  FIELD_WIND_DURATION_SEC,
  FIELD_WIND_INSTANT_PER_STACK,
  FIELD_WIND_MAX_STACKS,
  FIELD_WIND_POLLEN_PER_STACK,
  FIELDS,
  SHRINE_OFFERING_BY_ID,
  WIND_SHRINE_COOLDOWN_SEC,
  WIND_SHRINE_FAVOR_TITLES,
  WIND_SHRINE_REQUIRED_BEES,
  WIND_SHRINE_SPIRIT_QUOTES,
  WINDY_TAMING_GUARANTEED_FAVOR,
  WINDY_TAMING_GUARANTEED_VIALS,
} from '../catalog';
import type {
  FieldDef,
  FieldId,
  FieldWindEntry,
  GameSaveState,
  ItemId,
  OwnedBee,
  StickerDef,
  WindShrineDonationLog,
  WindShrineSaveState,
} from '../types';
import { addDirectHoney } from './economy';
import { addInventoryItem, consumeInventoryItem, getItemCount } from './items';
import { clampNowMs, getRemainingSeconds, isCooldownReady } from './realtime';
import { addSticker, rollStickerDrop } from './stickers';

export function createInitialWindShrineState(): WindShrineSaveState {
  return {
    favor: 0,
    totalDonations: 0,
    cloudVialsDonated: 0,
    lastDonationAtMs: 0,
    activeWinds: {},
    lastResult: null,
  };
}

export function isWindShrineUnlocked(state: GameSaveState): boolean {
  return state.bees.length >= WIND_SHRINE_REQUIRED_BEES;
}

export function getWindShrineCooldownRemainingSec(
  state: GameSaveState,
  nowMs = Date.now(),
): number {
  return getRemainingSeconds(
    state.windShrine?.lastDonationAtMs,
    WIND_SHRINE_COOLDOWN_SEC,
    nowMs,
  );
}

export function getWindShrineFavorTitle(favor: number): {
  title: string;
  color: string;
} {
  let picked: { title: string; color: string } = WIND_SHRINE_FAVOR_TITLES[0];
  for (const tier of WIND_SHRINE_FAVOR_TITLES) {
    if (favor >= tier.minFavor) {
      picked = { title: tier.title, color: tier.color };
    }
  }
  return picked;
}

export function hasWindyBeeUnlockedOrOwned(state: GameSaveState): boolean {
  return (
    state.bees.some((b) => b.speciesId === 'windy') ||
    (state.purchasedEventBees ?? []).includes('windy')
  );
}

export function getWindyTamingChance(state: GameSaveState): number {
  if (hasWindyBeeUnlockedOrOwned(state)) return 0;
  const favor = Math.max(0, state.windShrine?.favor ?? 0);
  const vials = Math.max(0, state.windShrine?.cloudVialsDonated ?? 0);
  if (favor >= WINDY_TAMING_GUARANTEED_FAVOR || vials >= WINDY_TAMING_GUARANTEED_VIALS) {
    return 1;
  }
  const base = 0.04;
  const fromFavor = (favor / WINDY_TAMING_GUARANTEED_FAVOR) * 0.48;
  const fromVials = vials * 0.035;
  return Math.max(0.04, Math.min(0.9, base + fromFavor + fromVials));
}

export function getFieldWindBonus(
  state: GameSaveState | undefined,
  fieldId: FieldId | undefined,
  nowMs = Date.now(),
): {
  stacks: number;
  pollenBonus: number;
  instantConvertBonus: number;
  remainingSec: number;
} {
  if (!state || !fieldId) {
    return { stacks: 0, pollenBonus: 0, instantConvertBonus: 0, remainingSec: 0 };
  }
  const entry = state.windShrine?.activeWinds?.[fieldId];
  if (!entry || entry.untilMs <= nowMs || entry.stacks <= 0) {
    return { stacks: 0, pollenBonus: 0, instantConvertBonus: 0, remainingSec: 0 };
  }
  const stacks = Math.max(1, Math.min(FIELD_WIND_MAX_STACKS, Math.floor(entry.stacks)));
  const remainingSec = Math.max(1, Math.ceil((entry.untilMs - nowMs) / 1000));
  return {
    stacks,
    pollenBonus: stacks * FIELD_WIND_POLLEN_PER_STACK,
    instantConvertBonus: stacks * FIELD_WIND_INSTANT_PER_STACK,
    remainingSec,
  };
}

export function getActiveFieldWindsList(
  state: GameSaveState | undefined,
  nowMs = Date.now(),
): Array<{
  fieldId: FieldId;
  fieldName: string;
  stacks: number;
  pollenBonusPct: number;
  instantConvertPct: number;
  remainingSec: number;
}> {
  if (!state?.windShrine?.activeWinds) return [];
  const list: Array<{
    fieldId: FieldId;
    fieldName: string;
    stacks: number;
    pollenBonusPct: number;
    instantConvertPct: number;
    remainingSec: number;
  }> = [];
  for (const field of FIELDS) {
    const bonus = getFieldWindBonus(state, field.id, nowMs);
    if (bonus.stacks > 0) {
      list.push({
        fieldId: field.id,
        fieldName: field.shortName,
        stacks: bonus.stacks,
        pollenBonusPct: Math.round(bonus.pollenBonus * 100),
        instantConvertPct: Math.round(bonus.instantConvertBonus * 1000) / 10,
        remainingSec: bonus.remainingSec,
      });
    }
  }
  return list.sort((a, b) => b.stacks - a.stacks);
}

function getPreferredWindColor(itemId: ItemId): 'red' | 'blue' | 'white' | null {
  if (itemId === 'strawberry' || itemId === 'red_extract' || itemId === 'red_drive') {
    return 'red';
  }
  if (itemId === 'blueberry' || itemId === 'blue_extract' || itemId === 'blue_drive') {
    return 'blue';
  }
  if (
    itemId === 'pineapple' ||
    itemId === 'tropical_drink' ||
    itemId === 'white_drive' ||
    itemId === 'cloud_vial'
  ) {
    return 'white';
  }
  return null;
}

function pickDistinctWindFields(
  unlocked: FieldDef[],
  count: number,
  preferredColor: 'red' | 'blue' | 'white' | null,
  rngA: number,
  rngB: number,
): FieldDef[] {
  const pool = [...unlocked];
  if (pool.length === 0) return [FIELDS[0]];
  const chosen: FieldDef[] = [];
  const seeds = [rngA, rngB, (rngA + rngB) * 0.5];

  for (let i = 0; i < count && pool.length > 0; i++) {
    const seed = Math.max(0, Math.min(0.999999, seeds[i % seeds.length]));
    const matching =
      preferredColor && i === 0
        ? pool.filter((f) => f.dominantColor === preferredColor)
        : [];
    const targetPool = matching.length > 0 ? matching : pool;
    const idx = Math.min(targetPool.length - 1, Math.floor(seed * targetPool.length));
    const pick = targetPool[idx];
    chosen.push(pick);
    const poolIdx = pool.findIndex((p) => p.id === pick.id);
    if (poolIdx >= 0) pool.splice(poolIdx, 1);
  }
  return chosen;
}

export interface WindShrineDonateResult {
  ok: boolean;
  reason?: 'not_enough_bees' | 'cooldown' | 'invalid_item' | 'not_enough_items';
  state: GameSaveState;
  log?: WindShrineDonationLog;
  honeyGained?: number;
  ticketsGained?: number;
  summonedWildWindyFieldId?: FieldId | null;
  tamedWindyBee?: boolean;
  placedWindyInHive?: boolean;
  stickerDropped?: StickerDef | null;
}

export function donateToWindShrine(
  state: GameSaveState,
  itemId: ItemId,
  rawAmount = 1,
  rngField = Math.random(),
  rngBonus = Math.random(),
  rngWild = Math.random(),
  nowMs = Date.now(),
): WindShrineDonateResult {
  if (!isWindShrineUnlocked(state)) {
    return { ok: false, reason: 'not_enough_bees', state };
  }
  if (!isCooldownReady(state.windShrine?.lastDonationAtMs, WIND_SHRINE_COOLDOWN_SEC, nowMs)) {
    return { ok: false, reason: 'cooldown', state };
  }
  const offering = SHRINE_OFFERING_BY_ID[itemId];
  if (!offering) {
    return { ok: false, reason: 'invalid_item', state };
  }

  const amount = Math.max(1, Math.min(offering.maxPerDonation, Math.floor(rawAmount)));
  if (getItemCount(state, itemId) < amount) {
    return { ok: false, reason: 'not_enough_items', state };
  }

  const consumed = consumeInventoryItem(state, itemId, amount);
  if (!consumed.ok) {
    return { ok: false, reason: 'not_enough_items', state };
  }

  let next = consumed.state;
  const stamp = clampNowMs(nowMs, next.lastSavedAtMs ?? 0);
  const prevShrine = next.windShrine ?? createInitialWindShrineState();

  const bulkBonusMult = amount >= 10 ? 1.1 : amount >= 5 ? 1.05 : 1;
  const favorGained = Math.max(1, Math.round(offering.favorPerUnit * amount * bulkBonusMult));
  const nextFavor = prevShrine.favor + favorGained;
  const nextVials = prevShrine.cloudVialsDonated + (itemId === 'cloud_vial' ? amount : 0);

  // Determine active field winds count and stack power
  const qtyRatio = Math.min(1, amount / Math.max(1, offering.maxPerDonation * 0.6));
  const favorStackBonus = Math.min(3, Math.floor(nextFavor / 15000));
  const fieldCount =
    offering.windTier === 4
      ? 3
      : offering.windTier === 3
        ? rngBonus < 0.55
          ? 3
          : 2
        : offering.windTier === 2
          ? 2
          : qtyRatio >= 0.6
            ? 2
            : 1;

  const baseStacks =
    offering.windTier === 4
      ? 8
      : offering.windTier === 3
        ? 6
        : offering.windTier === 2
          ? 4
          : 2;
  const extraStacks = Math.round(qtyRatio * 3 + rngBonus * 2) + favorStackBonus;

  const unlocked = FIELDS.filter((f) => next.bees.length >= f.requiredBees);
  const chosenFields = pickDistinctWindFields(
    unlocked.length > 0 ? unlocked : [FIELDS[0]],
    fieldCount,
    getPreferredWindColor(itemId),
    rngField,
    rngBonus,
  );

  // Prune expired winds & apply fresh winds
  const nextActiveWinds: Partial<Record<FieldId, FieldWindEntry>> = {};
  for (const [k, entry] of Object.entries(prevShrine.activeWinds ?? {})) {
    const fId = k as FieldId;
    if (entry && entry.untilMs > stamp && entry.stacks > 0 && fId in FIELD_BY_ID) {
      nextActiveWinds[fId] = entry;
    }
  }

  const windUntilMs = stamp + FIELD_WIND_DURATION_SEC * 1000;
  const windsGranted: Array<{ fieldId: FieldId; stacks: number }> = [];
  chosenFields.forEach((fld, idx) => {
    const stacks = Math.max(
      2,
      Math.min(FIELD_WIND_MAX_STACKS, baseStacks + extraStacks - idx),
    );
    const prevStacks = nextActiveWinds[fld.id]?.stacks ?? 0;
    const finalStacks = Math.max(prevStacks, stacks);
    nextActiveWinds[fld.id] = {
      fieldId: fld.id,
      stacks: finalStacks,
      untilMs: windUntilMs,
    };
    windsGranted.push({ fieldId: fld.id, stacks: finalStacks });
  });

  // Bonus Honey, Tickets & occasional items
  const beeScale = 1 + next.bees.length * 0.05;
  const honeyGained = Math.max(150, Math.round((220 + favorGained * 0.55) * beeScale));
  next = addDirectHoney(next, honeyGained);

  let ticketsGained =
    offering.windTier >= 4
      ? 5 + Math.floor(rngBonus * 4)
      : offering.windTier === 3
        ? 2 + Math.floor(rngBonus * 3)
        : offering.windTier === 2 && rngBonus < 0.65
          ? 1 + Math.floor(rngBonus * 2)
          : 0;

  let bonusLootLabel = `+${honeyGained} мёда`;
  if (ticketsGained > 0) {
    next = { ...next, tickets: next.tickets + ticketsGained };
    bonusLootLabel += `, +${ticketsGained} бил.`;
  }

  if (offering.windTier >= 3 && itemId !== 'cloud_vial' && rngBonus < 0.45) {
    next = addInventoryItem(next, 'cloud_vial', 1);
    bonusLootLabel += ', +1 Флакон облака';
  } else if (offering.windTier >= 2 && rngBonus >= 0.72) {
    next = addInventoryItem(next, 'royal_jelly', 1);
    bonusLootLabel += ', +1 Корол. желе';
  }

  let stickerDropped: StickerDef | null = null;
  if (offering.windTier >= 2) {
    const stickerRoll = rollStickerDrop(
      offering.windTier >= 3 ? 'boss' : 'field',
      rngBonus * 0.45,
      rngWild,
    );
    if (stickerRoll) {
      stickerDropped = stickerRoll;
      next = addSticker(next, stickerRoll.id, 1);
      bonusLootLabel += `, стикер «${stickerRoll.name}»`;
    }
  }

  // Wild Windy Bee summon chance
  const wildChance = Math.min(
    1,
    offering.wildWindyChance * (0.75 + 0.5 * qtyRatio),
  );
  let wildWindyFieldId: FieldId | null = null;
  if (rngWild < wildChance) {
    const highPool = unlocked.filter((f) => f.requiredBees >= 10);
    const wildPool = highPool.length > 0 ? highPool : unlocked;
    const wIdx = Math.min(
      wildPool.length - 1,
      Math.floor(Math.max(0, Math.min(0.999999, rngField)) * wildPool.length),
    );
    wildWindyFieldId = (wildPool[wIdx] ?? FIELDS[0]).id;
  }

  // Windy Bee taming check when donating Cloud Vial
  let tamedWindyBee = false;
  let placedWindyInHive = false;
  const candidateForTame: GameSaveState = {
    ...next,
    windShrine: {
      ...prevShrine,
      favor: nextFavor,
      cloudVialsDonated: nextVials,
    },
  };
  if (itemId === 'cloud_vial' && !hasWindyBeeUnlockedOrOwned(next)) {
    const tameChance = getWindyTamingChance(candidateForTame);
    if (rngWild < tameChance || tameChance >= 1) {
      tamedWindyBee = true;
      const purchased = new Set(next.purchasedEventBees ?? []);
      purchased.add('windy');
      next = {
        ...next,
        purchasedEventBees: Array.from(purchased),
      };
      if (next.bees.length < next.hiveSlots) {
        const windySpecies = BEE_SPECIES.windy;
        const newBee: OwnedBee = {
          uid: `bee-windy-${stamp}-${next.bees.length + 1}`,
          speciesId: windySpecies.id,
          level: Math.max(1, Math.round(next.bees.reduce((s, b) => s + b.level, 0) / Math.max(1, next.bees.length))),
          xp: 0,
        };
        next = {
          ...next,
          bees: [...next.bees, newBee],
        };
        placedWindyInHive = true;
      }
      ticketsGained += 0;
      bonusLootLabel += placedWindyInHive
        ? ', Ветреная пчела в улье!'
        : ', Ветреная пчела приручена!';
    }
  }

  const quotePool = tamedWindyBee
    ? WIND_SHRINE_SPIRIT_QUOTES.tamed
    : wildWindyFieldId
      ? WIND_SHRINE_SPIRIT_QUOTES.wild
      : offering.windTier >= 3
        ? WIND_SHRINE_SPIRIT_QUOTES.high
        : offering.windTier === 2
          ? WIND_SHRINE_SPIRIT_QUOTES.mid
          : WIND_SHRINE_SPIRIT_QUOTES.low;
  const spiritMessage =
    quotePool[Math.floor(Math.max(0, Math.min(0.999999, rngBonus)) * quotePool.length)] ??
    quotePool[0];

  const log: WindShrineDonationLog = {
    itemId,
    amount,
    favorGained,
    windsGranted,
    wildWindyFieldId,
    tamedWindyBee,
    bonusLootLabel,
    spiritMessage,
    atMs: stamp,
  };

  next = {
    ...next,
    windShrine: {
      favor: nextFavor,
      totalDonations: prevShrine.totalDonations + 1,
      cloudVialsDonated: nextVials,
      lastDonationAtMs: stamp,
      activeWinds: nextActiveWinds,
      lastResult: log,
    },
  };

  return {
    ok: true,
    state: next,
    log,
    honeyGained,
    ticketsGained,
    summonedWildWindyFieldId: wildWindyFieldId,
    tamedWindyBee,
    placedWindyInHive,
    stickerDropped,
  };
}
