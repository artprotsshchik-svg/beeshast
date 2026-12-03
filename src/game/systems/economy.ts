import {
  BACKPACK_BY_ID,
  BACKPACKS,
  BELT_BY_ID,
  BELTS,
  BOOTS_BY_ID,
  BOOTS,
  EGGS,
  MASK_BY_ID,
  MASKS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  SPRINKLER_BY_ID,
  SPRINKLERS,
  TOOL_BY_ID,
  TOOLS,
} from '../catalog';
import type {
  ActiveBuffs,
  BackpackDef,
  BackpackId,
  BeltId,
  BootsId,
  BuffId,
  EquipmentBonuses,
  GameSaveState,
  MaskId,
  OwnedBee,
  PlayerStatSummary,
  PollenByColor,
  PollenColor,
  SprinklerDef,
  SprinklerId,
  TabBadgeCounts,
  ToolDef,
  ToolId,
} from '../types';
import { getAmuletBonuses } from './amulets';
import {
  getActiveSynergies,
  getEggPrice,
  getGiftedBonuses,
  getHiveSlotCost,
  getTabbyLoveMultiplier,
} from './bees';
import { getBadgeBonuses, getClaimableBadgesCount } from './badges';
import {
  getBeeBeequipMultipliers,
  getBeequipHiveBonuses,
} from './beequips';
import { getActiveBuffStacks } from './buffs';
import { getNectarBonuses } from './planters';
import { getActiveQuestTrackers, recordQuestProgress } from './quests';
import { getUnlockedFields } from './world';

export const BASE_GATHER_COEFF = 0.55;
export const BASE_CONVERT_RATE = 45; // пыльцы/сек

export function getEquipmentBonuses(
  state: GameSaveState | undefined,
): EquipmentBonuses & { maxHpBonus: number } {
  const mask = state?.maskId ? MASK_BY_ID[state.maskId] : null;
  const boots = state?.bootsId ? BOOTS_BY_ID[state.bootsId] : null;
  const belt = state?.beltId ? BELT_BY_ID[state.beltId] : null;
  const parts = [mask, boots, belt].filter(Boolean) as EquipmentBonuses[];

  let capacityBonus = 0;
  let pollenBonus = 0;
  let whitePollenBonus = 0;
  let bluePollenBonus = 0;
  let redPollenBonus = 0;
  let convertBonus = 0;
  let speedBonus = 0;
  let attackBonus = 0;
  let defenseBonus = 0;

  for (const p of parts) {
    capacityBonus += p.capacityBonus;
    pollenBonus += p.pollenBonus;
    whitePollenBonus += p.whitePollenBonus;
    bluePollenBonus += p.bluePollenBonus;
    redPollenBonus += p.redPollenBonus;
    convertBonus += p.convertBonus;
    speedBonus += p.speedBonus;
    attackBonus += p.attackBonus;
    defenseBonus += p.defenseBonus;
  }

  const clampedDef = Math.min(0.6, defenseBonus);
  return {
    capacityBonus,
    pollenBonus,
    whitePollenBonus,
    bluePollenBonus,
    redPollenBonus,
    convertBonus,
    speedBonus,
    attackBonus,
    defenseBonus: clampedDef,
    maxHpBonus: Math.round(clampedDef * 120),
  };
}

export function getTotalDefenseAndHpBonuses(
  state: GameSaveState | undefined,
): { defenseBonus: number; maxHpBonus: number } {
  const gear = getEquipmentBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const amulet = getAmuletBonuses(state);
  const clampedDef = Math.min(0.72, gear.defenseBonus + bq.defenseBonus + amulet.defenseBonus);
  return {
    defenseBonus: clampedDef,
    maxHpBonus: Math.round(clampedDef * 120),
  };
}

export function getTotalSpeedBonus(state: GameSaveState | undefined): number {
  const gear = getEquipmentBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  return gear.speedBonus + bq.speedBonus + badge.speedBonus + amulet.speedBonus;
}

