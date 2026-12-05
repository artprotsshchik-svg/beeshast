import {
  BEE_MUTATION_KINDS,
  BEE_MUTATION_META,
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  BITTERBERRY_MUTATION_CHANCE,
  BITTERBERRY_RAD_MUTATION_CHANCE,
  BITTERBERRY_XP,
  EGG_BY_ID,
  EGGS,
  EVENT_BEE_OFFER_BY_ID,
  HIVE_SLOT_BASE_COST,
  HIVE_SLOT_COST_SCALE,
  INITIAL_HIVE_SLOTS,
  JELLY_TRANSFORM_CONFIG,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  MAX_TABBY_LOVE_STACKS,
  NEONBERRY_RAD_XP,
  REGULAR_BEE_SPECIES_LIST,
  STAR_TREAT_COST_TICKETS,
  SWARM_SYNERGIES,
  TREAT_COST_HONEY,
  TREAT_XP_VALUE,
} from '../catalog';
import type {
  AutoJellyResult,
  AutoJellyTarget,
  BeeColor,
  BeeMutation,
  BeeSpecies,
  BeeSpeciesId,
  EggHatchResult,
  EggId,
  EggRarityTier,
  GameSaveState,
  GiftedBonuses,
  OwnedBee,
  PollenColor,
  SynergyDef,
} from '../types';
import { addInventoryItem, consumeInventoryItem, getItemCount } from './items';

export function getGiftedBonuses(bees: OwnedBee[]): GiftedBonuses {
  const unique = new Set<BeeSpeciesId>();
  for (const b of bees) {
    if (b.gifted) {
      unique.add(b.speciesId);
    }
  }

  const unlockedSpecies = Array.from(unique);
  const summary: GiftedBonuses = {
    uniqueGiftedSpeciesCount: unlockedSpecies.length,
    swarmUniqueGatherBonus: unlockedSpecies.length * 0.04,
    pollenBonus: 0,
    whitePollenBonus: 0,
    bluePollenBonus: 0,
    redPollenBonus: 0,
    capacityBonus: 0,
    blueCapacityBonus: 0,
    convertRateBonus: 0,
    playerSpeedBonus: 0,
    swarmGatherSpeedBonus: 0,
    beeAttackBonus: 0,
    critChanceBonus: 0,
    critPowerBonus: 0,
    bombPollenBonus: 0,
    redBombPollenBonus: 0,
    blueAbilityPollenBonus: 0,
    markPowerBonus: 0,
    shockedChainBonus: 0,
    instantConvertBonus: 0,
    whiteInstantConvertBonus: 0,
    blueInstantConvertBonus: 0,
    redInstantConvertBonus: 0,
    honeyPerPollenBonus: 0,
    mobRespawnBonus: 0,
    lootLuckBonus: 0,
    unlockedSpecies,
  };

  for (const speciesId of unlockedSpecies) {
    switch (speciesId) {
      case 'basic':
        summary.pollenBonus += 0.2;
        break;
      case 'bomber':
        summary.bombPollenBonus += 0.2;
        break;
      case 'brave':
        summary.beeAttackBonus += 0.15;
        break;
      case 'bumble':
        summary.capacityBonus += 0.15;
        summary.blueCapacityBonus += 0.15;
        break;
      case 'cool':
        summary.bluePollenBonus += 0.15;
        break;
      case 'hasty':
        summary.playerSpeedBonus += 0.15;
        break;
      case 'looker':
        summary.critPowerBonus += 0.25;
        break;
      case 'rad':
        summary.redPollenBonus += 0.15;
        break;
      case 'rascal':
        summary.redBombPollenBonus += 0.25;
        break;
      case 'stubborn':
        summary.whitePollenBonus += 0.15;
        break;
      case 'bubble':
        summary.blueAbilityPollenBonus += 0.3;
        break;
      case 'honey':
        summary.convertRateBonus += 0.25;
        break;
      case 'shocked':
        summary.whitePollenBonus += 0.15;
        summary.shockedChainBonus += 0.25;
        break;
      case 'music':
        summary.critPowerBonus += 0.25;
        summary.markPowerBonus += 0.25;
        break;
      case 'royal':
        summary.swarmGatherSpeedBonus += 0.2;
        break;
      case 'fuzzy':
        summary.whitePollenBonus += 0.35;
        summary.pollenBonus += 0.15;
        break;
      case 'spicy':
        summary.redPollenBonus += 0.35;
        summary.bombPollenBonus += 0.2;
        break;
      case 'tadpole':
        summary.bluePollenBonus += 0.35;
        summary.critChanceBonus += 0.04;
        break;
      case 'tabby':
        summary.critPowerBonus += 0.5;
        break;
      case 'photon':
        summary.instantConvertBonus += 0.05;
        break;
      case 'vicious':
        summary.beeAttackBonus += 0.15;
        summary.mobRespawnBonus += 0.15;
        break;
      case 'gummy':
        summary.honeyPerPollenBonus += 0.05;
        summary.convertRateBonus += 0.1;
        break;
      case 'crimson':
        summary.redPollenBonus += 0.15;
        summary.redInstantConvertBonus += 0.1;
        break;
      case 'cobalt':
        summary.bluePollenBonus += 0.15;
        summary.blueInstantConvertBonus += 0.1;
        break;
      case 'windy':
        summary.whitePollenBonus += 0.15;
        summary.whiteInstantConvertBonus += 0.1;
        break;
      case 'festive':
        summary.convertRateBonus += 0.15;
        summary.lootLuckBonus += 0.1;
        break;
      case 'digital':
        summary.pollenBonus += 0.12;
        summary.critChanceBonus += 0.05;
        summary.instantConvertBonus += 0.04;
        break;
    }
  }

  return summary;
}

