import {
  BACKPACK_BY_ID,
  BACKPACKS,
  BELT_BY_ID,
  BELTS,
  BOOTS_BY_ID,
  BOOTS,
  EGGS,
  EQUIPMENT_SETS,
  GUARD_BY_ID,
  GUARDS,
  MASK_BY_ID,
  MASKS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  PLAYER_SWING_YIELD_MULT,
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
  EquipmentSetDef,
  FieldId,
  GameSaveState,
  GuardId,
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
import { isBlenderReady } from './crafting';
import { getItemCount } from './items';
import { getClaimableMetaMilestonesCount, getMasteryRankSummary } from './meta';
import { getNectarBonuses } from './planters';
import { getDigitalDriveBonuses, getRoboActiveRunBonuses } from './roboChallenge';
import { getStickerStackBonuses } from './stickers';
import { getFieldWindBonus } from './windShrine';
import { getUnlockedFields } from './world';

export const BASE_GATHER_COEFF = 0.55;
export const BASE_CONVERT_RATE = 45; // пыльцы/сек

export function getActiveEquipmentSets(
  state: GameSaveState | undefined,
): EquipmentSetDef[] {
  if (!state) return [];
  return EQUIPMENT_SETS.filter((setDef) => {
    if (
      setDef.requiredMasks &&
      (!state.maskId || !setDef.requiredMasks.includes(state.maskId))
    ) {
      return false;
    }
    if (
      setDef.requiredBoots &&
      (!state.bootsId || !setDef.requiredBoots.includes(state.bootsId))
    ) {
      return false;
    }
    if (
      setDef.requiredBelts &&
      (!state.beltId || !setDef.requiredBelts.includes(state.beltId))
    ) {
      return false;
    }
    if (
      setDef.requiredGuards &&
      (!state.guardId || !setDef.requiredGuards.includes(state.guardId))
    ) {
      return false;
    }
    return true;
  });
}

export function getEquipmentBonuses(
  state: GameSaveState | undefined,
): EquipmentBonuses & { maxHpBonus: number } {
  const mask = state?.maskId ? MASK_BY_ID[state.maskId] : null;
  const boots = state?.bootsId ? BOOTS_BY_ID[state.bootsId] : null;
  const belt = state?.beltId ? BELT_BY_ID[state.beltId] : null;
  const guard = state?.guardId ? GUARD_BY_ID[state.guardId] : null;
  const parts = [mask, boots, belt, guard].filter(Boolean) as Partial<EquipmentBonuses>[];
  for (const activeSet of getActiveEquipmentSets(state)) {
    parts.push(activeSet.bonuses);
  }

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
    capacityBonus += p.capacityBonus ?? 0;
    pollenBonus += p.pollenBonus ?? 0;
    whitePollenBonus += p.whitePollenBonus ?? 0;
    bluePollenBonus += p.bluePollenBonus ?? 0;
    redPollenBonus += p.redPollenBonus ?? 0;
    convertBonus += p.convertBonus ?? 0;
    speedBonus += p.speedBonus ?? 0;
    attackBonus += p.attackBonus ?? 0;
    defenseBonus += p.defenseBonus ?? 0;
  }

  const clampedDef = Math.min(0.68, defenseBonus);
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
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  return (
    gear.speedBonus +
    bq.speedBonus +
    badge.speedBonus +
    amulet.speedBonus +
    stickers.speedBonus +
    robo.speedBonus
  );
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
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const gearColorBonus =
    color === 'blue'
      ? bonuses.bluePollenBonus +
        gifted.bluePollenBonus +
        nectar.blueBonus +
        bq.bluePollenBonus +
        badge.bluePollenBonus +
        amulet.bluePollenBonus +
        stickers.bluePollenBonus +
        robo.bluePollenBonus +
        digital.bluePollenBonus
      : color === 'red'
        ? bonuses.redPollenBonus +
          gifted.redPollenBonus +
          nectar.redBonus +
          bq.redPollenBonus +
          badge.redPollenBonus +
          amulet.redPollenBonus +
          stickers.redPollenBonus +
          robo.redPollenBonus +
          digital.redPollenBonus
        : bonuses.whitePollenBonus +
          gifted.whitePollenBonus +
          nectar.whiteBonus +
          bq.whitePollenBonus +
          badge.whitePollenBonus +
          amulet.whitePollenBonus +
          stickers.whitePollenBonus +
          robo.whitePollenBonus +
          digital.whitePollenBonus;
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
  const smoothieStacks = getActiveBuffStacks(buffs, 'super_smoothie_boost', nowSec);
  const redDriveStacks =
    color === 'red' ? getActiveBuffStacks(buffs, 'red_drive_boost', nowSec) : 0;
  const blueDriveStacks =
    color === 'blue' ? getActiveBuffStacks(buffs, 'blue_drive_boost', nowSec) : 0;
  const whiteDriveStacks =
    color === 'white' ? getActiveBuffStacks(buffs, 'white_drive_boost', nowSec) : 0;
  const glitchedDriveStacks = getActiveBuffStacks(buffs, 'glitched_drive_boost', nowSec);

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
    (tropicalStacks > 0 ? 0.4 : 0) +
    (smoothieStacks > 0 ? 0.35 : 0) +
    (redDriveStacks > 0 ? 0.4 : 0) +
    (blueDriveStacks > 0 ? 0.4 : 0) +
    (whiteDriveStacks > 0 ? 0.4 : 0) +
    (glitchedDriveStacks > 0 ? 0.35 : 0);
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
  const redDriveStacks = getActiveBuffStacks(buffs, 'red_drive_boost', nowSec);
  const glitchedDriveStacks = getActiveBuffStacks(buffs, 'glitched_drive_boost', nowSec);
  const gifted = getGiftedBonuses(bees);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const mastery = getMasteryRankSummary(state).bonuses;
  const gearMult =
    1 +
    getEquipmentBonuses(state).attackBonus +
    getBeequipHiveBonuses(state).attackBonus +
    getBadgeBonuses(state).attackBonus +
    amulet.attackBonus +
    stickers.attackBonus +
    robo.attackBonus +
    digital.attackBonus +
    mastery.attackBonus +
    (redDriveStacks > 0 ? 0.25 : 0) +
    (glitchedDriveStacks > 0 ? 0.25 : 0);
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
  const smoothieStacks = getActiveBuffStacks(buffs, 'super_smoothie_boost', nowSec);
  const glitchedDriveStacks = getActiveBuffStacks(buffs, 'glitched_drive_boost', nowSec);
  const gifted = getGiftedBonuses(bees);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const critChance = Math.min(
    0.75,
    0.03 +
      focusStacks * 0.05 +
      gifted.critChanceBonus +
      bq.critChanceBonus +
      badge.critChanceBonus +
      amulet.critChanceBonus +
      stickers.critChanceBonus +
      robo.critChanceBonus +
      digital.critChanceBonus +
      (tropicalStacks > 0 ? 0.08 : 0) +
      (smoothieStacks > 0 ? 0.1 : 0) +
      (glitchedDriveStacks > 0 ? 0.08 : 0),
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

export function getBackpackCapacity(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  const baseCap = getCurrentBackpack(state).capacity;
  const gearBonus = getEquipmentBonuses(state).capacityBonus;
  const gifted = getGiftedBonuses(state.bees);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const mastery = getMasteryRankSummary(state).bonuses;
  const blueDriveStacks = getActiveBuffStacks(buffs, 'blue_drive_boost', nowSec);
  return Math.round(
    baseCap *
      (1 +
        gearBonus +
        gifted.capacityBonus +
        bq.capacityBonus +
        badge.capacityBonus +
        amulet.capacityBonus +
        stickers.capacityBonus +
        robo.capacityBonus +
        digital.capacityBonus +
        mastery.capacityBonus +
        (blueDriveStacks > 0 ? 0.25 : 0)),
  );
}

export function isBackpackFull(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): boolean {
  return state.pollen >= getBackpackCapacity(state, buffs, nowSec);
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
  const maxR = tool.range;
  if (distSq > maxR * maxR) return false;

  if (tool.shape === 'magnet_circle' || tool.shape === 'pulse_ring' || tool.arcDeg >= 360) {
    return true;
  }

  const dist = Math.sqrt(distSq);
  const cosL = Math.cos(lookAngle);
  const sinL = Math.sin(lookAngle);
  // Локальные координаты относительно взгляда (forward >= 0 — перед героем, side — боковое смещение)
  const forward = dx * cosL + dy * sinL;
  const side = -dx * sinL + dy * cosL;

  if (tool.id === 'rake') {
    // 4 параллельные полосы зубьев граблей с выносом вперёд + ближний захват
    if (dist <= 26) return true;
    if (forward < 10 || forward > maxR) return false;
    const laneSpacing = 34;
    for (let i = -1.5; i <= 1.5; i += 1) {
      if (Math.abs(side - i * laneSpacing) <= 13) return true;
    }
    return false;
  }

  if (tool.id === 'clippers') {
    // Узкие двойные лезвия садовых ножниц
    if (dist <= 24) return true;
    return forward >= 0 && forward <= maxR && Math.abs(side) <= 30 + forward * 0.22;
  }

  if (tool.id === 'honey_dipper') {
    // Круглая чаша черпака, вынесенная вперёд
    if (dist <= 26) return true;
    const bowlCx = cosL * (maxR * 0.48);
    const bowlCy = sinL * (maxR * 0.48);
    const bowlR = maxR * 0.56;
    return Math.hypot(dx - bowlCx, dy - bowlCy) <= bowlR;
  }

  if (tool.id === 'bubble_wand' || tool.id === 'tide_popper') {
    // Направленный поток + расширяющаяся гребневая дуга на конце
    if (dist <= 26) return true;
    const angleDiff = normalizeAngleDiff(Math.atan2(dy, dx), lookAngle);
    const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    if (angleDiff <= halfArcRad * 0.72) return true;
    return dist >= maxR * 0.58 && angleDiff <= halfArcRad * 1.2;
  }

  if (tool.shape === 'scythe_arc') {
    // Широкий серп: тонкий у рукояти, широкий дуговой срез на внешней дуге
    if (dist <= 28) return true;
    const angleDiff = normalizeAngleDiff(Math.atan2(dy, dx), lookAngle);
    const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    return dist >= maxR * 0.34 && angleDiff <= halfArcRad;
  }

  if (tool.shape === 'petal_wave') {
    // 5-лепестковый волновой узор вокруг фронта
    if (dist <= 30) return true;
    const angleDiff = normalizeAngleDiff(Math.atan2(dy, dx), lookAngle);
    const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    if (angleDiff > halfArcRad) return false;
    const lobeScale = 0.72 + 0.28 * Math.abs(Math.cos(angleDiff * 2.5));
    return dist <= maxR * lobeScale;
  }

  if (tool.id === 'gummyballer') {
    // Мармеладный сектор + шаровой удар впереди
    if (dist <= 32) return true;
    const orbCx = cosL * (maxR * 0.62);
    const orbCy = sinL * (maxR * 0.62);
    if (Math.hypot(dx - orbCx, dy - orbCy) <= maxR * 0.45) return true;
    const angleDiff = normalizeAngleDiff(Math.atan2(dy, dx), lookAngle);
    const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    return angleDiff <= halfArcRad;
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
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const mastery = getMasteryRankSummary(state).bonuses;
  const giftedSwarmBonus =
    1 + gifted.swarmUniqueGatherBonus + gifted.pollenBonus + nectar.gatherBonus;
  const gearBonus =
    1 +
    getEquipmentBonuses(state).pollenBonus +
    bq.pollenBonus +
    badge.pollenBonus +
    amulet.pollenBonus +
    stickers.pollenBonus +
    robo.pollenBonus +
    digital.pollenBonus +
    mastery.pollenBonus;
  return Math.round(BASE_GATHER_COEFF * toolFactor * giftedSwarmBonus * gearBonus * 100) / 100;
}

export function computeToolSwingPower(
  toolPower: number,
  gatherCoeff: number,
  fieldPollenMult: number,
): number {
  return toolPower * gatherCoeff * fieldPollenMult * PLAYER_SWING_YIELD_MULT;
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

export function buyOrEquipGuard(
  state: GameSaveState,
  guardId: GuardId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = GUARD_BY_ID[guardId];
  if (!def) return { ok: false, bought: false, state };

  const unlockedGuards = state.unlockedGuards ?? [];
  if (unlockedGuards.includes(guardId)) {
    if (state.guardId === guardId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, guardId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      guardId,
      unlockedGuards: [...unlockedGuards, guardId],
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
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const mastery = getMasteryRankSummary(state).bonuses;
  const giftedHoneyBonus = 1 + gifted.convertRateBonus + nectar.convertBonus;
  const honeyMarkStacks = getActiveBuffStacks(buffs, 'honey_mark', nowSec);
  const seedStacks = getActiveBuffStacks(buffs, 'seed_boost', nowSec);
  const enzymesStacks = getActiveBuffStacks(buffs, 'enzymes_boost', nowSec);
  const festiveStacks = getActiveBuffStacks(buffs, 'festive_blessing', nowSec);
  const smoothieStacks = getActiveBuffStacks(buffs, 'super_smoothie_boost', nowSec);
  const whiteDriveStacks = getActiveBuffStacks(buffs, 'white_drive_boost', nowSec);
  const markRateMult =
    1 +
    honeyMarkStacks * 0.35 * (1 + gifted.markPowerBonus) +
    seedStacks * 0.25 +
    (enzymesStacks > 0 ? 0.25 : 0) +
    (festiveStacks > 0 ? 1.0 : 0) +
    (smoothieStacks > 0 ? 0.4 : 0) +
    (whiteDriveStacks > 0 ? 0.25 : 0);
  const gearConvertMult =
    1 +
    getEquipmentBonuses(state).convertBonus +
    bq.convertBonus +
    badge.convertBonus +
    amulet.convertBonus +
    stickers.convertBonus +
    robo.convertBonus +
    digital.convertBonus +
    mastery.convertBonus;
  const base = BASE_CONVERT_RATE + beeConvertSum;
  return Math.round(base * markRateMult * giftedHoneyBonus * gearConvertMult);
}

export function getInstantConversionRatio(
  state: GameSaveState,
  color: PollenColor,
  buffs?: ActiveBuffs,
  nowSec = 0,
  fieldId?: FieldId,
  nowMs = Date.now(),
): number {
  const gifted = getGiftedBonuses(state.bees);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const windBonus = fieldId ? getFieldWindBonus(state, fieldId, nowMs).instantConvertBonus : 0;
  const festiveStacks = getActiveBuffStacks(buffs, 'festive_blessing', nowSec);
  const colorBonus =
    color === 'white'
      ? gifted.whiteInstantConvertBonus
      : color === 'blue'
        ? gifted.blueInstantConvertBonus
        : gifted.redInstantConvertBonus;
  return Math.min(
    0.75,
    gifted.instantConvertBonus +
      colorBonus +
      amulet.instantConvertRatio +
      stickers.instantConvertRatio +
      digital.instantConvertRatio +
      windBonus +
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
  const smoothieStacks = getActiveBuffStacks(buffs, 'super_smoothie_boost', nowSec);
  const glitchedDriveStacks = getActiveBuffStacks(buffs, 'glitched_drive_boost', nowSec);
  const speedMult =
    (1 + getTotalSpeedBonus(state)) *
    (1 +
      hasteStacks * 0.1 +
      (oilStacks > 0 ? 0.2 : 0) +
      (smoothieStacks > 0 ? 0.15 : 0) +
      (glitchedDriveStacks > 0 ? 0.2 : 0)) *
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
  buffs?: ActiveBuffs,
  nowSec = 0,
): { state: GameSaveState; added: number; overflow: number; isFull: boolean } {
  const capacity = getBackpackCapacity(state, buffs, nowSec);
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
  buffs?: ActiveBuffs,
  nowSec = 0,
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
  const capacity = getBackpackCapacity(state, buffs, nowSec);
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
    state: nextState,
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
    BELTS.filter((b) => !state.unlockedBelts.includes(b.id) && state.honey >= b.cost).length +
    GUARDS.filter((g) => !(state.unlockedGuards ?? []).includes(g.id) && state.honey >= g.cost)
      .length;
  const readyPlanters = (state.planters ?? []).filter(
    (p) => p.durationSec > 0 && p.progressSec >= p.durationSec,
  ).length;
  const readyBlender = isBlenderReady(state.blenderQueue) ? 1 : 0;

  const newLocations = getUnlockedFields(state).filter(
    (f) => !state.seenFields.includes(f.id),
  ).length;

  const claimableBadges = getClaimableBadgesCount(state);
  const claimableMilestones = getClaimableMetaMilestonesCount(state);
  const fullWithConverter =
    isBackpackFull(state) && getItemCount(state, 'micro_converter') > 0 ? 1 : 0;

  return {
    swarm: (canHatchInEmptySlot ? 1 : 0) + (canBuySlot ? 1 : 0) + (canFeedBee ? 1 : 0),
    shop:
      affordableTools +
      affordableBackpacks +
      affordableSprinklers +
      affordableGear +
      readyPlanters +
      readyBlender,
    inventory: fullWithConverter,
    map: newLocations,
    ranks: claimableBadges + claimableMilestones,
    newLocations,
  };
}
