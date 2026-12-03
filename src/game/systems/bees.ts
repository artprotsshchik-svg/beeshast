import {
  BEE_SPECIES_LIST,
  EGG_BY_ID,
  EGGS,
  INITIAL_HIVE_SLOTS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  STAR_TREAT_COST_HONEY,
  SWARM_SYNERGIES,
  TREAT_COST_HONEY,
  TREAT_XP_VALUE,
} from '../catalog';
import type {
  BeeColor,
  BeeSpecies,
  BeeSpeciesId,
  EggHatchResult,
  EggId,
  GameSaveState,
  GiftedBonuses,
  OwnedBee,
  PollenColor,
  RarityTier,
  SynergyDef,
} from '../types';
import { addInventoryItem, consumeInventoryItem, getItemCount } from './items';
import { recordQuestProgress } from './quests';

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
    }
  }

  return summary;
}

export function getBeePowerMultiplier(bee: OwnedBee): number {
  const clampedLevel = Math.max(1, Math.min(MAX_BEE_LEVEL, bee.level));
  const lvlMult = 1 + (clampedLevel - 1) * 0.24;
  const giftedMult = bee.gifted ? 1.5 : 1;
  return lvlMult * giftedMult;
}

export function getBeeFlowerColorMultiplier(
  beeColor: BeeColor,
  flowerColor: PollenColor,
): number {
  if (beeColor === 'neutral') return 1.0;
  return beeColor === flowerColor ? 1.5 : 1.0;
}

export function getHiveSlotCost(currentSlots: number): number {
  if (currentSlots >= MAX_HIVE_SLOTS) return Infinity;
  const bought = Math.max(0, currentSlots - INITIAL_HIVE_SLOTS);
  return Math.round(140 * Math.pow(1.26, bought));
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
): RarityTier {
  const egg = EGG_BY_ID[eggId] ?? EGGS[0];
  const w = egg.rarityWeights;
  const tiers: RarityTier[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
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
  const pool = BEE_SPECIES_LIST.filter((s) => s.rarity === rarity);
  const chosenPool = pool.length > 0 ? pool : BEE_SPECIES_LIST;
  const idx = Math.min(
    chosenPool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rngSpecies)) * chosenPool.length),
  );
  const species = chosenPool[idx];
  const gifted = rngGifted < egg.giftedChance;
  return { species, gifted };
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
  const newBee: OwnedBee = {
    uid: `bee-${nowMs}-${state.bees.length + 1}-${rolled.species.id}-${Math.floor(rngSpecies * 1000)}`,
    speciesId: rolled.species.id,
    level: 1,
    xp: 0,
    ...(rolled.gifted ? { gifted: true } : {}),
  };

  const nextBees =
    replaceUid && state.bees.some((b) => b.uid === replaceUid)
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
  const newBee: OwnedBee = {
    uid: `bee-${nowMs}-${consumed.state.bees.length + 1}-${rolled.species.id}-${Math.floor(rngSpecies * 1000)}`,
    speciesId: rolled.species.id,
    level: 1,
    xp: 0,
    ...(rolled.gifted ? { gifted: true } : {}),
  };

  const nextBees =
    replaceUid && consumed.state.bees.some((b) => b.uid === replaceUid)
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
  return Math.round(20 * Math.pow(1.36, Math.max(0, level - 1)));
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
  if (state.honey < STAR_TREAT_COST_HONEY) {
    return { ok: false, state };
  }
  const withStar = addInventoryItem(state, 'star_treat', 1);
  return {
    ok: true,
    state: {
      ...withStar,
      honey: state.honey - STAR_TREAT_COST_HONEY,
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
    state: recordQuestProgress(nextState, { treatsFed: spent }),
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

export function getActiveSynergies(bees: OwnedBee[]): SynergyDef[] {
  const speciesSet = new Set(bees.map((b) => b.speciesId));
  return SWARM_SYNERGIES.filter(
    (syn) => speciesSet.has(syn.speciesPair[0]) && speciesSet.has(syn.speciesPair[1]),
  );
}