export function getTabbyLoveMultiplier(
  speciesId: BeeSpeciesId,
  state?: GameSaveState,
): number {
  if (speciesId !== 'tabby') return 1;
  const stacks = Math.max(
    0,
    Math.min(MAX_TABBY_LOVE_STACKS, Math.floor(state?.tabbyLoveStacks ?? 0)),
  );
  return 1 + stacks * 0.01;
}

export function addTabbyLoveStack(
  state: GameSaveState,
  delta = 1,
): GameSaveState {
  const prev = Math.max(0, Math.floor(state.tabbyLoveStacks ?? 0));
  const next = Math.min(MAX_TABBY_LOVE_STACKS, prev + Math.max(1, Math.floor(delta)));
  if (next === prev) return state;
  return {
    ...state,
    tabbyLoveStacks: next,
  };
}

export function getBeePowerMultiplier(
  bee: OwnedBee,
  state?: GameSaveState,
): number {
  const clampedLevel = Math.max(1, Math.min(MAX_BEE_LEVEL, bee.level));
  const lvlMult = 1 + (clampedLevel - 1) * 0.24;
  const giftedMult = bee.gifted ? 1.5 : 1;
  const mutationMult =
    bee.mutation?.kind === 'gather' ? 1 + bee.mutation.valuePct / 100 : 1;
  const tabbyMult = getTabbyLoveMultiplier(bee.speciesId, state);
  return lvlMult * giftedMult * mutationMult * tabbyMult;
}

export function getBeeMutationSummary(
  bee: OwnedBee,
): { label: string; shortLabel: string; color: string } | null {
  if (!bee.mutation) return null;
  const meta = BEE_MUTATION_META[bee.mutation.kind];
  if (!meta) return null;
  return {
    label: `${meta.label} +${bee.mutation.valuePct}%`,
    shortLabel: `${meta.shortLabel} +${bee.mutation.valuePct}%`,
    color: meta.color,
  };
}

export function getBeeFlowerColorMultiplier(
  beeColor: BeeColor,
  flowerColor: PollenColor,
): number {
  if (beeColor === 'neutral') return 1.0;
  return beeColor === flowerColor ? 1.5 : 1.0;
}

export function getEffectiveBeeSlot(bee: OwnedBee, fallbackIndex = 0): number {
  if (
    typeof bee.hiveSlot === 'number' &&
    Number.isFinite(bee.hiveSlot) &&
    bee.hiveSlot >= 0 &&
    bee.hiveSlot < MAX_HIVE_SLOTS
  ) {
    return Math.floor(bee.hiveSlot);
  }
  return Math.max(0, Math.min(MAX_HIVE_SLOTS - 1, Math.floor(fallbackIndex)));
}

export function getHiveSlotMap(
  bees: OwnedBee[],
  totalSlots = MAX_HIVE_SLOTS,
): Array<OwnedBee | null> {
  const limit = Math.max(1, Math.min(MAX_HIVE_SLOTS, Math.floor(totalSlots)));
  const grid: Array<OwnedBee | null> = Array(limit).fill(null);
  const unassigned: OwnedBee[] = [];

  bees.forEach((b) => {
    const candidate =
      typeof b.hiveSlot === 'number' &&
      Number.isFinite(b.hiveSlot) &&
      b.hiveSlot >= 0 &&
      b.hiveSlot < limit
        ? Math.floor(b.hiveSlot)
        : -1;
    if (candidate >= 0 && grid[candidate] === null) {
      grid[candidate] = b;
    } else {
      unassigned.push(b);
    }
  });

  let cursor = 0;
  for (const b of unassigned) {
    while (cursor < limit && grid[cursor] !== null) {
      cursor += 1;
    }
    if (cursor < limit) {
      grid[cursor] = b;
      cursor += 1;
    }
  }
  return grid;
}