export function getColorPollenBuffMultiplier(
  buffs: ActiveBuffs | undefined,
  color: PollenColor,
  nowSec: number,
  state?: GameSaveState,
): number {
  const bonuses = getEquipmentBonuses(state);
  const gifted = getGiftedBonuses(state?.bees ?? []);
  const nectar = getNectarBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const gearColorBonus =
    color === 'blue'
      ? bonuses.bluePollenBonus +
        gifted.bluePollenBonus +
        nectar.blueBonus +
        bq.bluePollenBonus +
        badge.bluePollenBonus +
        amulet.bluePollenBonus
      : color === 'red'
        ? bonuses.redPollenBonus +
          gifted.redPollenBonus +
          nectar.redBonus +
          bq.redPollenBonus +
          badge.redPollenBonus +
          amulet.redPollenBonus
        : bonuses.whitePollenBonus +
          gifted.whitePollenBonus +
          nectar.whiteBonus +
          bq.whitePollenBonus +
          badge.whitePollenBonus +
          amulet.whitePollenBonus;
  const gearMult = 1 + gearColorBonus;
  if (!buffs) return gearMult;

  const markStacks = getActiveBuffStacks(buffs, 'pollen_mark', nowSec);
  const inspireStacks = getActiveBuffStacks(buffs, 'inspire', nowSec);
  const boostId: BuffId =
    color === 'blue'
      ? 'blue_boost'
      : color === 'red'
        ? 'red_boost'
        : 'white_boost';
  const berryId: BuffId =
    color === 'blue'
      ? 'berry_blue'
      : color === 'red'
        ? 'berry_red'
        : 'berry_white';
  const boostStacks = getActiveBuffStacks(buffs, boostId, nowSec);
  const berryStacks = getActiveBuffStacks(buffs, berryId, nowSec);
  const seedStacks = getActiveBuffStacks(buffs, 'seed_boost', nowSec);

  const oilStacks = getActiveBuffStacks(buffs, 'oil_boost', nowSec);
  const enzymesStacks = getActiveBuffStacks(buffs, 'enzymes_boost', nowSec);
  const glueStacks = getActiveBuffStacks(buffs, 'glue_boost', nowSec);
  const cloudStacks = getActiveBuffStacks(buffs, 'cloud_boost', nowSec);
  const extractStacks =
    color === 'red'
      ? getActiveBuffStacks(buffs, 'red_extract_boost', nowSec)
      : color === 'blue'
        ? getActiveBuffStacks(buffs, 'blue_extract_boost', nowSec)
        : 0;
  const tropicalStacks =
    color === 'white' ? getActiveBuffStacks(buffs, 'tropical_boost', nowSec) : 0;

  const markMult = 1 + markStacks * 0.3 * (1 + gifted.markPowerBonus);
  const blueBoostBonus = color === 'blue' ? 1 + gifted.blueAbilityPollenBonus : 1;
  const boostMult = 1 + boostStacks * 0.25 * blueBoostBonus;
  const berryMult = 1 + berryStacks * 0.3;
  const seedMult = 1 + seedStacks * 0.15;
  const craftBoostMult =
    1 +
    (oilStacks > 0 ? 0.15 : 0) +
    (enzymesStacks > 0 ? 0.15 : 0) +
    (glueStacks > 0 ? (color === 'white' ? 0.45 : 0.15) : 0) +
    (cloudStacks > 0 ? 0.2 : 0) +
    (extractStacks > 0 ? 0.35 : 0) +
    (tropicalStacks > 0 ? 0.4 : 0);
  const inspireMult = inspireStacks > 0 ? Math.pow(2, Math.min(2, inspireStacks)) : 1;
  return markMult * boostMult * berryMult * seedMult * craftBoostMult * inspireMult * gearMult;
}

export function getSwarmAttackMultiplier(
  buffs: ActiveBuffs | undefined,
  bees: OwnedBee[],
  nowSec: number,
  state?: GameSaveState,
): number {
  const stingerStacks = getActiveBuffStacks(buffs, 'stinger_attack', nowSec);
  const gifted = getGiftedBonuses(bees);
  const amulet = getAmuletBonuses(state);
  const gearMult =
    1 +
    getEquipmentBonuses(state).attackBonus +
    getBeequipHiveBonuses(state).attackBonus +
    getBadgeBonuses(state).attackBonus +
    amulet.attackBonus;
  const nectarAttackMult = 1 + getNectarBonuses(state).attackBonus;
  return (
    (stingerStacks > 0 ? 1.5 : 1.0) *
    (1 + gifted.beeAttackBonus) *
    gearMult *
    nectarAttackMult
  );
}