export function getFirstEmptyHiveSlot(
  bees: OwnedBee[],
  hiveSlots: number,
): number | null {
  const limit = Math.max(1, Math.min(MAX_HIVE_SLOTS, Math.floor(hiveSlots)));
  const map = getHiveSlotMap(bees, limit);
  const idx = map.findIndex((cell) => cell === null);
  return idx >= 0 ? idx : null;
}

export function moveBeeToHiveSlot(
  state: GameSaveState,
  beeUid: string,
  targetSlot: number,
): { ok: boolean; swapped?: boolean; state: GameSaveState } {
  const cleanSlot = Math.floor(targetSlot);
  if (!Number.isFinite(cleanSlot) || cleanSlot < 0 || cleanSlot >= state.hiveSlots) {
    return { ok: false, state };
  }
  const slotMap = getHiveSlotMap(state.bees, state.hiveSlots);
  const currentSlot = slotMap.findIndex((b) => b?.uid === beeUid);
  if (currentSlot < 0 || currentSlot === cleanSlot) {
    return { ok: false, state };
  }
  const movingBee = slotMap[currentSlot];
  if (!movingBee) return { ok: false, state };
  const occupant = slotMap[cleanSlot];

  const nextBees = state.bees.map((b, idx) => {
    const resolvedSlot = slotMap.findIndex((entry) => entry?.uid === b.uid);
    const baseSlot = resolvedSlot >= 0 ? resolvedSlot : getEffectiveBeeSlot(b, idx);
    if (b.uid === movingBee.uid) {
      return { ...b, hiveSlot: cleanSlot };
    }
    if (occupant && b.uid === occupant.uid) {
      return { ...b, hiveSlot: currentSlot };
    }
    return b.hiveSlot === baseSlot ? b : { ...b, hiveSlot: baseSlot };
  });

  return {
    ok: true,
    swapped: Boolean(occupant),
    state: {
      ...state,
      bees: nextBees,
    },
  };
}

export function getHiveSlotCost(currentSlots: number): number {
  if (currentSlots >= MAX_HIVE_SLOTS) return Infinity;
  const bought = Math.max(0, currentSlots - INITIAL_HIVE_SLOTS);
  return Math.round(HIVE_SLOT_BASE_COST * Math.pow(HIVE_SLOT_COST_SCALE, bought));
}

export function buyHiveSlot(
  state: GameSaveState,
): { ok: boolean; state: GameSaveState } {
  if (state.hiveSlots >= MAX_HIVE_SLOTS) {
    return { ok: false, state };
  }
  const cost = getHiveSlotCost(state.hiveSlots);
  if (state.honey < cost) {
    return { ok: false, state };
  }
  return {
    ok: true,
    state: {
      ...state,
      honey: state.honey - cost,
      hiveSlots: state.hiveSlots + 1,
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getEggPrice(state: GameSaveState, eggId: EggId): number {
  const egg = EGG_BY_ID[eggId] ?? EGGS[0];
  const extraBees = Math.max(0, state.bees.length - 1);
  return Math.round(egg.baseCost * Math.pow(egg.costScale, extraBees));
}

export function rollRarityFromEgg(
  eggId: EggId,
  rng = Math.random(),
): EggRarityTier {
  const egg = EGG_BY_ID[eggId] ?? EGGS[0];
  const w = egg.rarityWeights;
  const tiers: EggRarityTier[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
  const total = tiers.reduce((sum, t) => sum + w[t], 0);
  if (total <= 0) return 'common';
  let cursor = rng * total;
  for (const t of tiers) {
    cursor -= w[t];
    if (cursor <= 0 && w[t] > 0) return t;
  }
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (w[tiers[i]] > 0) return tiers[i];
  }
  return 'common';
}

export function rollBeeFromEgg(
  eggId: EggId,
  rngRarity = Math.random(),
  rngSpecies = Math.random(),
  rngGifted = Math.random(),
): { species: BeeSpecies; gifted: boolean } {
  const egg = EGG_BY_ID[eggId] ?? EGGS[0];
  const rarity = rollRarityFromEgg(eggId, rngRarity);
  const pool = REGULAR_BEE_SPECIES_LIST.filter((s) => s.rarity === rarity);
  const chosenPool = pool.length > 0 ? pool : REGULAR_BEE_SPECIES_LIST;
  const idx = Math.min(
    chosenPool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rngSpecies)) * chosenPool.length),
  );
  const species = chosenPool[idx];
  const gifted = rngGifted < egg.giftedChance;
  return { species, gifted };
}