export function getCritStats(
  buffs: ActiveBuffs | undefined,
  bees: OwnedBee[],
  nowSec: number,
  state?: GameSaveState,
): { critChance: number; critMultiplier: number } {
  const focusStacks = getActiveBuffStacks(buffs, 'focus', nowSec);
  const melodyStacks = getActiveBuffStacks(buffs, 'melody', nowSec);
  const tropicalStacks = getActiveBuffStacks(buffs, 'tropical_boost', nowSec);
  const gifted = getGiftedBonuses(bees);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const critChance = Math.min(
    0.75,
    0.03 +
      focusStacks * 0.05 +
      gifted.critChanceBonus +
      bq.critChanceBonus +
      badge.critChanceBonus +
      amulet.critChanceBonus +
      (tropicalStacks > 0 ? 0.08 : 0),
  );
  const critMultiplier =
    1.5 +
    (melodyStacks > 0 ? 1.0 : 0) +
    gifted.critPowerBonus +
    bq.critPowerBonus +
    amulet.critPowerBonus;
  return { critChance, critMultiplier };
}

export function getBackpack(id: BackpackId): BackpackDef {
  return BACKPACK_BY_ID[id] ?? BACKPACKS[0];
}

export function getCurrentBackpack(state: GameSaveState): BackpackDef {
  return getBackpack(state.backpackId);
}

export function getBackpackCapacity(state: GameSaveState): number {
  const baseCap = getCurrentBackpack(state).capacity;
  const gearBonus = getEquipmentBonuses(state).capacityBonus;
  const gifted = getGiftedBonuses(state.bees);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  return Math.round(
    baseCap *
      (1 +
        gearBonus +
        gifted.capacityBonus +
        bq.capacityBonus +
        badge.capacityBonus +
        amulet.capacityBonus),
  );
}

export function isBackpackFull(state: GameSaveState): boolean {
  return state.pollen >= getBackpackCapacity(state);
}

export function buyOrEquipBackpack(
  state: GameSaveState,
  backpackId: BackpackId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = BACKPACK_BY_ID[backpackId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedBackpacks.includes(backpackId)) {
    if (state.backpackId === backpackId) {
      return { ok: false, bought: false, state };
    }
    const nextState = { ...state, backpackId };
    const nextCap = getBackpackCapacity(nextState);
    return {
      ok: true,
      bought: false,
      state: {
        ...nextState,
        pollen: Math.min(state.pollen, nextCap),
      },
    };
  }

  if (state.honey < def.cost) {
    return { ok: false, bought: false, state };
  }

  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      backpackId,
      unlockedBackpacks: [...state.unlockedBackpacks, backpackId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getTool(id: ToolId): ToolDef {
  return TOOL_BY_ID[id] ?? TOOLS[0];
}

export function getCurrentTool(state: GameSaveState): ToolDef {
  return getTool(state.toolId);
}

export function buyOrEquipTool(
  state: GameSaveState,
  toolId: ToolId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = TOOL_BY_ID[toolId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedTools.includes(toolId)) {
    if (state.toolId === toolId) {
      return { ok: false, bought: false, state };
    }
    return {
      ok: true,
      bought: false,
      state: {
        ...state,
        toolId,
      },
    };
  }

  if (state.honey < def.cost) {
    return { ok: false, bought: false, state };
  }

  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      toolId,
      unlockedTools: [...state.unlockedTools, toolId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

function normalizeAngleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export function isPointInToolZone(
  px: number,
  py: number,
  lookAngle: number,
  tool: ToolDef,
  fx: number,
  fy: number,
): boolean {
  const dx = fx - px;
  const dy = fy - py;
  const distSq = dx * dx + dy * dy;
  if (distSq > tool.range * tool.range) return false;

  if (tool.shape === 'magnet_circle' || tool.arcDeg >= 360) {
    return true;
  }

  if (distSq <= 24 * 24) return true;

  const angleToFlower = Math.atan2(dy, dx);
  const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
  return normalizeAngleDiff(angleToFlower, lookAngle) <= halfArcRad;
}

export function getGatherCoefficient(state: GameSaveState): number {
  const tool = getCurrentTool(state);
  const toolFactor = 1 + (tool.power - TOOLS[0].power) * 0.012;
  const gifted = getGiftedBonuses(state.bees);
  const nectar = getNectarBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const giftedSwarmBonus =
    1 + gifted.swarmUniqueGatherBonus + gifted.pollenBonus + nectar.gatherBonus;
  const gearBonus =
    1 +
    getEquipmentBonuses(state).pollenBonus +
    bq.pollenBonus +
    badge.pollenBonus +
    amulet.pollenBonus;
  return Math.round(BASE_GATHER_COEFF * toolFactor * giftedSwarmBonus * gearBonus * 100) / 100;
}

export function getSprinkler(id: SprinklerId | null): SprinklerDef | null {
  if (!id) return null;
  return SPRINKLER_BY_ID[id] ?? null;
}

export function getCurrentSprinkler(state: GameSaveState): SprinklerDef | null {
  return getSprinkler(state.sprinklerId);
}

export function buyOrEquipSprinkler(
  state: GameSaveState,
  sprinklerId: SprinklerId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = SPRINKLER_BY_ID[sprinklerId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedSprinklers.includes(sprinklerId)) {
    if (state.sprinklerId === sprinklerId) {
      return { ok: false, bought: false, state };
    }
    return {
      ok: true,
      bought: false,
      state: { ...state, sprinklerId },
    };
  }

  if (state.honey < def.cost) {
    return { ok: false, bought: false, state };
  }

  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      sprinklerId,
      unlockedSprinklers: [...state.unlockedSprinklers, sprinklerId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyOrEquipMask(
  state: GameSaveState,
  maskId: MaskId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = MASK_BY_ID[maskId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedMasks.includes(maskId)) {
    if (state.maskId === maskId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, maskId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      maskId,
      unlockedMasks: [...state.unlockedMasks, maskId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyOrEquipBoots(
  state: GameSaveState,
  bootsId: BootsId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = BOOTS_BY_ID[bootsId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedBoots.includes(bootsId)) {
    if (state.bootsId === bootsId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, bootsId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      bootsId,
      unlockedBoots: [...state.unlockedBoots, bootsId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyOrEquipBelt(
  state: GameSaveState,
  beltId: BeltId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = BELT_BY_ID[beltId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedBelts.includes(beltId)) {
    if (state.beltId === beltId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, beltId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      beltId,
      unlockedBelts: [...state.unlockedBelts, beltId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getConvertRatePerSec(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  let beeConvertSum = 0;
  for (const b of state.bees) {
    const beeBase = 24 + b.level * 6 + (b.speciesId === 'honey' ? 18 : 0);
    const mutMult = b.mutation?.kind === 'convert' ? 1 + b.mutation.valuePct / 100 : 1;
    const bqBeeMult = getBeeBeequipMultipliers(state, b.uid).convertMult;
    const tabbyMult = getTabbyLoveMultiplier(b.speciesId, state);
    beeConvertSum += beeBase * mutMult * bqBeeMult * tabbyMult;
  }
  const gifted = getGiftedBonuses(state.bees);
  const nectar = getNectarBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const giftedHoneyBonus = 1 + gifted.convertRateBonus + nectar.convertBonus;
  const honeyMarkStacks = getActiveBuffStacks(buffs, 'honey_mark', nowSec);
  const seedStacks = getActiveBuffStacks(buffs, 'seed_boost', nowSec);
  const enzymesStacks = getActiveBuffStacks(buffs, 'enzymes_boost', nowSec);
  const festiveStacks = getActiveBuffStacks(buffs, 'festive_blessing', nowSec);
  const markRateMult =
    1 +
    honeyMarkStacks * 0.35 * (1 + gifted.markPowerBonus) +
    seedStacks * 0.25 +
    (enzymesStacks > 0 ? 0.25 : 0) +
    (festiveStacks > 0 ? 1.0 : 0);
  const gearConvertMult =
    1 +
    getEquipmentBonuses(state).convertBonus +
    bq.convertBonus +
    badge.convertBonus +
    amulet.convertBonus;
  const base = BASE_CONVERT_RATE + beeConvertSum;
  return Math.round(base * markRateMult * giftedHoneyBonus * gearConvertMult);
}

export function getInstantConversionRatio(
  state: GameSaveState,
  color: PollenColor,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  const gifted = getGiftedBonuses(state.bees);
  const amulet = getAmuletBonuses(state);
  const festiveStacks = getActiveBuffStacks(buffs, 'festive_blessing', nowSec);
  const colorBonus =
    color === 'white'
      ? gifted.whiteInstantConvertBonus
      : color === 'blue'
        ? gifted.blueInstantConvertBonus
        : gifted.redInstantConvertBonus;
  return Math.min(
    0.65,
    gifted.instantConvertBonus +
      colorBonus +
      amulet.instantConvertRatio +
      (festiveStacks > 0 ? 0.15 : 0),
  );
}

export function getPlayerStatSummary(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): PlayerStatSummary {
  const totalDefHp = getTotalDefenseAndHpBonuses(state);
  const gifted = getGiftedBonuses(state.bees);
  const hasteStacks = getActiveBuffStacks(buffs, 'haste', nowSec);
  const oilStacks = getActiveBuffStacks(buffs, 'oil_boost', nowSec);
  const speedMult =
    (1 + getTotalSpeedBonus(state)) *
    (1 + hasteStacks * 0.1 + (oilStacks > 0 ? 0.2 : 0)) *
    (1 + gifted.playerSpeedBonus);
  const crit = getCritStats(buffs, state.bees, nowSec, state);
  return {
    capacity: getBackpackCapacity(state),
    convertRatePerSec: getConvertRatePerSec(state, buffs, nowSec),
    gatherCoeff: getGatherCoefficient(state),
    whiteMult: getColorPollenBuffMultiplier(buffs, 'white', nowSec, state),
    blueMult: getColorPollenBuffMultiplier(buffs, 'blue', nowSec, state),
    redMult: getColorPollenBuffMultiplier(buffs, 'red', nowSec, state),
    speedMult,
    attackMult: getSwarmAttackMultiplier(buffs, state.bees, nowSec, state),
    defenseRatio: totalDefHp.defenseBonus,
    maxHp: 100 + totalDefHp.maxHpBonus,
    critChance: crit.critChance,
    critMultiplier: crit.critMultiplier,
  };
}

export function getConversionMultiplier(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  const activeSynergies = getActiveSynergies(state.bees);
  const gifted = getGiftedBonuses(state.bees);
  const goldenAlchemyBonus = activeSynergies.some((s) => s.id === 'golden_alchemy')
    ? 1.2
    : 1.0;
  const crimsonCobaltBonus = activeSynergies.some((s) => s.id === 'crimson_cobalt')
    ? 1.15
    : 1.0;
  const honeyMarkStacks = getActiveBuffStacks(buffs, 'honey_mark', nowSec);
  const gumdropsStacks = getActiveBuffStacks(buffs, 'gumdrops_boost', nowSec);
  const buffMult =
    (1 + honeyMarkStacks * 0.25 * (1 + gifted.markPowerBonus)) *
    (gumdropsStacks > 0 ? 1.2 : 1.0);
  return goldenAlchemyBonus * crimsonCobaltBonus * buffMult * (1 + gifted.honeyPerPollenBonus);
}

export function addPollen(
  state: GameSaveState,
  rawPollen: number,
  color: PollenColor = 'white',
): { state: GameSaveState; added: number; overflow: number; isFull: boolean } {
  const capacity = getBackpackCapacity(state);
  const cleanRaw = Math.max(0, rawPollen);
  const spaceLeft = Math.max(0, capacity - state.pollen);
  if (cleanRaw <= 0 || spaceLeft <= 0) {
    return {
      state,
      added: 0,
      overflow: cleanRaw,
      isFull: state.pollen >= capacity,
    };
  }
  const added = Math.min(cleanRaw, spaceLeft);
  const nextPollen = Math.min(capacity, state.pollen + added);
  const overflow = Math.max(0, cleanRaw - added);
  const prevColors = state.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };
  return {
    state: {
      ...state,
      pollen: nextPollen,
      stats: {
        ...state.stats,
        totalPollen: state.stats.totalPollen + added,
        pollenByColor: {
          ...prevColors,
          [color]: prevColors[color] + added,
        },
      },
    },
    added,
    overflow,
    isFull: nextPollen >= capacity - 0.01,
  };
}

export function addColoredPollenBatch(
  state: GameSaveState,
  batch: Partial<PollenByColor>,
): {
  state: GameSaveState;
  added: number;
  addedByColor: PollenByColor;
  isFull: boolean;
} {
  const w = Math.max(0, batch.white ?? 0);
  const b = Math.max(0, batch.blue ?? 0);
  const r = Math.max(0, batch.red ?? 0);
  const rawTotal = w + b + r;
  const capacity = getBackpackCapacity(state);
  const spaceLeft = Math.max(0, capacity - state.pollen);

  if (rawTotal <= 0 || spaceLeft <= 0) {
    return {
      state,
      added: 0,
      addedByColor: { white: 0, blue: 0, red: 0 },
      isFull: state.pollen >= capacity,
    };
  }

  const ratio = Math.min(1, spaceLeft / rawTotal);
  const addW = w * ratio;
  const addB = b * ratio;
  const addR = r * ratio;
  const added = addW + addB + addR;
  const nextPollen = Math.min(capacity, state.pollen + added);
  const prevColors = state.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };

  return {
    state: {
      ...state,
      pollen: nextPollen,
      stats: {
        ...state.stats,
        totalPollen: state.stats.totalPollen + added,
        pollenByColor: {
          white: prevColors.white + addW,
          blue: prevColors.blue + addB,
          red: prevColors.red + addR,
        },
      },
    },
    added,
    addedByColor: { white: addW, blue: addB, red: addR },
    isFull: nextPollen >= capacity - 0.01,
  };
}

export function addDirectHoney(
  state: GameSaveState,
  rawHoney: number,
): GameSaveState {
  const gained = Math.max(0, Math.round(rawHoney));
  if (gained <= 0) return state;
  return {
    ...state,
    honey: state.honey + gained,
    stats: {
      ...state.stats,
      totalHoney: state.stats.totalHoney + gained,
      runHoney: (state.stats.runHoney ?? 0) + gained,
    },
  };
}

export function convertPollenAmount(
  state: GameSaveState,
  pollenToConvert: number,
  buffs?: ActiveBuffs,
  nowSec = 0,
): { state: GameSaveState; honeyGained: number; pollenUsed: number } {
  const usable = Math.min(state.pollen, Math.max(0, pollenToConvert));
  if (usable <= 0) {
    return { state, honeyGained: 0, pollenUsed: 0 };
  }
  const mult = getConversionMultiplier(state, buffs, nowSec);
  const honeyGained = Math.max(1, Math.round(usable * mult));
  const remainingPollen = Math.max(0, state.pollen - usable);
  const nextState: GameSaveState = {
    ...state,
    pollen: remainingPollen < 0.05 ? 0 : remainingPollen,
    honey: state.honey + honeyGained,
    stats: {
      ...state.stats,
      totalHoney: state.stats.totalHoney + honeyGained,
      runHoney: (state.stats.runHoney ?? 0) + honeyGained,
      convertedHoney: (state.stats.convertedHoney ?? 0) + honeyGained,
    },
  };
  return {
    state: recordQuestProgress(nextState, { convertedHoney: honeyGained }),
    honeyGained,
    pollenUsed: usable,
  };
}

export function getTabBadgeCounts(state: GameSaveState): TabBadgeCounts {
  const canBuySlot =
    state.hiveSlots < MAX_HIVE_SLOTS && state.honey >= getHiveSlotCost(state.hiveSlots);
  const hasFreeEgg = Object.values(state.eggInventory ?? {}).some((v) => (v ?? 0) > 0);
  const canHatchInEmptySlot =
    state.bees.length < state.hiveSlots &&
    (hasFreeEgg || EGGS.some((e) => state.honey >= getEggPrice(state, e.id)));
  const canFeedBee =
    state.treats > 0 && state.bees.some((b) => b.level < MAX_BEE_LEVEL);

  const affordableTools = TOOLS.filter(
    (t) => !state.unlockedTools.includes(t.id) && state.honey >= t.cost,
  ).length;
  const affordableBackpacks = BACKPACKS.filter(
    (b) => !state.unlockedBackpacks.includes(b.id) && state.honey >= b.cost,
  ).length;
  const affordableSprinklers = SPRINKLERS.filter(
    (sp) => !state.unlockedSprinklers.includes(sp.id) && state.honey >= sp.cost,
  ).length;
  const affordableGear =
    MASKS.filter((m) => !state.unlockedMasks.includes(m.id) && state.honey >= m.cost).length +
    BOOTS.filter((b) => !state.unlockedBoots.includes(b.id) && state.honey >= b.cost).length +
    BELTS.filter((b) => !state.unlockedBelts.includes(b.id) && state.honey >= b.cost).length;
  const readyPlanters = (state.planters ?? []).filter(
    (p) => p.durationSec > 0 && p.progressSec >= p.durationSec,
  ).length;

  const newLocations = getUnlockedFields(state).filter(
    (f) => !state.seenFields.includes(f.id),
  ).length;

  const readyQuests = getActiveQuestTrackers(state).filter((q) => q.canComplete).length;
  const claimableBadges = getClaimableBadgesCount(state);

  return {
    swarm: (canHatchInEmptySlot ? 1 : 0) + (canBuySlot ? 1 : 0) + (canFeedBee ? 1 : 0),
    shop: affordableTools + affordableBackpacks + affordableSprinklers + affordableGear + readyPlanters,
    map: newLocations,
    quests: readyQuests + claimableBadges,
    newLocations,
  };
}