export function buyOrPlaceEventBee(
  state: GameSaveState,
  speciesId: BeeSpeciesId,
  options?: {
    replaceUid?: string;
    payment?: 'tickets' | 'alt';
    nowMs?: number;
  },
): {
  ok: boolean;
  bought: boolean;
  reason?:
    | 'not_event_bee'
    | 'already_in_hive'
    | 'hive_full'
    | 'no_tickets'
    | 'no_alt_item';
  bee?: OwnedBee;
  species?: BeeSpecies;
  state: GameSaveState;
} {
  const offer = EVENT_BEE_OFFER_BY_ID[speciesId];
  const species = BEE_SPECIES[speciesId];
  if (!offer || !species || species.rarity !== 'event') {
    return { ok: false, bought: false, reason: 'not_event_bee', state };
  }
  if (state.bees.some((b) => b.speciesId === speciesId)) {
    return { ok: false, bought: false, reason: 'already_in_hive', state };
  }

  const replaceUid = options?.replaceUid;
  const validReplace =
    Boolean(replaceUid) && state.bees.some((b) => b.uid === replaceUid);
  if (!validReplace && state.bees.length >= state.hiveSlots) {
    return { ok: false, bought: false, reason: 'hive_full', state };
  }

  const alreadyPurchased = (state.purchasedEventBees ?? []).includes(speciesId);
  let nextState = state;
  let boughtNow = false;

  if (!alreadyPurchased) {
    if (options?.payment === 'alt' && offer.altItemCost) {
      if (getItemCount(state, offer.altItemCost.itemId) < offer.altItemCost.count) {
        return { ok: false, bought: false, reason: 'no_alt_item', state };
      }
      const consumed = consumeInventoryItem(
        state,
        offer.altItemCost.itemId,
        offer.altItemCost.count,
      );
      if (!consumed.ok) {
        return { ok: false, bought: false, reason: 'no_alt_item', state };
      }
      nextState = consumed.state;
    } else {
      if (state.tickets < offer.ticketCost) {
        return { ok: false, bought: false, reason: 'no_tickets', state };
      }
      nextState = {
        ...state,
        tickets: state.tickets - offer.ticketCost,
      };
    }
    boughtNow = true;
  }

  const nowMs = options?.nowMs ?? Date.now();
  const replacedIdx = validReplace
    ? nextState.bees.findIndex((b) => b.uid === replaceUid)
    : -1;
  const targetSlot =
    replacedIdx >= 0
      ? getEffectiveBeeSlot(nextState.bees[replacedIdx], replacedIdx)
      : (getFirstEmptyHiveSlot(nextState.bees, nextState.hiveSlots) ?? nextState.bees.length);
  const newBee: OwnedBee = {
    uid: `bee-ev-${nowMs}-${nextState.bees.length + 1}-${speciesId}`,
    speciesId,
    level: 1,
    xp: 0,
    hiveSlot: targetSlot,
  };

  const nextBees = validReplace
    ? nextState.bees.map((b) => (b.uid === replaceUid ? newBee : b))
    : [...nextState.bees, newBee];

  const prevPurchased = nextState.purchasedEventBees ?? [];
  const nextPurchased = prevPurchased.includes(speciesId)
    ? prevPurchased
    : [...prevPurchased, speciesId];

  return {
    ok: true,
    bought: boughtNow,
    bee: newBee,
    species,
    state: {
      ...nextState,
      bees: nextBees,
      purchasedEventBees: nextPurchased,
      stats: {
        ...nextState.stats,
        upgradesBought: nextState.stats.upgradesBought + (boughtNow ? 1 : 0),
      },
    },
  };
}

export function buyAndHatchEgg(
  state: GameSaveState,
  eggId: EggId,
  replaceUid?: string,
  rngRarity = Math.random(),
  rngSpecies = Math.random(),
  rngGifted = Math.random(),
  nowMs = Date.now(),
): {
  ok: boolean;
  reason?: 'no_honey' | 'hive_full';
  state: GameSaveState;
  hatchResult?: EggHatchResult;
} {
  const cost = getEggPrice(state, eggId);
  if (state.honey < cost) {
    return { ok: false, reason: 'no_honey', state };
  }
  if (!replaceUid && state.bees.length >= state.hiveSlots) {
    return { ok: false, reason: 'hive_full', state };
  }

  const rolled = rollBeeFromEgg(eggId, rngRarity, rngSpecies, rngGifted);
  const replacedIdx = replaceUid ? state.bees.findIndex((b) => b.uid === replaceUid) : -1;
  const targetSlot =
    replacedIdx >= 0
      ? getEffectiveBeeSlot(state.bees[replacedIdx], replacedIdx)
      : (getFirstEmptyHiveSlot(state.bees, state.hiveSlots) ?? state.bees.length);
  const newBee: OwnedBee = {
    uid: `bee-${nowMs}-${state.bees.length + 1}-${rolled.species.id}-${Math.floor(rngSpecies * 1000)}`,
    speciesId: rolled.species.id,
    level: 1,
    xp: 0,
    hiveSlot: targetSlot,
    ...(rolled.gifted ? { gifted: true } : {}),
  };

  const nextBees =
    replacedIdx >= 0
      ? state.bees.map((b) => (b.uid === replaceUid ? newBee : b))
      : [...state.bees, newBee];

  return {
    ok: true,
    hatchResult: {
      eggId,
      bee: newBee,
      species: rolled.species,
      ...(replaceUid ? { replacedUid: replaceUid } : {}),
    },
    state: {
      ...state,
      honey: state.honey - cost,
      bees: nextBees,
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
        eggsHatched: (state.stats.eggsHatched ?? 0) + 1,
      },
    },
  };
}

export function hatchInventoryEgg(
  state: GameSaveState,
  eggId: EggId,
  replaceUid?: string,
  rngRarity = Math.random(),
  rngSpecies = Math.random(),
  rngGifted = Math.random(),
  nowMs = Date.now(),
): {
  ok: boolean;
  reason?: 'no_egg' | 'hive_full';
  state: GameSaveState;
  hatchResult?: EggHatchResult;
} {
  if (getItemCount(state, eggId) <= 0) {
    return { ok: false, reason: 'no_egg', state };
  }
  if (!replaceUid && state.bees.length >= state.hiveSlots) {
    return { ok: false, reason: 'hive_full', state };
  }

  const consumed = consumeInventoryItem(state, eggId, 1);
  if (!consumed.ok) {
    return { ok: false, reason: 'no_egg', state };
  }

  const rolled = rollBeeFromEgg(eggId, rngRarity, rngSpecies, rngGifted);
  const replacedIdx = replaceUid
    ? consumed.state.bees.findIndex((b) => b.uid === replaceUid)
    : -1;
  const targetSlot =
    replacedIdx >= 0
      ? getEffectiveBeeSlot(consumed.state.bees[replacedIdx], replacedIdx)
      : (getFirstEmptyHiveSlot(consumed.state.bees, consumed.state.hiveSlots) ??
        consumed.state.bees.length);
  const newBee: OwnedBee = {
    uid: `bee-${nowMs}-${consumed.state.bees.length + 1}-${rolled.species.id}-${Math.floor(rngSpecies * 1000)}`,
    speciesId: rolled.species.id,
    level: 1,
    xp: 0,
    hiveSlot: targetSlot,
    ...(rolled.gifted ? { gifted: true } : {}),
  };

  const nextBees =
    replacedIdx >= 0
      ? consumed.state.bees.map((b) => (b.uid === replaceUid ? newBee : b))
      : [...consumed.state.bees, newBee];

  return {
    ok: true,
    hatchResult: {
      eggId,
      bee: newBee,
      species: rolled.species,
      ...(replaceUid ? { replacedUid: replaceUid } : {}),
    },
    state: {
      ...consumed.state,
      bees: nextBees,
      stats: {
        ...consumed.state.stats,
        eggsHatched: (consumed.state.stats.eggsHatched ?? 0) + 1,
      },
    },
  };
}

export function getBeeXpForNextLevel(level: number): number {
  if (level >= MAX_BEE_LEVEL) return Infinity;
  return Math.max(10, Math.round((20 * Math.pow(1.36, Math.max(0, level - 1))) / 10) * 10);
}

export function getTreatsNeededForNextLevel(bee: OwnedBee): number {
  if (bee.level >= MAX_BEE_LEVEL) return 0;
  const needXp = getBeeXpForNextLevel(bee.level);
  const remXp = Math.max(0, needXp - (bee.xp ?? 0));
  return Math.max(1, Math.ceil(remXp / TREAT_XP_VALUE));
}

export function buyTreatsPack(
  state: GameSaveState,
  amount: number,
  cost = amount * TREAT_COST_HONEY,
): { ok: boolean; state: GameSaveState } {
  if (amount <= 0 || state.honey < cost) {
    return { ok: false, state };
  }
  const withTreats = addInventoryItem(state, 'treat', amount);
  return {
    ok: true,
    state: {
      ...withTreats,
      honey: state.honey - cost,
      stats: {
        ...withTreats.stats,
        upgradesBought: withTreats.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyStarTreat(
  state: GameSaveState,
): { ok: boolean; state: GameSaveState } {
  if ((state.tickets ?? 0) < STAR_TREAT_COST_TICKETS) {
    return { ok: false, state };
  }
  const withStar = addInventoryItem(state, 'star_treat', 1);
  return {
    ok: true,
    state: {
      ...withStar,
      tickets: (withStar.tickets ?? 0) - STAR_TREAT_COST_TICKETS,
      stats: {
        ...withStar.stats,
        upgradesBought: withStar.stats.upgradesBought + 1,
      },
    },
  };
}

export function feedBeeTreats(
  state: GameSaveState,
  beeUid: string,
  requestedTreats: number,
): { ok: boolean; treatsUsed: number; levelsGained: number; state: GameSaveState } {
  const target = state.bees.find((b) => b.uid === beeUid);
  const availableTreats = getItemCount(state, 'treat');
  if (!target || target.level >= MAX_BEE_LEVEL || availableTreats <= 0 || requestedTreats <= 0) {
    return { ok: false, treatsUsed: 0, levelsGained: 0, state };
  }

  const maxSpend = Math.min(availableTreats, Math.floor(requestedTreats));
  let curLevel = target.level;
  let curXp = target.xp ?? 0;
  let spent = 0;

  while (spent < maxSpend && curLevel < MAX_BEE_LEVEL) {
    spent += 1;
    curXp += TREAT_XP_VALUE;
    while (curLevel < MAX_BEE_LEVEL) {
      const req = getBeeXpForNextLevel(curLevel);
      if (curXp >= req) {
        curXp -= req;
        curLevel += 1;
      } else {
        break;
      }
    }
    if (curLevel >= MAX_BEE_LEVEL) {
      curXp = 0;
      break;
    }
  }

  if (spent <= 0) {
    return { ok: false, treatsUsed: 0, levelsGained: 0, state };
  }

  const consumed = consumeInventoryItem(state, 'treat', spent);
  if (!consumed.ok) {
    return { ok: false, treatsUsed: 0, levelsGained: 0, state };
  }

  const nextState: GameSaveState = {
    ...consumed.state,
    bees: consumed.state.bees.map((b) =>
      b.uid === beeUid ? { ...b, level: curLevel, xp: curXp } : b,
    ),
    stats: {
      ...consumed.state.stats,
      treatsFed: (consumed.state.stats.treatsFed ?? 0) + spent,
    },
  };

  return {
    ok: true,
    treatsUsed: spent,
    levelsGained: curLevel - target.level,
    state: nextState,
  };
}

export function giveBeeStarTreat(
  state: GameSaveState,
  beeUid: string,
): { ok: boolean; state: GameSaveState } {
  if (getItemCount(state, 'star_treat') <= 0) return { ok: false, state };
  const target = state.bees.find((b) => b.uid === beeUid);
  if (!target || target.gifted) return { ok: false, state };

  const consumed = consumeInventoryItem(state, 'star_treat', 1);
  if (!consumed.ok) return { ok: false, state };

  return {
    ok: true,
    state: {
      ...consumed.state,
      bees: consumed.state.bees.map((b) =>
        b.uid === beeUid ? { ...b, gifted: true } : b,
      ),
    },
  };
}

function addXpToBee(bee: OwnedBee, gainedXp: number): OwnedBee {
  if (bee.level >= MAX_BEE_LEVEL || gainedXp <= 0) return bee;
  let curLevel = bee.level;
  let curXp = (bee.xp ?? 0) + gainedXp;
  while (curLevel < MAX_BEE_LEVEL) {
    const req = getBeeXpForNextLevel(curLevel);
    if (curXp >= req) {
      curXp -= req;
      curLevel += 1;
    } else {
      break;
    }
  }
  if (curLevel >= MAX_BEE_LEVEL) {
    curXp = 0;
  }
  return {
    ...bee,
    level: curLevel,
    xp: curXp,
  };
}

function rollWeightedRarity(
  weights: Record<EggRarityTier, number>,
  rng: number,
): EggRarityTier {
  const tiers: EggRarityTier[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
  const total = tiers.reduce((sum, t) => sum + weights[t], 0);
  if (total <= 0) return 'rare';
  let cursor = Math.max(0, Math.min(0.999999, rng)) * total;
  for (const t of tiers) {
    cursor -= weights[t];
    if (cursor <= 0 && weights[t] > 0) return t;
  }
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (weights[tiers[i]] > 0) return tiers[i];
  }
  return 'rare';
}

export function transformBeeWithJelly(
  state: GameSaveState,
  beeUid: string,
  jellyId: 'royal_jelly' | 'star_jelly',
  rngRarity = Math.random(),
  rngSpecies = Math.random(),
  rngGifted = Math.random(),
): {
  ok: boolean;
  reason?: 'no_item' | 'no_bee' | 'is_event_bee';
  state: GameSaveState;
  newSpecies?: BeeSpecies;
  becameGifted?: boolean;
} {
  const target = state.bees.find((b) => b.uid === beeUid);
  if (!target) return { ok: false, reason: 'no_bee', state };
  if (BEE_SPECIES[target.speciesId]?.rarity === 'event') {
    return { ok: false, reason: 'is_event_bee', state };
  }
  if (getItemCount(state, jellyId) <= 0) {
    return { ok: false, reason: 'no_item', state };
  }

  const consumed = consumeInventoryItem(state, jellyId, 1);
  if (!consumed.ok) return { ok: false, reason: 'no_item', state };

  const cfg = JELLY_TRANSFORM_CONFIG[jellyId];
  const rarity = rollWeightedRarity(cfg.rarityWeights, rngRarity);
  const rawPool = REGULAR_BEE_SPECIES_LIST.filter((s) => s.rarity === rarity);
  const filteredPool = rawPool.filter((s) => s.id !== target.speciesId);
  const pool =
    filteredPool.length > 0
      ? filteredPool
      : rawPool.length > 0
        ? rawPool
        : REGULAR_BEE_SPECIES_LIST.filter((s) => s.id !== target.speciesId);
  const idx = Math.min(
    pool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rngSpecies)) * pool.length),
  );
  const newSpecies = pool[idx] ?? BEE_SPECIES_LIST[0];
  const becameGifted = cfg.guaranteedGifted || rngGifted < cfg.giftedChance;

  return {
    ok: true,
    newSpecies,
    becameGifted,
    state: {
      ...consumed.state,
      bees: consumed.state.bees.map((b, idx) => {
        if (b.uid !== beeUid) return b;
        const nextBee: OwnedBee = {
          uid: b.uid,
          speciesId: newSpecies.id,
          level: b.level,
          xp: b.xp ?? 0,
          hiveSlot: getEffectiveBeeSlot(b, idx),
          ...(b.mutation ? { mutation: b.mutation } : {}),
          ...(b.radioactive ? { radioactive: true } : {}),
          ...(becameGifted ? { gifted: true } : {}),
        };
        return nextBee;
      }),
    },
  };
}

function matchesAutoJellyTarget(
  species: BeeSpecies,
  becameGifted: boolean,
  target: AutoJellyTarget,
): boolean {
  switch (target) {
    case 'gifted':
      return becameGifted;
    case 'legendary_plus':
      return species.rarity === 'legendary' || species.rarity === 'mythic';
    case 'mythic':
      return species.rarity === 'mythic';
    case 'gifted_or_mythic':
      return becameGifted || species.rarity === 'mythic';
    default:
      return species.id === target;
  }
}

export function autoTransformBeeWithJelly(
  state: GameSaveState,
  beeUid: string,
  jellyId: 'royal_jelly' | 'star_jelly',
  target: AutoJellyTarget,
  maxAttempts = 250,
  rngFn: () => number = Math.random,
): AutoJellyResult {
  const initialBee = state.bees.find((b) => b.uid === beeUid);
  if (!initialBee) {
    return { ok: false, reason: 'no_bee', matched: false, attempts: 0, state };
  }
  if (BEE_SPECIES[initialBee.speciesId]?.rarity === 'event') {
    return { ok: false, reason: 'is_event_bee', matched: false, attempts: 0, state };
  }
  if (
    target !== 'gifted' &&
    target !== 'legendary_plus' &&
    target !== 'mythic' &&
    target !== 'gifted_or_mythic' &&
    (!(target in BEE_SPECIES) || BEE_SPECIES[target].rarity === 'event')
  ) {
    return { ok: false, reason: 'invalid_target', matched: false, attempts: 0, state };
  }

  const available = getItemCount(state, jellyId);
  if (available <= 0) {
    return { ok: false, reason: 'no_item', matched: false, attempts: 0, state };
  }

  const budget = Math.max(1, Math.min(available, Math.floor(maxAttempts)));
  let curState = state;
  let attempts = 0;
  let matched = false;
  let finalSpecies: BeeSpecies | undefined;
  let becameGifted = false;

  for (let i = 0; i < budget; i++) {
    const step = transformBeeWithJelly(
      curState,
      beeUid,
      jellyId,
      rngFn(),
      rngFn(),
      rngFn(),
    );
    if (!step.ok || !step.newSpecies) break;
    curState = step.state;
    attempts += 1;
    finalSpecies = step.newSpecies;
    becameGifted = Boolean(step.becameGifted);
    if (matchesAutoJellyTarget(step.newSpecies, becameGifted, target)) {
      matched = true;
      break;
    }
  }

  return {
    ok: attempts > 0,
    matched,
    attempts,
    finalSpecies,
    becameGifted,
    state: curState,
  };
}

export function swapHiveBees(
  state: GameSaveState,
  uidA: string,
  uidB: string,
): { ok: boolean; state: GameSaveState } {
  if (uidA === uidB) return { ok: false, state };
  const idxA = state.bees.findIndex((b) => b.uid === uidA);
  const idxB = state.bees.findIndex((b) => b.uid === uidB);
  if (idxA < 0 || idxB < 0) return { ok: false, state };
  const nextBees = [...state.bees];
  const temp = nextBees[idxA];
  nextBees[idxA] = nextBees[idxB];
  nextBees[idxB] = temp;
  return {
    ok: true,
    state: {
      ...state,
      bees: nextBees,
    },
  };
}

export function feedNeonberryToBee(
  state: GameSaveState,
  beeUid: string,
): {
  ok: boolean;
  reason?: 'no_item' | 'no_bee' | 'already_radioactive';
  state: GameSaveState;
} {
  const target = state.bees.find((b) => b.uid === beeUid);
  if (!target) return { ok: false, reason: 'no_bee', state };
  if (target.radioactive) return { ok: false, reason: 'already_radioactive', state };
  if (getItemCount(state, 'neonberry') <= 0) {
    return { ok: false, reason: 'no_item', state };
  }

  const consumed = consumeInventoryItem(state, 'neonberry', 1);
  if (!consumed.ok) return { ok: false, reason: 'no_item', state };

  return {
    ok: true,
    state: {
      ...consumed.state,
      bees: consumed.state.bees.map((b) => {
        if (b.uid !== beeUid) return b;
        return addXpToBee({ ...b, radioactive: true }, NEONBERRY_RAD_XP);
      }),
    },
  };
}

export function feedBitterberryToBee(
  state: GameSaveState,
  beeUid: string,
  rngRoll = Math.random(),
  rngKind = Math.random(),
  rngPct = Math.random(),
): {
  ok: boolean;
  reason?: 'no_item' | 'no_bee';
  mutated: boolean;
  wasRadioactive: boolean;
  mutation?: BeeMutation;
  state: GameSaveState;
} {
  const target = state.bees.find((b) => b.uid === beeUid);
  if (!target) {
    return {
      ok: false,
      reason: 'no_bee',
      mutated: false,
      wasRadioactive: false,
      state,
    };
  }
  if (getItemCount(state, 'bitterberry') <= 0) {
    return {
      ok: false,
      reason: 'no_item',
      mutated: false,
      wasRadioactive: Boolean(target.radioactive),
      state,
    };
  }

  const consumed = consumeInventoryItem(state, 'bitterberry', 1);
  if (!consumed.ok) {
    return {
      ok: false,
      reason: 'no_item',
      mutated: false,
      wasRadioactive: Boolean(target.radioactive),
      state,
    };
  }

  const wasRadioactive = Boolean(target.radioactive);
  const chance = wasRadioactive
    ? BITTERBERRY_RAD_MUTATION_CHANCE
    : BITTERBERRY_MUTATION_CHANCE;
  const mutated = rngRoll < chance;

  let nextMutation: BeeMutation | undefined;
  if (mutated) {
    const kindIdx = Math.min(
      BEE_MUTATION_KINDS.length - 1,
      Math.floor(Math.max(0, Math.min(0.999999, rngKind)) * BEE_MUTATION_KINDS.length),
    );
    const kind = BEE_MUTATION_KINDS[kindIdx];
    const meta = BEE_MUTATION_META[kind];
    const span = meta.maxPct - meta.minPct + 1;
    const valuePct =
      meta.minPct +
      Math.min(
        span - 1,
        Math.floor(Math.max(0, Math.min(0.999999, rngPct)) * span),
      );
    nextMutation = { kind, valuePct };
  }

  return {
    ok: true,
    mutated,
    wasRadioactive,
    mutation: nextMutation,
    state: {
      ...consumed.state,
      bees: consumed.state.bees.map((b) => {
        if (b.uid !== beeUid) return b;
        const leveled = addXpToBee(b, BITTERBERRY_XP);
        const { radioactive: _removedRad, ...rest } = leveled;
        return {
          ...rest,
          ...(nextMutation
            ? { mutation: nextMutation }
            : b.mutation
              ? { mutation: b.mutation }
              : {}),
        };
      }),
    },
  };
}

export function getActiveSynergies(bees: OwnedBee[]): SynergyDef[] {
  const speciesSet = new Set(bees.map((b) => b.speciesId));
  return SWARM_SYNERGIES.filter(
    (syn) => speciesSet.has(syn.speciesPair[0]) && speciesSet.has(syn.speciesPair[1]),
  );
}
